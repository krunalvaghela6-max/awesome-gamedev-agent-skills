(()=>{const out={},UB=gl.UNSIGNED_BYTE;
const q=()=>{const e=[];let x;while((x=gl.getError())&&e.length<4)e.push(x);return e.length?' ERR '+e:''};
const mean=(o,w,h)=>{try{gl.bindFramebuffer(gl.FRAMEBUFFER,o?o.fbo:null);const st=gl.checkFramebufferStatus(gl.FRAMEBUFFER);const d=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,UB,d);const s=[0,0,0,0];for(let i=0;i<d.length;i++)s[i&3]+=d[i];return (st===gl.FRAMEBUFFER_COMPLETE?'':'STATUS '+st+' ')+s.map(v=>Math.round(v/w/h))+q()}catch(e){return String(e)}};
const clean=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,renderW,renderH);gl.disable(gl.BLEND);gl.disable(gl.SCISSOR_TEST);gl.colorMask(true,true,true,true)};
out.info=[state,cfg.quality,scaleRes,renderW,renderH,pace.step,gl.isContextLost(),time.toFixed(2)].join()+' cam '+JSON.stringify(cam);
out.before=q();paintWorld();out.paint=q();
out.final=mean(null,renderW,renderH);
out.scene=mean(sceneRT,renderW,renderH);out.shaft=mean(shaftMap,shaftMap.w,shaftMap.h);out.bounce=mean(bounceRT,surfaceRT.w,surfaceRT.h);out.surface=mean(surfaceRT,surfaceRT.w,surfaceRT.h);out.motion=mean(motionMap,renderW,renderH);
try{out.shadow=mean(shadowRT,64,64)}catch(e){out.shadow=String(e)}
clean();gl.clearColor(1,0,1,1);gl.clear(gl.COLOR_BUFFER_BIT);out.clear=mean(null,renderW,renderH);
clean();fullScreen(sky);out.sky=mean(null,renderW,renderH);
clean();gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);pass(prog,false);out.pass=mean(null,renderW,renderH);
clean();fullScreen(postProg);out.post=mean(null,renderW,renderH);
const all={prog,carProg,sky,postProg,lightProg,shaftProg,geoProg,bounceProg,velocityProg,shadeProg};
out.programs=Object.entries(all).map(([n,p])=>{if(!p)return n+' none';const bad=[];const c=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);
 for(let i=0;i<c;i++){const a=gl.getActiveUniform(p,i),v=gl.getUniform(p,gl.getUniformLocation(p,a.name));const l=v&&v.length!==undefined?[...v]:[v];if(l.some(x=>typeof x==='number'&&!isFinite(x)))bad.push(a.name)}
 gl.validateProgram(p);return n+' link '+gl.getProgramParameter(p,gl.LINK_STATUS)+' valid '+gl.getProgramParameter(p,gl.VALIDATE_STATUS)+' '+(gl.getProgramInfoLog(p)||'').slice(0,120)+' uniforms '+c+(bad.length?' NOT FINITE '+bad:'')+q()});
renderSizes();paintWorld();out.newTargets=mean(null,renderW,renderH);out.newScene=mean(sceneRT,renderW,renderH);
return JSON.stringify(out,null,1)})()
