window.probe=code=>eval(code);window.trail=[];
{const alive=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,null);const d=new Uint8Array(4);gl.readPixels(3,3,1,1,gl.RGBA,gl.UNSIGNED_BYTE,d);return d[3]===255};
let was=null,frame=0;const note=what=>{const a=alive();if(a!==was||what!=='frame')trail.push([frame,Math.round(performance.now()),state,what,view.width+'x'+view.height,a?'live':'DEAD'].join(' '));was=a};
renderSizes=(f=>()=>{const b=view.width+'x'+view.height;f();if(!soft&&gl&&b!==view.width+'x'+view.height)note('size')})(renderSizes);
paintWorld=(f=>()=>{frame++;f();if(!soft&&gl)note('frame')})(paintWorld);window.alive=alive}
