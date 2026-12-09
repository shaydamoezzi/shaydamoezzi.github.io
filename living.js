'use strict';
(() => {
 const hall=matchMedia('(max-width: 899px), (pointer: coarse)'), reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const world=document.getElementById('museum-world'), viewport=document.getElementById('museum-viewport');
 function mode(){document.body.classList.toggle('museum-touch',hall.matches);}mode();hall.addEventListener('change',mode);
 document.getElementById('return-to-museum').hidden=false;
 document.getElementById('return-to-museum').addEventListener('click',()=>window.SpatialMuseum.enable());
 // This revision deliberately restores the museum as the default on every device.
 window.SpatialMuseum.enable();
 const rooms=[...world.querySelectorAll('[data-hall-room]')];
 const observer=new IntersectionObserver(entries=>{if(!hall.matches)return;const visible=entries.filter(e=>e.isIntersecting).sort((a,b)=>b.intersectionRatio-a.intersectionRatio)[0];if(!visible)return;const i=rooms.indexOf(visible.target);document.getElementById('hall-location').textContent=`Room ${i+1} of 6 · ${visible.target.querySelector('h2').textContent}`;document.querySelectorAll('#hall-dots a').forEach((a,j)=>{if(i===j)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});},{root:viewport,threshold:[0,.15,.4,.65]});rooms.forEach(r=>observer.observe(r));
 document.querySelectorAll('[data-hall-link]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();window.SpatialMuseum.navigate(a.hash.slice(1));}));
 document.querySelector('.museum-skip').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();viewport.focus();});
 // Native dialogs are bottom sheets in the hall; Back and a header swipe dismiss them.
 let sheet=null,closingFromHistory=false;
 const dialogs=[...document.querySelectorAll('dialog')].filter(d=>d.id!=='spatial-panel');
 new MutationObserver(()=>{const opened=dialogs.find(d=>d.open);if(opened&&!sheet){sheet=opened;history.pushState({...history.state,museumSheet:opened.id},'',location.href);}}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['open']});
 dialogs.forEach(d=>{d.addEventListener('close',()=>{if(sheet===d){sheet=null;if(!closingFromHistory&&history.state?.museumSheet===d.id)history.back();}});let y=null;d.addEventListener('touchstart',e=>{if(hall.matches&&e.touches.length===1&&e.touches[0].clientY-d.getBoundingClientRect().top<80)y=e.touches[0].clientY;},{passive:true});d.addEventListener('touchend',e=>{if(y!==null&&e.changedTouches[0].clientY-y>80)d.close();y=null;},{passive:true});});
 window.addEventListener('popstate',e=>{if(sheet){closingFromHistory=true;sheet.close();closingFromHistory=false;e.stopImmediatePropagation();}},true);
 viewport.addEventListener('scroll',()=>{if(hall.matches&&!reduced.matches)document.documentElement.style.setProperty('--hall-scroll',`${-viewport.scrollTop*.08}px`);},{passive:true});
})();
