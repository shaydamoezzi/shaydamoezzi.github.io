'use strict';
(() => {
 const dialog=document.getElementById('exhibit-dialog');
 const ideas=[...document.querySelectorAll('[data-idea]')];let active=0,opener;
 function show(index){active=(index+ideas.length)%ideas.length;const idea=ideas[active];document.getElementById('dialog-title').textContent=idea.querySelector('h3').textContent;document.getElementById('dialog-description').textContent=idea.querySelector('p').textContent;document.getElementById('idea-position').textContent=`${active+1} / ${ideas.length}`;}
 document.querySelectorAll('[data-idea-open]').forEach(button=>button.addEventListener('click',()=>{opener=button;show(ideas.findIndex(i=>i.dataset.idea===button.dataset.ideaOpen));dialog.showModal();document.getElementById('close-dialog').focus();document.dispatchEvent(new Event('gallery-dialog-change'));}));
 document.getElementById('close-dialog').addEventListener('click',()=>dialog.close());
 document.getElementById('idea-previous').addEventListener('click',()=>show(active-1));
 document.getElementById('idea-next').addEventListener('click',()=>show(active+1));
 dialog.addEventListener('close',()=>{opener?.focus({preventScroll:true});document.dispatchEvent(new Event('gallery-dialog-change'));});
 document.addEventListener('museum-route-will-change',()=>{opener=null;if(dialog.open)dialog.close();});
})();
