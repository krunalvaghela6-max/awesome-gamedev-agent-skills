// CrazyGames SDK v3 bridge. The game only talks to window.ThunderPortal and runs normally if the SDK is missing.
window.ThunderPortal=(()=>{
'use strict';
let sdk=null,cloud=false,ads=null,playing=false,wantPlay=false;
const call=f=>{try{const r=f();r&&r.catch&&r.catch(()=>{});return r}catch{return undefined}};
const portal={
 held:false,busy:false,muted:false,onchange:null,
 // Rewarded offers appear only after the SDK has shown that ads are available in this session.
 rewards:()=>!!sdk&&ads===true,
 load(key){
  if(cloud)try{const v=sdk.data.getItem(key);if(v!=null)return v}catch{cloud=false}
  return localStorage.getItem(key)
 },
 save(key,value){
  if(cloud)try{sdk.data.setItem(key,value);return}catch{}
  localStorage.setItem(key,value)
 },
 playing(on){
  wantPlay=on;if(!sdk||on===playing)return;
  playing=on;call(()=>on?sdk.game.gameplayStart():sdk.game.gameplayStop())
 },
 loaded(){if(sdk)call(()=>sdk.game.loadingStop())},
 happy(){if(sdk)call(()=>sdk.game.happytime())},
 // done(true) only when the ad was watched to the end.
 ad(type,done){
  if(!sdk||portal.busy){done(false,'other');return}
  let settled=false,wait=0;
  const hold=on=>{portal.held=on;portal.onchange?.()};
  const finish=(ok,code)=>{clearTimeout(wait);if(portal.held)hold(false);if(settled)return;settled=true;portal.busy=false;done(ok,code)};
  portal.busy=true;wait=setTimeout(()=>finish(false,'timeout'),8000);
  try{
   const r=sdk.ad.requestAd(type,{
    adStarted(){clearTimeout(wait);ads=true;hold(true)},
    adFinished(){ads=true;finish(true)},
    adError(e){const code=e?.code||'other';if(code==='adsDisabled'||code==='adblock')ads=false;else if(code==='unfilled'||code==='adCooldown')ads=true;finish(false,code)}
   });
   r?.catch?.(()=>finish(false,'other'))
  }catch{finish(false,'other')}
 }
};
const init=async()=>{
 const s=window.CrazyGames?.SDK;if(!s)return;
 await s.init();
 if(s.environment==='disabled')return;
 sdk=s;call(()=>s.game.loadingStart());
 const settings=v=>{portal.muted=!!(v||s.game.settings)?.muteAudio;portal.onchange?.()};
 call(()=>settings());call(()=>s.game.addSettingsChangeListener(settings));
 // Cloud saves are only used when they were ready before the game read its progress.
 if(!started)cloud=!!s.data;
 else{portal.loaded();if(wantPlay)portal.playing(true)}
};
let started=false;
portal.ready=Promise.race([init().catch(()=>{}),new Promise(r=>setTimeout(r,5000))]).then(()=>{started=true});
return portal
})();
