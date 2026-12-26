// Controles táctiles. Una sola capa recibe todos los dedos y decide qué botón toca cada uno:
// así se puede deslizar entre botones, pulsar varios a la vez y nunca queda uno "pegado".
const Touch = (()=>{
  const layer = document.getElementById('touch'), panel = document.getElementById('tedit'), probe = document.getElementById('safe');
  // radio y posición por defecto [lado, distancia al borde, distancia abajo] en unidades de pantalla
  const DEF = {
    left:{t:'',a:180,n:'Izquierda',r:38,at:['l',56,60]}, right:{t:'',a:0,n:'Derecha',r:38,at:['l',146,60]}, down:{t:'',a:90,n:'Entrar',r:27,at:['l',101,136]},
    jump:{t:'Saltar',n:'Saltar',r:44,at:['r',60,62]}, attack:{t:'Atacar',n:'Atacar',r:38,at:['r',149,54]}, special:{t:'Poder',n:'Poder especial',r:33,at:['r',134,132]}, run:{t:'Correr',n:'Correr',r:29,at:['r',52,146]},
  };
  const MOVE = ['left','right'], ACTS = ['jump','attack','special','run','down'], el = {}, box = {}, fingers = new Map();
  let cur = new Set(), editing = false, sel = null, drag = null, onDone = null, shown = false;
  const cfg = ()=>save.touch, tall = ()=>innerHeight>innerWidth, key = ()=>tall()?'v':'h';
  for (const k in DEF){ const b = document.createElement('b'); b.id = 't-'+k; b.className = 'tb'; if (DEF[k].a===undefined) b.textContent = DEF[k].t; else b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" style="transform:rotate(${DEF[k].a}deg)"><path d="M7 4.500 19 12 7 19.500Z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>`; /* dibujadas: iOS convierte las flechas de texto en emojis */ layer.append(b); el[k] = b; }
  const pause = document.getElementById('t-pause');
  function insets(){ const s = getComputedStyle(probe); return {l:parseFloat(s.paddingLeft)||0,r:parseFloat(s.paddingRight)||0,t:parseFloat(s.paddingTop)||0,b:parseFloat(s.paddingBottom)||0}; }

  function layout(){
    const W = innerWidth, H = innerHeight, u = Math.max(.78,Math.min(1.35,Math.min(W,H)/390)), s = insets(), c = cfg(), mine = c[key()];
    for (const k in DEF){ const r = DEF[k].r*u*c.size*(c.each[k]||1), own = mine[k], [side,dx,dy] = own||DEF[k].at, m = own?u:u*Math.max(.9,c.size);
      const x = side==='l'?s.l+dx*m:W-s.r-dx*m, y = H-s.b*.6-dy*m; const X = Math.max(s.l+r+2,Math.min(W-s.r-r-2,x)), Y = Math.max(r+2,Math.min(H-r-2,y)); box[k] = {x:X,y:Y,r};
      const e = el[k].style; e.width = e.height = r*2+'px'; e.transform = `translate3d(${X-r}px,${Y-r}px,0)`; e.fontSize = Math.max(12,r*(k==='left'||k==='right'||k==='down'?.72:.4))+'px'; e.opacity = c.alpha; }
    pause.style.top = Math.max(8,s.t)+'px'; pause.style.right = Math.max(10,s.r)+'px'; pause.style.opacity = Math.max(.6,c.alpha); refresh();
  }
  function refresh(){ el.run.hidden = cfg().auto; layer.classList.toggle('keys-only',!Input.isTouch&&!editing); if (editing) el.down.hidden = false; else enter(false); }
  let canDown = null; function enter(on){ if (editing||on===canDown) return; canDown = on; el.down.hidden = !on; if (!on){ for (const f of fingers.values()) if (f.on) f.on.delete('down'); recompute(); } }
  let full = null; function power(p){ const k = p>=100?100:Math.floor(p/5)*5; if (k===full) return; full = k; el.special.style.setProperty('--p',k+'%'); el.special.classList.toggle('ready',k===100); }

  const vis = k=>!el[k].hidden, near = (k,x,y)=>Math.hypot(x-box[k].x,y-box[k].y)/box[k].r;
  function place(f,x,y,first){
    if (first){ const l = Object.keys(DEF).filter(vis).map(k=>[k,near(k,x,y)]).sort((a,b)=>a[1]-b[1])[0]; f.g = l&&l[1]<1.55?(MOVE.includes(l[0])?'move':'act'):null; f.on = new Set(); }
    if (f.g==='move'){ // el dedo de mover no se suelta hasta que se levanta: vale con inclinarlo a un lado
      f.on = new Set([near('left',x,y)<near('right',x,y)?'left':'right']); }
    else if (f.g==='act'){ const hit = ACTS.filter(k=>vis(k)&&near(k,x,y)<(first?1.12:1.18)); if (!hit.length){ const n = ACTS.filter(vis).sort((a,b)=>near(a,x,y)-near(b,x,y))[0]; if (near(n,x,y)<1.55) hit.push(n); }
      f.on = new Set(hit.filter(k=>first||k==='jump'||k==='attack'||f.on.has(k))); } // especial, correr y entrar solo con toque directo
  }
  function recompute(){
    const now = new Set(); for (const f of fingers.values()) for (const k of f.on) if (vis(k)) now.add(k);
    for (const k of now) if (!cur.has(k)){ el[k].classList.add('on'); if (k==='run'){ Input.runLock = !Input.runLock; } else { Input.touch[k] = true; Input.touchPressed.add(k); if (MOVE.includes(k)) Input.moveAt = Game.t; } if (cfg().vib && navigator.vibrate) try { navigator.vibrate(8); } catch(e){} }
    for (const k of cur) if (!now.has(k)){ el[k].classList.remove('on'); if (k!=='run') Input.touch[k] = false; }
    el.run.classList.toggle('lock',Input.runLock); cur = now;
  }
  function clear(){ fingers.clear(); recompute(); Input.touch = {}; }

  layer.addEventListener('pointerdown',e=>{ e.preventDefault(); if (editing) return grab(e); if (e.pointerType==='mouse'&&!Input.isTouch){ if (e.target.closest('#t-pause')) UI.pause(); return; }
    if (e.target.closest('#t-pause')){ clear(); UI.pause(); return; } const f = {}; fingers.set(e.pointerId,f); place(f,e.clientX,e.clientY,true); recompute(); });
  addEventListener('pointermove',e=>{ if (drag) return move(e); const f = fingers.get(e.pointerId); if (!f) return; place(f,e.clientX,e.clientY,false); recompute(); });
  for (const n of ['pointerup','pointercancel']) addEventListener(n,e=>{ if (drag&&e.pointerId===drag.id) return drop(); if (fingers.delete(e.pointerId)) recompute(); });
  // iOS y Android: sin zoom, lupa, menú ni desplazamiento sobre el juego. Y una red de seguridad: sin dedos no hay botones.
  for (const n of ['touchstart','touchmove']) layer.addEventListener(n,e=>e.preventDefault(),{passive:false});
  for (const n of ['touchend','touchcancel']) addEventListener(n,e=>{ if (!e.touches.length&&fingers.size) clear(); },{passive:true});
  addEventListener('gesturestart',e=>e.preventDefault()); addEventListener('contextmenu',e=>e.preventDefault()); addEventListener('dblclick',e=>e.preventDefault());

  // ---- editor: arrastrar, tamaño y transparencia ----
  function grab(e){ const k = Object.keys(DEF).filter(vis).sort((a,b)=>near(a,e.clientX,e.clientY)-near(b,e.clientX,e.clientY))[0]; if (near(k,e.clientX,e.clientY)>1.3){ sel = null; return draw(); } sel = k; drag = {id:e.pointerId,k,ox:e.clientX-box[k].x,oy:e.clientY-box[k].y}; draw(); }
  function move(e){ if (e.pointerId!==drag.id) return; const W = innerWidth, H = innerHeight, u = Math.max(.78,Math.min(1.35,Math.min(W,H)/390)), s = insets(), r = box[drag.k].r, x = Math.max(s.l+r+2,Math.min(W-s.r-r-2,e.clientX-drag.ox)), y = Math.max(r+2,Math.min(H-r-2,e.clientY-drag.oy)), left = x<W/2;
    cfg()[key()][drag.k] = [left?'l':'r',(left?x-s.l:W-s.r-x)/u,(H-s.b*.6-y)/u]; layout(); mark(); }
  function drop(){ drag = null; persist(); draw(); }
  function clash(){ const k = Object.keys(DEF).filter(vis), o = new Set(); for (const a of k) for (const b of k) if (a<b&&Math.hypot(box[a].x-box[b].x,box[a].y-box[b].y)<(box[a].r+box[b].r)*.9){ o.add(a); o.add(b); } return o; }
  function mark(){ const o = clash(); for (const k in DEF){ el[k].classList.toggle('sel',editing&&k===sel); el[k].classList.toggle('over',editing&&o.has(k)); } const n = panel.querySelector('.tip'); if (n) n.textContent = o.size?'Hay botones que se pisan. Sepáralos un poco.':'Arrastra los botones. Toca uno para cambiar solo su tamaño.'; }
  function draw(){ const c = cfg(), v = sel?(c.each[sel]||1):c.size, sw = (k,t)=>`<button data-t="${k}" class="sw" role="switch" aria-checked="${c[k]}">${t}<i></i></button>`;
    panel.innerHTML = `<h3>Botones táctiles</h3><p class="tip"></p><label for="te-size">Tamaño: ${sel?DEF[sel].n:'todos'}<input id="te-size" type="range" min="70" max="150" step="5" value="${Math.round(v*100)}"></label><label for="te-alpha">Transparencia<input id="te-alpha" type="range" min="0" max="80" step="5" value="${Math.round((1-c.alpha)*100)}"></label><div class="two">${sw('auto','Correr solo')}${sw('vib','Vibración')}</div><div class="two"><button data-t="reset">Restaurar</button><button data-t="done" class="go">Listo</button></div>`;
    panel.querySelector('#te-size').oninput = e=>{ const n = e.target.value/100; if (sel) c.each[sel] = n; else c.size = n; layout(); mark(); persist(); }; panel.querySelector('#te-alpha').oninput = e=>{ c.alpha = 1-e.target.value/100; layout(); persist(); }; mark(); }
  panel.addEventListener('click',e=>{ const b = e.target.closest('[data-t]'); if (!b) return; const a = b.dataset.t, c = cfg(); Sound.sfx('click'); if (a==='done') return edit(false); if (a==='reset'){ const k = freshSave().touch; c.size = k.size; c.alpha = k.alpha; c.each = {}; c[key()] = {}; sel = null; } else { c[a] = !c[a]; Input.runLock = false; } persist(); layout(); draw(); });
  function edit(on,done){ editing = on; sel = null; drag = null; if (done) onDone = done; panel.hidden = !on; layer.hidden = !on&&!shown; layer.classList.toggle('edit',on); clear(); canDown = null; layout(); if (on) draw(); else { mark(); if (onDone) onDone(); } }

  return { layout, clear, edit, insets, power, enter, box, tall, get editing(){ return editing; }, show(on){ shown = on; layer.hidden = !on&&!editing; clear(); canDown = full = null; layout(); } };
})();

// ---- pantalla completa y giro ----
const Screen = {
  can:!!(document.fullscreenEnabled||document.webkitFullscreenEnabled), declined:false,
  get on(){ return !!(document.fullscreenElement||document.webkitFullscreenElement); },
  async enter(){ const e = document.documentElement; try { await (e.requestFullscreen?e.requestFullscreen({navigationUI:'hide'}):e.webkitRequestFullscreen()); if (screen.orientation&&screen.orientation.lock) await screen.orientation.lock('landscape'); } catch(x){ /* el navegador puede negarse: se juega igual */ } },
  exit(){ this.declined = true; try { const r = (document.exitFullscreen||document.webkitExitFullscreen).call(document); if (r&&r.catch) r.catch(()=>{}); } catch(x){} },
  toggle(){ if (this.on) this.exit(); else { this.declined = false; return this.enter(); } },
  auto(){ if (Input.isTouch&&this.can&&!this.on&&!this.declined) this.enter(); },
};
for (const n of ['fullscreenchange','webkitfullscreenchange']) document.addEventListener(n,()=>{ if (!Screen.on) Screen.declined = true; if (typeof UI!=='undefined') UI.fullscreen(); });
