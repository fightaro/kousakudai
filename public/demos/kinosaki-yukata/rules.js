(function(root){
  'use strict';
  const profiles={
    bear:{size:1.16,motion:'sway',speed:.75,travel:.2,label:'大きい・ゆっくり揺れる',difficulty:'易',hp:2,bounds:[12,10,88,94],weak:[50,43]},
    cat:{size:.88,motion:'sway',speed:1.7,travel:1.1,label:'中くらい・左右に揺れる',difficulty:'中',hp:3,bounds:[15,9,80,91],weak:[50,40]},
    box:{size:1.06,motion:'still',speed:0,travel:0,label:'大きい・動かない',difficulty:'易',hp:1,bounds:[23,18,83,88]},
    console:{size:.66,motion:'patrol',speed:2.3,travel:2.35,label:'小さい・すばやく往復',difficulty:'難',hp:4,bounds:[7,27,93,77],weak:[50,52]},
    daruma:{size:.95,motion:'sway',speed:1.2,travel:.7,label:'中くらい・ゆらゆら',difficulty:'中',hp:3,bounds:[12,10,88,90],weak:[50,37]},
    duck:{size:.74,motion:'hop',speed:2.8,travel:.6,label:'小さい・ぴょこぴょこ',difficulty:'中',hp:1,bounds:[9,22,96,88]},
    soda:{size:.8,motion:'sway',speed:1.1,travel:.45,label:'細い・ゆっくり揺れる',difficulty:'中',hp:1,bounds:[34,9,66,91]},
    crab:{size:.87,motion:'scuttle',speed:2.2,travel:1.65,label:'中くらい・横歩き',difficulty:'中',hp:2,bounds:[5,13,96,85],weak:[50,58]},
    camera:{size:.76,motion:'hop',speed:1.8,travel:.95,label:'小さい・上下に跳ねる',difficulty:'難',hp:3,bounds:[13,19,88,80],weak:[53,53]}
  };
  function motionAt(profile,time,phase=0){const a=time*profile.speed+phase,s=Math.sin(a);switch(profile.motion){case 'sway':return {x:s*profile.travel,y:0,angle:s*5};case 'patrol':return {x:s*profile.travel,y:0,angle:0};case 'hop':return {x:Math.sin(a*.65)*profile.travel,y:-Math.abs(s)*3.4,angle:s*4};case 'scuttle':return {x:(2/Math.PI)*Math.asin(s)*profile.travel,y:0,angle:Math.sin(a*3)*3};default:return {x:0,y:0,angle:0}}}
  function hitAt(profile,x,y){const [l,t,r,b]=profile.bounds;if(x<l||x>r||y<t||y>b)return {hit:false,critical:false,damage:0};const critical=!!profile.weak&&Math.hypot(x-profile.weak[0],y-profile.weak[1])<=7;return {hit:true,critical,damage:critical?2:1}}
  function applyHit(remaining,damage){return Math.max(0,remaining-damage)}
  const api={profiles,motionAt,hitAt,applyHit};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ShootingRules=api;
})(globalThis);
