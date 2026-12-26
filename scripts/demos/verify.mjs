import { run } from './chrome.mjs'
import sharp from 'sharp'
import {mkdir} from 'node:fs/promises'
import assert from 'node:assert/strict'

const capture=process.argv.includes('--capture')
const demos=['moon-fight','sorairo-craft','action-log','kinosaki-yukata','mini-shooting','shinkei-suijaku','shinpo','suiro']
await run(async({send,evaluate:js,origin,errors,sleep})=>{
  await send('Page.addScriptToEvaluateOnNewDocument',{source:`
    const nativeStore=window.localStorage, nativeSession=window.sessionStorage;
    let attempted=false;
    navigator.serviceWorker.register=()=>{attempted=true;throw Error("Registration blocked")};
    window.isolated=()=>!attempted && nativeStore!==localStorage && nativeSession!==sessionStorage && !nativeStore.length && !nativeSession.length
  `})
  for(const slug of demos){
    if(capture && process.env.ONLY && !process.env.ONLY.split(',').includes(slug)) continue
    const url=origin+'/gallery/demos/'+slug+'/'
    const dir='src/assets/works/'+slug
    const phone=slug==='action-log'
    const view=async(width,height,deviceScaleFactor)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor,mobile:false})
    await view(...(phone?[400,800,2]:slug==='shinpo'?[800,500,2]:[1280,800,1.25]))
    await send('Page.navigate',{url})
    for(let i=0;i<60;i++){
      await sleep(100)
      if(await js('location.href.startsWith('+JSON.stringify(url)+') && document.readyState==="complete"'))break
    }
    await sleep(500)
    const key=async(key,type='keyDown')=>send('Input.dispatchKeyEvent',{type,key,code:key===' '?'Space':key.length===1?'Key'+key.toUpperCase():key})
    const shot=async(name)=>{
      if(!capture)return
      await mkdir(dir,{recursive:true})
      const {data}=await send('Page.captureScreenshot',{format:'png'})
      let img=sharp(Buffer.from(data,'base64'))
      if(phone && name==='cover'){
        const tiles=await Promise.all([sharp(dir+'/shot.webp'),img].map(async (tile,i)=>({
          input:await tile.resize(500,850,{fit:'cover',position:'top'}).png().toBuffer(),
          left:260+i*580,top:75
        })))
        img=sharp({create:{width:1600,height:1000,channels:3,background:'#cedfdc'}}).composite(tiles)
      }
      await img.webp({quality:90}).toFile(dir+'/'+name+'.webp')
    }
    assert.equal(await js('location.href.split("#")[0]'),url)
    assert.deepEqual(errors,[])
    if(slug==='moon-fight'){
      await js("document.querySelector('#p1Select [data-char=azure]').click();document.querySelector('#p2Select [data-char=jade]').click()")
      await shot('shot')
      await js('btnStart.click()')
      await sleep(3500)
      assert(await js('overlay.style.display==="none" && document.body.innerText.includes("アイアン") && document.body.innerText.includes("ミドリロボ") && Number(timerText.textContent)<60'))
      await key('e');await key('o');await sleep(300)
    }else if(slug==='mini-shooting'){
      await key('Enter');await key('Enter','keyUp');await key(' ');await sleep(capture?7500:500)
      await shot('shot');await sleep(capture?4500:500)
    }else if(slug==='shinkei-suijaku'){
      await js('btnApply.click()')
      await sleep(300);await js('document.querySelectorAll("#grid .card")[14].click()')
      await sleep(350);await shot('shot')
      await js('document.querySelectorAll("#grid .card")[18].click()');await sleep(360)
    }else if(slug==='kinosaki-yukata'){
      await sleep(2000);await shot('shot')
      await js('document.querySelector("#world-map-button").click()');await sleep(350)
      await js('document.querySelector("[data-destination=shooting]").click();document.querySelector("#world-waypoint").click()')
      for(let i=0;i<100 && await js('document.querySelector("#world-interact").disabled');i++) await sleep(150)
      await js('document.querySelector("#world-interact").click()')
      await sleep(600)
      assert(await js('!document.body.classList.contains("world-mode")'))
      await js('document.querySelector("#scene").scrollIntoView({block:"center"})');await sleep(750)
    }else if(slug==='action-log'){
      await shot('shot')
      await js('document.querySelector("#weekChart").closest("section").scrollIntoView()');await sleep(600)
    }else if(slug==='sorairo-craft'){
      await shot('shot');await js('home(0)');await sleep(400)
    }else{
      await shot('cover')
      await js(slug==='shinpo'?'document.querySelector(\'a[href*="entries"]\').click()':'scrollTo(0,innerHeight*.85)')
      await sleep(1500);await shot('shot')
    }
    if(!['suiro','shinpo'].includes(slug))await shot('cover')
    assert(await js(`isolated() && document.body.innerText.trim().length>0 && [localStorage,sessionStorage].every(s=>{
      s.test=42;const ok=s.getItem("test")==="42"&&Object.keys(s).includes("test");s.removeItem("test");return ok
    }) && navigator.serviceWorker.getRegistrations().then(r=>!r.length)`),slug)
    for(const isLocalStorage of [true,false]){
      const {entries}=await send('DOMStorage.getDOMStorageItems',{storageId:{securityOrigin:origin,isLocalStorage}})
      assert.deepEqual(entries,[])
    }
    assert.deepEqual(errors,[])
    console.log(slug,'OK')
  }
})
