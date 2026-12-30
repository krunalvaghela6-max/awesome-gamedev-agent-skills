(()=>{const out={trail:[...trail],alive:alive(),heal:[]};
if(!out.alive)for(let i=0;i<6;i++){view.width=renderW+1;const a=alive();view.width=renderW;const b=alive();paintWorld();const d=new Uint8Array(renderW*renderH*4);gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.readPixels(0,0,renderW,renderH,gl.RGBA,gl.UNSIGNED_BYTE,d);out.heal.push([a,b,Math.round(d.reduce((x,y)=>x+y,0)/d.length)].join())}
return JSON.stringify(out)})()
