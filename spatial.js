'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const museum = $('spatial-museum'), viewport = $('museum-viewport'), world = $('museum-world');
  const panel = $('spatial-panel'), panelBody = $('spatial-panel-body');
  const math = window.SpatialMath, worldSize = { width: 2660, height: 2450 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  let active = false, cursorPan = fine.matches && !reduced.matches;
  let camera = { x: 1220, y: 800, zoom: .9 }, size = { width: 1200, height: 800 };
  let raf = 0, previous = 0, velocity = { x: 0, y: 0 }, drag = null, panelState = null, touch = null, fling = { x: 0, y: 0 }, flight = 0, swallow = 0;
  const hall = () => false; // phones use the same draggable map as laptops
  const touchy = () => window.innerWidth < 900 || !fine.matches;
  const paperPositions = [
    ['motion-o',1850,330,225,-2], ['panoworld',2170,365,225,3], ['moregen',1850,650,225,2],
    ['infant-sleep',2170,690,225,-3], ['pixel-dynamics',1850,970,225,-2],
    ['lapa',2170,1000,225,3], ['expandynerf',1910,1310,225,-2]
  ];
  function position(node, x, y, width, rotation = 0) {
    node.style.setProperty('--x', `${x}px`); node.style.setProperty('--y', `${y}px`);
    node.style.setProperty('--w', `${width}px`); node.style.setProperty('--r', `${rotation}deg`);
  }
  paperPositions.forEach(([key,x,y,width,rotation]) => {
    const original = document.querySelector(`[data-paper="${key}"]`);
    const button = document.createElement('button');
    button.type = 'button'; button.className = 'spatial-object spatial-paper';
    button.dataset.paperObject = key;
    const label = original.querySelector('.paper-card-label');
    button.setAttribute('aria-label', `Open ${label.textContent.trim().replace(/\s+/g, ' ')}`);
    const frame = document.createElement('span'); frame.className = 'paper-frame';
    frame.append(original.querySelector('.paper-plate').cloneNode(true));
    button.append(frame, label.cloneNode(true)); position(button,x,y,width,rotation);
    button.addEventListener('click', () => window.PaperCollection.open(key,button));
    button.dataset.room='papers';document.getElementById('hall-papers').append(button);
  });
  function resize() {
    const rect = viewport.getBoundingClientRect();
    size = { width: rect.width || window.innerWidth, height: rect.height || window.innerHeight };
    camera = math.bounds(camera,size,worldSize);
    if (touchy() && active && !document.body.classList.contains('museum-moved') && !flight) center(); else requestDraw();
  }
  function anyDialog() { return Boolean(document.querySelector('dialog[open]')); }
  let paint = function () {
    if(hall()){world.style.transform="none";return;}
    world.style.transform = `translate(${size.width/2-camera.x*camera.zoom}px,${size.height/2-camera.y*camera.zoom}px) scale(${camera.zoom})`;
    document.dispatchEvent(new CustomEvent('museum-camera',{detail:{x:camera.x-1190,y:camera.y-560}}));
    const rect = $('minimap-window');
    const width = Math.min(worldSize.width,size.width/camera.zoom), height = Math.min(worldSize.height,size.height/camera.zoom);
    rect.setAttribute('x',String(Math.max(0,camera.x-width/2)/10)); rect.setAttribute('y',String(Math.max(0,camera.y-height/2)/10));
    rect.setAttribute('width',String(width/10)); rect.setAttribute('height',String(height/10));
    $('spatial-out').disabled = camera.zoom <= .45;
    $('spatial-in').disabled = camera.zoom >= 1.35;
  };
  function tick(now) {
    raf = 0;
    if (!active || document.hidden) { previous = 0; return; }
    const dt = previous ? Math.min((now-previous)/1000,.04) : 0;
    previous = now;
    if ((fling.x || fling.y) && !drag && !touch) {
      const next = math.pan(camera,fling.x*dt,fling.y*dt,size,worldSize), k = Math.pow(.0009,dt);
      const stuck = next.x === camera.x && next.y === camera.y; camera = next; fling = { x:fling.x*k, y:fling.y*k };
      if (stuck || Math.hypot(fling.x,fling.y) < 18) fling = { x:0, y:0 };
      paint(); raf = (fling.x || fling.y) ? requestAnimationFrame(tick) : 0; if (!raf) previous = 0; return;
    }
    let drifting = cursorPan && !drag && !anyDialog() && (velocity.x || velocity.y);
    if (drifting) {
      const next = math.pan(camera,velocity.x*dt,velocity.y*dt,size,worldSize);
      if (dt > 0 && next.x === camera.x && next.y === camera.y) drifting = false;
      camera = next;
    }
    paint();
    if (drifting) raf = requestAnimationFrame(tick); else previous = 0;
  }
  function requestDraw() { if (active && !raf && !document.hidden) raf = requestAnimationFrame(tick); }
  function stopDrift() { velocity = { x:0,y:0 }; fling = { x:0,y:0 }; previous = 0; if (flight) { cancelAnimationFrame(flight); flight = 0; } }
  function center() {
    stopDrift(); const z = touchy() ? Math.min(.62,size.width*.66/420) : Math.min(.86,(size.width-80)/1240,(size.height-110)/1060);
    const intro = $('spatial-intro'), cx = intro && intro.offsetWidth ? intro.offsetLeft + intro.offsetWidth / 2 : 1180;
    const cy = intro && intro.offsetHeight ? intro.offsetTop + intro.offsetHeight / 2 : 760;
    camera = { x: cx, y: cy, zoom: z }; requestDraw();
  }
  function setCursorPan(on) {
    cursorPan = Boolean(on); stopDrift();
    $('spatial-cursor').setAttribute('aria-pressed',String(cursorPan));
    $('spatial-help').textContent = touchy() ? 'Drag to look around. Tap an arrow or the map to travel.' : cursorPan ? 'Move toward the edges, or drag. Select an object.' : 'Drag or use arrow keys to explore. Select an object.';
  }
  function writeHash(id, mode) {
    const hash = `#${id}`;
    if (mode !== 'none' && location.hash !== hash) history[mode === 'replace' ? 'replaceState' : 'pushState'](null,'',hash);
  }
  function restoreContent() {
    if (!panelState) return null;
    const state = panelState; panelState = null;
    state.placeholder.replaceWith(state.section);
    state.section.hidden = state.hidden;
    state.section.classList.toggle('is-active',state.wasActive);
    return state.opener;
  }
  function closePanel(mode = 'replace') {
    const opener = restoreContent();
    if (panel.open) panel.close();
    writeHash('home',mode);
    if (opener?.isConnected) opener.focus({preventScroll:true});
    document.dispatchEvent(new Event('gallery-dialog-change')); requestDraw();
  }
  function navigate(id = 'home', {historyMode='push',focus=true} = {}) {
    stopDrift(); $('spatial-index').open = false;
    document.dispatchEvent(new Event('museum-route-will-change'));
    if (id.startsWith('hall-')) {
      const room=$(id);if(!room)return;closePanel('replace');
      if(hall()){room.scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});}
      else {const object=room.querySelector('.spatial-object');if(object){camera=math.bounds({...camera,x:parseFloat(object.style.getPropertyValue('--x'))+300,y:parseFloat(object.style.getPropertyValue('--y'))+230},size,worldSize);requestDraw();}}
      return;
    }
    if (id === 'home' || id === 'observatory') {
      closePanel(historyMode);
      if (historyMode === 'push') center();
      document.title = 'Shayda Moezzi · Personal Museum';
      return;
    }
    const target = $(id);
    const section = target?.closest('section');
    if (!target || !section || section.id === 'spatial-museum') { closePanel(historyMode); return; }
    const priorOpener = panelState?.opener;
    const opener = document.activeElement?.closest('#museum-world') ? document.activeElement : priorOpener || viewport;
    restoreContent();
    const placeholder = document.createComment(`Panel location: ${section.id}`);
    section.before(placeholder);
    panelState = {section,placeholder,hidden:section.hidden,wasActive:section.classList.contains('is-active'),opener};
    section.hidden = false; section.classList.add('is-active'); panelBody.replaceChildren(section);
    let parent = target;
    while (parent && parent !== section) { if (parent.tagName === 'DETAILS') parent.open = true; parent = parent.parentElement; }
    if (id === 'writing') { const first = target.querySelector('details'); if (first) first.open = true; }
    if (id === 'art-credits') target.open = true;
    const heading = section.querySelector('h1,h2');
    $('spatial-panel-label').textContent = heading?.textContent || 'Collection';
    writeHash(id,historyMode);
    document.title = `${heading?.textContent || 'Collection'} · Shayda Moezzi`;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    if (focus) $('spatial-panel-close').focus({preventScroll:true});
    if (target !== section) target.scrollIntoView({block:'start',behavior:'instant'});
    document.dispatchEvent(new Event('gallery-dialog-change'));
  }
  function enable() {
    if(active)return;
    active = true; museum.hidden = false; $('return-to-museum').hidden = true;
    document.body.classList.add('spatial-mode');
    document.title='Shayda Moezzi · Personal Museum';
    findPlaces(); buildPlan(); resize(); center(); setCursorPan(cursorPan); maybeCoach();
    if (location.hash && !['#home','#observatory','#main-content','#museum-viewport'].includes(location.hash)) navigate(location.hash.slice(1),{historyMode:'none',focus:false});
    document.dispatchEvent(new Event('gallery-dialog-change'));
    document.dispatchEvent(new CustomEvent('museum-view-change',{detail:{mode:'museum'}}));
  }
  function disable() {
    const id = location.hash.slice(1) || 'home';
    document.dispatchEvent(new Event('museum-route-will-change'));
    restoreContent(); if (panel.open) panel.close();
    active = false; stopDrift(); if (raf) cancelAnimationFrame(raf); raf = 0;
    document.body.classList.remove('spatial-mode'); museum.hidden = true; $('return-to-museum').hidden = false;
    window.GalleryNavigation.navigate(id,{historyMode:'none'});
    document.dispatchEvent(new CustomEvent('museum-view-change',{detail:{mode:'list'}}));
    $('return-to-museum').focus({preventScroll:true});
  }
  window.SpatialMuseum = { get active(){return active;},navigate,enable,disable };
  document.addEventListener('wall-motion-change',e=>{if(e.detail.paused)setCursorPan(false);});
  viewport.addEventListener('pointerdown',event => {
    if (event.button !== 0) return;
    if (event.pointerType !== 'mouse') {
      if (useTouchEvents && event.pointerType === 'touch') return;
      if (event.target.closest('input,textarea,select')) return;
      stopDrift(); touch = {id:event.pointerId,x:event.clientX,y:event.clientY,sx:event.clientX,sy:event.clientY,started:false,s:[]}; return;
    }
    if (event.target.closest('a,button,input,summary,.cafe-find,.xp-map')) return;
    stopDrift(); drag = {id:event.pointerId,x:event.clientX,y:event.clientY};
    viewport.setPointerCapture(event.pointerId); viewport.classList.add('is-dragging'); viewport.focus({preventScroll:true});
  });
  viewport.addEventListener('pointermove',event => {
    if (useTouchEvents && event.pointerType === 'touch') return;
    if (touch && touch.id === event.pointerId) {
      if (!touch.started && Math.hypot(event.clientX-touch.sx,event.clientY-touch.sy) > 8) { touch.started = true; try { viewport.setPointerCapture(event.pointerId); } catch {} viewport.classList.add('is-dragging'); document.body.classList.add('museum-moved'); }
      if (touch.started) {
        camera = math.pan(camera,touch.x-event.clientX,touch.y-event.clientY,size,worldSize);
        touch.s.push([event.timeStamp,event.clientX,event.clientY]); if (touch.s.length > 6) touch.s.shift();
        touch.x = event.clientX; touch.y = event.clientY; requestDraw();
      }
      return;
    }
    if (drag && drag.id === event.pointerId) {
      camera = math.pan(camera,drag.x-event.clientX,drag.y-event.clientY,size,worldSize);
      drag.x=event.clientX;drag.y=event.clientY;requestDraw();return;
    }
    if (!cursorPan || event.pointerType === 'touch' || event.target.closest('.spatial-object') || anyDialog()) { stopDrift(); return; }
    const rect=viewport.getBoundingClientRect();
    velocity={x:math.edgeSpeed(event.clientX-rect.left,rect.width),y:math.edgeSpeed(event.clientY-rect.top,rect.height)};requestDraw();
  });
  function endDrag(event) {
    if (touch && (!event || event.pointerId === touch.id || event.type === 'lostpointercapture')) {
      const t = touch; touch = null; viewport.classList.remove('is-dragging');
      if (t.started) {
        swallow = (event && event.timeStamp || 0) + 90;
        const a = t.s[0], b = t.s[t.s.length-1];
        if (event && event.type === 'pointerup' && a && b && b[0] - a[0] > 10 && event.timeStamp - b[0] < 90 && !reduced.matches) {
          const dt = (b[0]-a[0])/1000; fling = { x:(a[1]-b[1])/dt*.9, y:(a[2]-b[2])/dt*.9 };
          if (Math.hypot(fling.x,fling.y) > 120) { previous = 0; requestDraw(); } else fling = { x:0, y:0 };
        }
      }
      return;
    }
    drag=null;viewport.classList.remove('is-dragging');stopDrift();
  }
  // Touch events: the reliable way to pan on iPhone. preventDefault stops the page itself from scrolling or bouncing.
  const useTouchEvents = 'ontouchstart' in window;
  if (useTouchEvents) {
    const find = (list,id) => { for (const t of list) if (t.identifier === id) return t; return null; };
    viewport.addEventListener('touchstart',event => {
      if (event.touches.length > 1 || touch) return;
      const t = event.changedTouches[0];
      if (event.target.closest && event.target.closest('input,textarea,select')) return;
      stopDrift(); touch = {id:t.identifier,x:t.clientX,y:t.clientY,sx:t.clientX,sy:t.clientY,started:false,s:[]};
    },{passive:true});
    viewport.addEventListener('touchmove',event => {
      if (!touch) return;
      const t = find(event.changedTouches,touch.id); if (!t) return;
      if (!touch.started && Math.hypot(t.clientX-touch.sx,t.clientY-touch.sy) > 8) { touch.started = true; viewport.classList.add('is-dragging'); document.body.classList.add('museum-moved'); }
      if (touch.started) {
        if (event.cancelable) event.preventDefault();
        camera = math.pan(camera,touch.x-t.clientX,touch.y-t.clientY,size,worldSize);
        touch.s.push([event.timeStamp,t.clientX,t.clientY]); if (touch.s.length > 6) touch.s.shift();
        touch.x = t.clientX; touch.y = t.clientY; requestDraw();
      }
    },{passive:false});
    const finish = event => {
      if (!touch) return;
      const t = find(event.changedTouches,touch.id); if (!t) return;
      endDrag({type:event.type === 'touchend' ? 'pointerup' : 'pointercancel',pointerId:touch.id,timeStamp:event.timeStamp});
    };
    viewport.addEventListener('touchend',finish,{passive:true});
    viewport.addEventListener('touchcancel',finish,{passive:true});
  }
  viewport.addEventListener('click',event => { if (swallow && event.timeStamp < swallow) { event.stopPropagation(); event.preventDefault(); } },true);
  ['pointerup','pointercancel','lostpointercapture'].forEach(type=>viewport.addEventListener(type,endDrag));
  viewport.addEventListener('pointerleave',()=>{if(!drag)stopDrift();});
  viewport.addEventListener('wheel',event=>{
    if(hall() || event.ctrlKey || anyDialog())return;
    event.preventDefault();stopDrift();const unit=event.deltaMode===1?16:event.deltaMode===2?size.height:1;
    camera=math.pan(camera,event.deltaX*unit,event.deltaY*unit,size,worldSize);requestDraw();
  },{passive:false});
  viewport.addEventListener('keydown',event=>{
    if(hall())return;
    if(event.target.closest('input,textarea,select,button') || event.metaKey || event.ctrlKey || event.altKey)return;
    const arrows={ArrowLeft:[-70,0],ArrowRight:[70,0],ArrowUp:[0,-70],ArrowDown:[0,70]};
    if(arrows[event.key]){event.preventDefault();stopDrift();camera=math.pan(camera,...arrows[event.key],size,worldSize);requestDraw();}
    else if(['+','=','-','0','Home'].includes(event.key)){event.preventDefault();if(event.key==='0'||event.key==='Home')center();else{camera=math.zoom(camera,camera.zoom+(event.key==='-'?-.1:.1),size,worldSize);requestDraw();}}
  });
  viewport.addEventListener('focusin',event=>{
    if(hall())return;
    const object=event.target.closest('.spatial-object');if(!object)return;
    stopDrift();viewport.scrollLeft=0;viewport.scrollTop=0;
    const x=parseFloat(object.style.getPropertyValue('--x')),y=parseFloat(object.style.getPropertyValue('--y')),width=parseFloat(object.style.getPropertyValue('--w'));
    const px=(x-camera.x)*camera.zoom+size.width/2,py=(y-camera.y)*camera.zoom+size.height/2;
    if(px<20||py<65||px+width*camera.zoom>size.width-20||py+object.offsetHeight*camera.zoom>size.height-70){camera=math.bounds({...camera,x:x+width/2,y:y+object.offsetHeight/2},size,worldSize);requestDraw();}
  });
  $('spatial-cursor').addEventListener('click',()=>setCursorPan(!cursorPan));
  $('spatial-home').addEventListener('click',center);
  $('spatial-in').addEventListener('click',()=>{stopDrift();camera=math.zoom(camera,camera.zoom+.15,size,worldSize);requestDraw();});
  $('spatial-out').addEventListener('click',()=>{stopDrift();camera=math.zoom(camera,camera.zoom-.15,size,worldSize);requestDraw();});
  $('spatial-list').addEventListener('click',disable);
  document.addEventListener('keydown',event=>{if(event.key==='Escape'&&active&&!anyDialog()&&!event.defaultPrevented){disable();event.preventDefault();}});
  $('spatial-panel-close').addEventListener('click',()=>closePanel());
  panel.addEventListener('close',()=>{if(panelState){const opener=restoreContent();writeHash('home','replace');opener?.focus({preventScroll:true});}document.dispatchEvent(new Event('gallery-dialog-change'));requestDraw();});
  $('spatial-minimap').addEventListener('click',event=>{if(event.detail===0){stopDrift();camera=math.bounds({x:1250,y:950,zoom:.45},size,worldSize);requestDraw();return;}const r=event.currentTarget.getBoundingClientRect();stopDrift();camera=math.bounds({...camera,x:(event.clientX-r.left)/r.width*worldSize.width,y:(event.clientY-r.top)/r.height*worldSize.height},size,worldSize);requestDraw();});
  reduced.addEventListener('change',event=>{if(event.matches)setCursorPan(false);});
  window.addEventListener('resize',resize);if(window.visualViewport)window.visualViewport.addEventListener('resize',resize);window.addEventListener('blur',stopDrift);
  document.addEventListener('visibilitychange',()=>{stopDrift();if(!document.hidden)requestDraw();});
  document.addEventListener('gallery-dialog-change',()=>{stopDrift();requestDraw();});

  // Places to travel to: arrows at the screen edges name the nearest one in each direction, the map jumps to any.
  let places = [];
  function findPlaces() {
    const mid = list => { const pts = list.filter(e => e && e.offsetWidth).map(e => [e.offsetLeft + e.offsetWidth / 2, e.offsetTop + e.offsetHeight / 2]); return pts.length ? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length] : null; };
    const all = sel => [...world.querySelectorAll(sel)];
    const spec = [['Start', all('.spatial-intro')], ['Ideas', all('.idea-rotor')], ['Papers', all('.spatial-paper')], ['Experience', all('.spatial-career')], ['Art', all('.spatial-painting')], ['Books', all('.spatial-books')]];
    places = spec.map(([n, l]) => { const m = mid(l); return m && [n, m[0], m[1]]; }).filter(Boolean);
  }
  function flyTo(x, y, zoom) {
    stopDrift();
    const from = { ...camera }, to = math.bounds({ x, y, zoom: zoom || camera.zoom }, size, worldSize);
    if (reduced.matches) { camera = to; requestDraw(); return; }
    const t0 = performance.now(), ms = Math.min(1100, 450 + Math.hypot(to.x-from.x,to.y-from.y) * .35);
    const step = now => {
      const p = Math.min(1,(now-t0)/ms), e = p < .5 ? 4*p*p*p : 1-Math.pow(-2*p+2,3)/2;
      camera = { x: from.x+(to.x-from.x)*e, y: from.y+(to.y-from.y)*e, zoom: from.zoom+(to.zoom-from.zoom)*e };
      paint(); flight = p < 1 ? requestAnimationFrame(step) : 0;
    };
    flight = requestAnimationFrame(step);
  }

  // Gallery floor plan: every room on the plan is a real place in the museum; click anywhere to travel there.
  let planWindow = null;
  function buildPlan() {
    const holder = $('plan-holder'); if (!holder || holder.dataset.built) return; holder.dataset.built = '1';
    const NS = 'http://www.w3.org/2000/svg', S = 10;
    const el = (t, a) => { const n = document.createElementNS(NS, t); for (const k in a) n.setAttribute(k, a[k]); return n; };
    const svg = el('svg', { viewBox: `0 0 ${worldSize.width / S} ${worldSize.height / S}`, class: 'plan-svg', role: 'group', 'aria-label': 'Floor plan of the museum' });
    svg.append(el('rect', { x: 2, y: 2, width: worldSize.width / S - 4, height: worldSize.height / S - 4, class: 'plan-wall', rx: 3 }));
    const objs = [...world.querySelectorAll('.spatial-object')].filter(o => o.offsetWidth);
    const roomOf = o => { const r = o.dataset && o.dataset.room; if (r === 'path') return 'Experience'; if (r === 'ideas') return 'Ideas'; if (r === 'papers') return 'Papers'; if (r === 'foyer') return 'Start'; if (o.className.includes('cafe-secret')) return ''; if (o.className.includes('spatial-books')) return 'Books'; return o.offsetTop > 1700 ? 'Salon' : 'Art'; };
    const rooms = {}, loose = [];
    objs.forEach(o => { const k = roomOf(o); if (!k) { loose.push(o); return; } const r = rooms[k] || (rooms[k] = { l: 1e9, t: 1e9, r: 0, b: 0, items: [] }); r.l = Math.min(r.l, o.offsetLeft); r.t = Math.min(r.t, o.offsetTop); r.r = Math.max(r.r, o.offsetLeft + o.offsetWidth); r.b = Math.max(r.b, o.offsetTop + o.offsetHeight); r.items.push(o); });
    const tiles = Object.entries(rooms).map(([name, r]) => ({ name, r, x: (r.l + r.r) / 2 / S, y: (r.t + r.b) / 2 / S }));
    for (let pass = 0; pass < 20; pass++) tiles.forEach((a, i) => tiles.slice(i + 1).forEach(b => {
      const ox = 66 - Math.abs(a.x - b.x), oy = 30 - Math.abs(a.y - b.y);
      if (ox > 0 && oy > 0) { if (ox < oy) { const d = (ox / 2 + 1) * (a.x < b.x ? -1 : 1); a.x += d; b.x -= d; } else { const d = (oy / 2 + 1) * (a.y < b.y ? -1 : 1); a.y += d; b.y -= d; } }
    }));
    tiles.forEach(({ name, r, x: cx, y: cy }) => {
      const w = 60, h = 26;
      const g = el('g', { class: 'plan-room room-' + name.toLowerCase().replace(/[^a-z]/g, ''), tabindex: '0', role: 'button', 'aria-label': `Go to ${name}` });
      g.append(el('rect', { x: cx - w / 2, y: cy - h / 2, width: w, height: h, rx: 6, class: 'r' }));
      const t = el('text', { x: cx, y: cy + 4.5, 'text-anchor': 'middle', class: 'plan-label' }); t.textContent = name; g.append(t);
      const go = e => { e.stopPropagation(); flyTo((r.l + r.r) / 2, (r.t + r.b) / 2); $('spatial-index').open = false; };
      g.addEventListener('click', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(e); } });
      svg.append(g);
    });
    planWindow = el('rect', { class: 'plan-window', rx: 2 }); svg.append(planWindow);
    svg.addEventListener('click', e => {
      const box = svg.getBoundingClientRect(); if (!box.width) return;
      flyTo((e.clientX - box.left) / box.width * worldSize.width, (e.clientY - box.top) / box.height * worldSize.height); $('spatial-index').open = false;
    });
    holder.append(svg); updatePlanWindow();
  }
  function updatePlanWindow() {
    if (!planWindow) return;
    const w = Math.min(worldSize.width, size.width / camera.zoom), h = Math.min(worldSize.height, size.height / camera.zoom);
    planWindow.setAttribute('x', String(Math.max(0, camera.x - w / 2) / 10)); planWindow.setAttribute('y', String(Math.max(0, camera.y - h / 2) / 10));
    planWindow.setAttribute('width', String(w / 10)); planWindow.setAttribute('height', String(h / 10));
  }
  const arrowBox = document.createElement('div'); arrowBox.setAttribute('id', 'spatial-arrows'); arrowBox.setAttribute('role', 'group'); arrowBox.setAttribute('aria-label', 'Go to a nearby place');
  const dirs = { up: ['↑︎',0,-1], down: ['↓︎',0,1], left: ['←︎',-1,0], right: ['→︎',1,0] };
  const arrows = {};
  Object.entries(dirs).forEach(([name, [glyph]]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'spatial-arrow arrow-' + name; b.hidden = true;
    const gi = document.createElement('i'); gi.setAttribute('aria-hidden', 'true'); gi.textContent = glyph;
    const gl = document.createElement('span'); b.append(gi, gl); b._label = gl;
    b.addEventListener('click', () => { const p = b.dataset.place && places.find(q => q[0] === b.dataset.place); if (p) { flyTo(p[1], p[2]); dismissCoach(); } });
    arrows[name] = b; arrowBox.append(b);
  });
  museum.append(arrowBox);
  let arrowKey = '';
  function updateArrows() {
    if (!document.body.classList.contains('museum-touch')) { arrowBox.hidden = true; return; }
    arrowBox.hidden = false;
    const best = { up: null, down: null, left: null, right: null }, keyParts = [];
    places.forEach(([label, px, py]) => {
      const dx = px - camera.x, dy = py - camera.y, d = Math.hypot(dx, dy);
      if (d < 420) return;
      const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      if (!best[dir] || d < best[dir][1]) best[dir] = [label, d];
    });
    Object.keys(arrows).forEach(k => { const b = arrows[k], hit = best[k]; b.hidden = !hit; if (hit) { b.dataset.place = hit[0]; keyParts.push(k + hit[0]); b._label.textContent = hit[0]; b.setAttribute('aria-label', `Go ${k === 'up' ? 'up' : k} to ${hit[0]}`); } });
  }
  const basePaint = paint;
  paint = function () { basePaint(); updateArrows(); updatePlanWindow(); };
  // tap the map to travel there
  const mini = $('spatial-minimap');
  mini.addEventListener('click', event => {
    if (event.detail === 0) return;
    const r = mini.getBoundingClientRect();
    flyTo((event.clientX - r.left) / r.width * worldSize.width, (event.clientY - r.top) / r.height * worldSize.height);
    dismissCoach();
  }, true);
  // first-visit hint on touch screens
  const coach = document.createElement('div'); coach.setAttribute('id', 'spatial-coach'); coach.hidden = true;
  const coachText = document.createElement('p'); coachText.textContent = 'Drag to look around. Tap an arrow or the map to travel to a place.';
  const coachButton = document.createElement('button'); coachButton.type = 'button'; coachButton.textContent = 'Got it';
  coach.append(coachText, coachButton); museum.append(coach);
  function dismissCoach() { if (coach.hidden) return; coach.hidden = true; try { localStorage.setItem('museum-coach', '1'); } catch {} }
  coachButton.addEventListener('click', dismissCoach);
  viewport.addEventListener('pointermove', () => { if (touch?.started) dismissCoach(); });
  function maybeCoach() { let seen = false; try { seen = localStorage.getItem('museum-coach') === '1'; } catch {} coach.hidden = seen || !touchy(); }
  world.querySelectorAll('.spatial-object').forEach(object=>{const dot=document.createElementNS('http://www.w3.org/2000/svg','circle');dot.setAttribute('cx',String((parseFloat(object.style.getPropertyValue('--x'))+parseFloat(object.style.getPropertyValue('--w'))/2)/10));dot.setAttribute('cy',String((parseFloat(object.style.getPropertyValue('--y'))+60)/10));dot.setAttribute('r','2.5');$('minimap-dots').append(dot);});
})();
