// Guardado automático en el navegador + entrada (teclado y táctil)
const SAVE_KEY = 'cometas-cachivaches-v1';
const freshSave = () => ({ v:1, hero:'ian', max:0, world:0, lives:5, coins:0, score:0, best:{}, won:false, last:0,
  stats:{time:0,jumps:0,foes:0,deaths:0,coins:0,shots:0,specials:0,bosses:0,levels:0,record:0,use:{}},
  keys:DEFAULT_KEYS.map(k=>Object.fromEntries(Object.entries(k).map(([a,c])=>[a,{code:c}]))), vol:{music:.6,sfx:.8,mute:false},
  touch:{size:1,alpha:.82,auto:true,vib:true,each:{},h:{},v:{}} });
let save = freshSave(), saveWorks = true;
try {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw){ const d = JSON.parse(raw), f = freshSave(); save = {...f,...d,stats:{...f.stats,...d.stats},vol:{...f.vol,...d.vol},touch:{...f.touch,...d.touch},keys:f.keys.map((k,i)=>({...k,...(d.keys&&d.keys[i])}))}; }
} catch(e){ saveWorks = false; }
if (!HEROES.some(h=>h.id===save.hero)) save.hero = HEROES[0].id; // partidas con los héroes antiguos
function persist(){ try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch(e){ saveWorks = false; } }
function resetProgress(){ const f = freshSave(); f.keys = save.keys; f.vol = save.vol; f.touch = save.touch; f.hero = save.hero; save = f; persist(); }

const KEY_NAMES = {Space:'Espacio',ShiftLeft:'Mayús izq.',ShiftRight:'Mayús der.',ControlLeft:'Ctrl izq.',ControlRight:'Ctrl der.',AltLeft:'Alt',AltRight:'Alt Gr',ArrowLeft:'←',ArrowRight:'→',ArrowUp:'↑',ArrowDown:'↓',Enter:'Intro',Backspace:'Retroceso',Tab:'Tab',Comma:',',Period:'.',CapsLock:'Bloq Mayús',Delete:'Supr',Escape:'Esc'};
function keyName(b){ if (!b||!b.code) return 'Sin asignar'; if (KEY_NAMES[b.code]) return KEY_NAMES[b.code]; if (b.label) return b.label; const m = b.code.match(/^(?:Key|Digit)(.)$/); return m ? m[1] : b.code.replace('Numpad','Num '); }
function findConflicts(){ // código -> lista de [jugador, acción]
  const m = {}; save.keys.forEach((k,p)=>ACTIONS.forEach(([a])=>{ const c = k[a]&&k[a].code; if (c) (m[c] = m[c]||[]).push([p,a]); }));
  return Object.fromEntries(Object.entries(m).filter(([,v])=>v.length>1));
}

const Input = {
  down:new Set(), pressed:new Set(), touch:{}, touchPressed:new Set(), capture:null, moveAt:0, runLock:false,
  held(pl,a){ const b = save.keys[pl][a]; return !!b && this.down.has(b.code); },
  hit(pl,a){ const b = save.keys[pl][a]; return !!b && this.pressed.has(b.code); },
  // En individual valen los dos perfiles; con dos jugadores, cada uno el suyo.
  read(i, players){
    const ps = players>1 ? [i] : [0,1], h = a=>ps.some(p=>this.held(p,a))||(i===0&&!!this.touch[a]), k = a=>ps.some(p=>this.hit(p,a))||(i===0&&this.touchPressed.has(a));
    return {left:h('left'),right:h('right'),jump:h('jump'),run:h('run')||(i===0&&(this.isTouch&&save.touch.auto?Game.t-this.moveAt>14:this.runLock)),down:h('down'),attack:h('attack')||k('attack'),jumpPressed:k('jump'),specialPressed:k('special')};
  },
  clear(){ this.pressed.clear(); this.touchPressed.clear(); },
  release(){ this.down.clear(); this.touch = {}; this.clear(); if (typeof Touch!=='undefined') Touch.clear(); },
};
addEventListener('keydown', e=>{
  if (Input.capture){ e.preventDefault(); if (e.repeat) return; const c = Input.capture; Input.capture = null; c(e.code==='Escape'?null:{code:e.code,label:e.key.length===1&&e.key!==' '?e.key.toUpperCase():''}); return; }
  if (!Game.active()) return;
  const isPause = e.code==='Escape'||save.keys.some(k=>k.pause&&k.pause.code===e.code);
  if (isPause && !e.repeat){ e.preventDefault(); e.stopImmediatePropagation(); UI.pause(); return; }
  if (save.keys.some(k=>Object.values(k).some(b=>b&&b.code===e.code))) e.preventDefault();
  if (!e.repeat) Input.pressed.add(e.code);
  Input.down.add(e.code);
});
addEventListener('keyup', e=>Input.down.delete(e.code));
addEventListener('blur', ()=>{ Input.release(); if (!Input.isTouch && typeof Game!=='undefined' && Game.active()) UI.pause(); });
document.addEventListener('visibilitychange', ()=>{ if (document.hidden){ Input.release(); persist(); if (Game.active()) UI.pause(); } Sound.sleep(document.hidden); });
addEventListener('pagehide', ()=>{ persist(); if (Game.active()) UI.pause(); });
