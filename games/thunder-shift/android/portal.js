// AdMob bridge for the Android app. The game talks to window.ThunderPortal; Ads.java shows the ads.
window.ThunderPortal=window.ThunderApp&&ThunderApp.showAd?(()=>{
'use strict';
const app=window.ThunderApp,GAP=180000;
let last=performance.now()-60000,settle=null;
const ready=type=>{try{return app.adReady(type)}catch(e){return false}};
const portal={
 held:false,busy:false,muted:false,onchange:null,
 // AdMob asks for the ad before the results and their buttons, never after a tap on Next.
 early:true,
 due:()=>performance.now()-last>GAP&&ready('midgame'),
 rewards:()=>ready('rewarded'),
 load:key=>localStorage.getItem(key),
 save:(key,value)=>localStorage.setItem(key,value),
 playing(){},loaded(){},happy(){},
 privacy:()=>{try{return app.privacyNeeded()}catch(e){return false}},
 openPrivacy:()=>app.openPrivacy(),
 ad(type,done){
  if(portal.busy||!ready(type)){done(false);return}
  const wait=setTimeout(()=>settle&&settle(false),6000);
  portal.busy=true;
  settle=(ok,started)=>{
   clearTimeout(wait);if(started){portal.held=true;portal.onchange&&portal.onchange();return}
   settle=null;if(portal.held){last=performance.now();portal.held=false;portal.onchange&&portal.onchange()}
   portal.busy=false;done(ok)
  };
  app.showAd(type)
 }
};
// Called by Ads.java with started, finished, closed or failed.
window.thunderAd=event=>{if(settle)settle(event==='finished',event==='started')};
return portal
})():null;
