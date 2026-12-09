'use strict';
(() => {
 const canvas=document.getElementById('pigment-field'),wall=document.getElementById('living-wall'),buttons=[...document.querySelectorAll('[data-motion-toggle]')],reduced=matchMedia('(prefers-reduced-motion: reduce)');
 let paused=false;try{paused=false;}catch{}
 const slow=navigator.connection?.saveData||(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<3);
 let gl,program,raf=0,last=0,time=0,prev=0,frames=0,cost=0,degraded=false;
 let offset=[0,0],pointer=[.5,.5];
 function stopped(){return paused||reduced.matches||slow||document.hidden||degraded;}
 function sync(){const still=stopped();document.body.classList.toggle('motion-paused',still);buttons.forEach(b=>{b.textContent=paused?'Resume motion':'Pause motion';b.setAttribute('aria-pressed',String(paused||reduced.matches));});document.dispatchEvent(new CustomEvent('wall-motion-change',{detail:{paused:still}}));if(still){cancelAnimationFrame(raf);raf=0;prev=0;}else if(gl&&!raf)raf=requestAnimationFrame(tick);}
 buttons.forEach(b=>b.addEventListener('click',()=>{paused=!paused;try{localStorage.setItem('museum-motion-paused',String(paused));}catch{}sync();}));
 reduced.addEventListener('change',()=>{sync();if(gl)draw();});document.addEventListener('visibilitychange',sync);
 document.addEventListener('museum-camera',e=>{if(stopped())return;offset=[e.detail.x*.00014,e.detail.y*.00014];wall.style.setProperty('--wall-x',`${-e.detail.x*.1}px`);wall.style.setProperty('--wall-y',`${-e.detail.y*.1}px`);});
 document.getElementById('museum-viewport').addEventListener('scroll',e=>{if(!stopped())offset[1]=e.target.scrollTop*.0001;},{passive:true});
 document.addEventListener('pointermove',e=>{if(!stopped()&&e.pointerType!=='touch')pointer=[e.clientX/innerWidth,1-e.clientY/innerHeight];},{passive:true});
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Shader unavailable');return s;}
 function resize(){if(!gl)return;const scale=innerWidth<900?.35:.5,dpr=Math.min(devicePixelRatio||1,1.5);canvas.width=Math.round(innerWidth*scale*dpr);canvas.height=Math.round(innerHeight*scale*dpr);gl.viewport(0,0,canvas.width,canvas.height);draw();}
 function draw(){if(!gl)return;gl.uniform2f(gl.getUniformLocation(program,'resolution'),canvas.width,canvas.height);gl.uniform1f(gl.getUniformLocation(program,'time'),time*.00009);gl.uniform2fv(gl.getUniformLocation(program,'offset'),offset);gl.uniform2fv(gl.getUniformLocation(program,'pointer'),pointer);gl.drawArrays(gl.TRIANGLES,0,6);}
 function tick(now){raf=0;if(stopped())return;if(prev)time+=Math.min(now-prev,100);prev=now;if(now-last>=33){last=now;const start=performance.now();draw();if(frames<60){gl.finish();cost+=performance.now()-start;if(++frames===60&&cost/60>20){degraded=true;canvas.hidden=true;sync();return;}}}raf=requestAnimationFrame(tick);}
 function start(){if(slow){degraded=true;sync();return;}try{
 gl=canvas.getContext('webgl',{alpha:false,antialias:false,powerPreference:'low-power'});if(!gl)throw Error('No WebGL');
 const vs=shader(gl.VERTEX_SHADER,'attribute vec2 position;void main(){gl_Position=vec4(position,0.,1.);}');
 const fs=shader(gl.FRAGMENT_SHADER,`precision mediump float;uniform vec2 resolution,offset,pointer;uniform float time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+3.1;a*=.5;}return v;}
 void main(){vec2 uv=gl_FragCoord.xy/resolution;uv.x*=resolution.x/resolution.y;uv=uv*1.8+offset;vec2 delta=gl_FragCoord.xy/resolution-pointer;uv+=delta*.2*exp(-dot(delta,delta)*7.);vec2 q=vec2(fbm(uv+time),fbm(uv+vec2(5.2,1.3)-time));float f=fbm(uv+2.*q+time*.4);vec3 paper=vec3(.933,.914,.875),blue=vec3(.235,.329,.529),rose=vec3(.78,.49,.40),gold=vec3(.851,.780,.557),green=vec3(.212,.310,.271);vec3 col=mix(paper,blue,smoothstep(.46,.53,f)*.38);col=mix(col,rose,smoothstep(.56,.61,q.x)*.45);col=mix(col,gold,smoothstep(.52,.59,q.y)*.5);col=mix(col,green,smoothstep(.65,.73,f)*.25);col+=(hash(gl_FragCoord.xy)-.5)*.025;gl_FragColor=vec4(col,1.);}`);
 program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('No program');gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);const pos=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);resize();sync();
 }catch{degraded=true;canvas.hidden=true;sync();}}
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();degraded=true;canvas.hidden=true;sync();});window.addEventListener('resize',resize);sync();if(document.readyState==='complete')setTimeout(start,0);else window.addEventListener('load',start,{once:true});
})();
