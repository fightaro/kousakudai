import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {extname,join} from 'node:path'
import {setTimeout as sleep} from 'node:timers/promises'

export async function run(test) {
  const dir=await mkdtemp(join(tmpdir(),'gallery-'))
  const server=createServer(async(req,res)=>{
    try {
      const path=new URL(req.url,'http://localhost').pathname
      if(!path.startsWith('/gallery/demos/')) throw Error(path)
      const file='public'+path.slice(8)+(path.endsWith('/')?'index.html':'')
      const body=await readFile(file)
      res.setHeader('Content-Type', ({'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'})[extname(file)])
      res.end(body)
    } catch {res.writeHead(404).end()}
  })
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port
  const chrome=spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=new','--no-first-run','--disable-background-networking','--disable-default-apps','--remote-debugging-port=0','--user-data-dir='+dir,'about:blank'],{stdio:'ignore'})
  try {
    let port
    for(let i=0;i<100&&!port;i++){
      await sleep(100)
      port=(await readFile(join(dir,'DevToolsActivePort'),'utf8').catch(()=>'' )).split('\n')[0]
    }
    const targets=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
    const ws=new WebSocket(targets.find(t=>t.type==='page').webSocketDebuggerUrl)
    await once(ws,'open')
    let id=0
    const pending=new Map(), errors=[]
    ws.onmessage=({data})=>{
      const {id,method,params:p,result,error}=JSON.parse(data)
      if(id){pending.get(id)?.(result,error); pending.delete(id)}
      if(method==='Runtime.exceptionThrown') errors.push(p.exceptionDetails.exception?.description||p.exceptionDetails.text)
      if(method==='Runtime.consoleAPICalled'&&p.type==='error') errors.push(p.args.map(a=>a.value).join(' '))
      if(method==='Network.responseReceived'&&p.response.status>=400) errors.push(p.response.url)
      if(method==='Network.loadingFailed'&&!p.canceled) errors.push(p.errorText)
      if(method==='Network.requestWillBeSent'&&/^https?:/.test(p.request.url)&&new URL(p.request.url).origin!==origin) errors.push(p.request.url)
    }
    const send=(method,params={})=>new Promise((resolve,reject)=>{
      pending.set(++id,(result,error)=>error?reject(Error(error.message)):resolve(result))
      ws.send(JSON.stringify({id,method,params}))
    })
    const evaluate=async expression=>{
      const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
      if(r.exceptionDetails) throw Error(r.exceptionDetails.exception.description)
      return r.result.value
    }
    for(const domain of ['Page','Runtime','Network','DOMStorage']) await send(domain+'.enable')
    await test({send,evaluate,origin,errors,sleep})
    ws.close()
  } finally {
    server.close()
    if(chrome.exitCode===null&&!chrome.signalCode){chrome.kill(); await once(chrome,'exit')}
    await rm(dir,{recursive:true,force:true,maxRetries:3})
  }
}
