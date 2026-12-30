window.probe=code=>eval(code);window.cured=[];
{const size=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'width');
Object.defineProperty(view,'width',{configurable:true,get(){return size.get.call(view)},set(v){if(v===renderW+1)cured.push([state,Math.round(performance.now()),'look '+canvasWatch.looks].join(' '));size.set.call(view,v)}})}
