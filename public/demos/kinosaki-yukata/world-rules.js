(function(root){'use strict';
const width=2300,height=1740;
const places=[
{id:'shooting',name:'からころ射的店',kind:'shooting',x:560,y:330,w:275,h:220,color:'#b65b47',icon:'◎',description:'木の棚に、今夜のおみやげがずらり。家族で五発の腕比べ。'},
{id:'inn',name:'旅館 こもれび',kind:'inn',x:230,y:730,w:300,h:230,color:'#7a8271',icon:'宿',description:'今夜の家族の宿。川の音と、畳の匂いが迎えてくれる。'},
{id:'willow',name:'柳の湯',kind:'bath',x:590,y:910,w:255,h:210,color:'#729190',icon:'♨',description:'柳の枝が湯面をなでる、小さなお風呂。最初の湯印を押していこう。'},
{id:'river',name:'川音の湯',kind:'bath',x:1470,y:300,w:280,h:220,color:'#73918b',icon:'♨',description:'橋を渡った先の湯屋。せせらぎに耳をすませ、ひと休み。'},
{id:'mountain',name:'山あいの湯',kind:'bath',x:1770,y:1130,w:280,h:210,color:'#7d8b6a',icon:'♨',description:'町の奥に見つけた露天の湯。三つの湯印を集めたら、湯めぐり名人。'},
{id:'sweets',name:'まんじゅう屋 月の香',kind:'food',x:260,y:240,w:230,h:190,color:'#b58b5e',icon:'菓',item:'ほかほか温泉まんじゅう',description:'蒸籠から、白い湯気がふわり。お店の人がおまけをひとつ包んでくれる。'},
{id:'stall',name:'川べりの屋台',kind:'food',x:1440,y:820,w:215,h:170,color:'#a85d49',icon:'食',item:'湯あがりサイダー',description:'冷たい瓶を、川風にかざして。歩いたあとの一口は格別。'},
{id:'souvenir',name:'おみやげ処 花びら',kind:'gift',x:1780,y:640,w:255,h:200,color:'#a07878',icon:'土',item:'柳模様の手ぬぐい',description:'浴衣によく似合う手ぬぐいを、お店の記念にいただいた。'},
{id:'lookout',name:'月見の小径',kind:'view',x:350,y:1370,w:250,h:120,color:'#708363',icon:'月',description:'灯りの連なる町を見渡せる場所。遠くで下駄の音が、カランと鳴る。'}
];
const bridges=[{x:1040,y:510,w:260,h:115},{x:1040,y:1060,w:260,h:115},{x:1040,y:1500,w:260,h:110}];
function door(p){return {x:p.x+p.w/2,y:p.y+p.h+33}}
function canWalk(x,y,radius=14){if(!Number.isFinite(x)||!Number.isFinite(y))return false;if(x<55||x>width-55||y<65||y>height-55)return false;if(x+radius>1080+.001&&x-radius<1260-.001&&!bridges.some(b=>y-radius>=b.y-.001&&y+radius<=b.y+b.h+.001))return false;return !places.some(p=>p.kind!=='view'&&x+radius>p.x+.001&&x-radius<p.x+p.w-.001&&y+radius>p.y+.001&&y-radius<p.y+p.h-.001)}
function move(pos,dx,dy){let x=pos.x,y=pos.y;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/8));for(let i=0;i<steps;i++){if(canWalk(x+dx/steps,y))x+=dx/steps;if(canWalk(x,y+dy/steps))y+=dy/steps}return {x,y}}
function nearest(pos){return places.map(p=>({place:p,distance:Math.hypot(pos.x-door(p).x,pos.y-door(p).y)})).filter(v=>v.distance<100).sort((a,b)=>a.distance-b.distance)[0]?.place||null}

function findPath(start,end){
 if(!canWalk(start.x,start.y)||!canWalk(end.x,end.y))return [];
 const step=36,cols=Math.ceil(width/step),rows=Math.ceil(height/step),key=(x,y)=>y*cols+x;
 const cell=p=>{const cx=Math.floor(p.x/step),cy=Math.floor(p.y/step);let best=null;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const x=cx+dx,y=cy+dy;if(x<0||x>=cols||y<0||y>=rows)continue;const point={x:x*step+step/2,y:y*step+step/2};if(!canWalk(point.x,point.y))continue;const reached=move(p,point.x-p.x,point.y-p.y);if(Math.hypot(reached.x-point.x,reached.y-point.y)>.000001)continue;const d=Math.hypot(p.x-point.x,p.y-point.y);if(!best||d<best.d)best={x,y,d}}return best};
 const a=cell(start),b=cell(end);if(!a||!b)return [];
 const frontier=[{x:a.x,y:a.y,g:0,f:0}],cost=new Map([[key(a.x,a.y),0]]),parents=new Map();let found=null;
 while(frontier.length){frontier.sort((a,b)=>a.f-b.f);const n=frontier.shift(),nk=key(n.x,n.y);if(n.g>cost.get(nk))continue;if(n.x===b.x&&n.y===b.y){found=n;break}
 for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const x=n.x+dx,y=n.y+dy,wx=x*step+step/2,wy=y*step+step/2;if(x<0||x>=cols||y<0||y>=rows||!canWalk(wx,wy))continue;if(dx&&dy&&(!canWalk((n.x+dx)*step+step/2,n.y*step+step/2)||!canWalk(n.x*step+step/2,(n.y+dy)*step+step/2)))continue;const k=key(x,y),ng=n.g+Math.hypot(dx,dy);if(ng>=(cost.get(k)??Infinity))continue;cost.set(k,ng);parents.set(k,n);frontier.push({x,y,g:ng,f:ng+Math.hypot(b.x-x,b.y-y)})}}
 if(!found)return [];const out=[end];let n=found;while(n){out.push({x:n.x*step+step/2,y:n.y*step+step/2});n=parents.get(key(n.x,n.y))}return out.reverse();
}
const api={findPath,width,height,places,bridges,door,canWalk,move,nearest};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.TownRules=api;
})(globalThis);
