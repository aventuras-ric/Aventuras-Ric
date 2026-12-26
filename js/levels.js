// Generador determinista: cada nivel combina tramos diseñados a mano con su semilla fija,
// de modo que el nivel 2-3 es siempre el mismo. test/solver.js comprueba que todos tienen salida.
class Builder {
  constructor(w, l, cfg){
    this.wi = w; this.li = l; this.cfg = cfg; this.r = rng(1000*(w+1)+77*(l+1)+5);
    this.diff = w + l*.35; this.cols = []; this.g = 10;
    this.lv = { plats:[], portals:[], foes:[], coins:[], items:[], lasers:[], crush:[], jets:[], warps:[], checks:[], decor:[], loot:{}, stars:[], hints:[] };
  }
  get x(){ return this.cols.length; }
  int(a,b){ return a+Math.floor(this.r()*(b-a+1)); }
  pick(a){ return a[Math.floor(this.r()*a.length)]; }
  col(fn){ const c = Array(ROWS).fill(' '); if (fn) fn(c); this.cols.push(c); }
  set(x,y,c){ if (this.cols[x] && y>=0 && y<ROWS) this.cols[x][y] = c; }
  ground(n, top){ const x = this.x; for (let i=0;i<n;i++){ this.col(c=>{ for (let y=this.g;y<ROWS;y++) c[y] = 'G'; if (top) c[this.g] = top; }); if (!top && this.r()<.3) this.lv.decor.push({x:x+i,y:this.g,k:this.int(0,3)}); } return x; }
  air(n, floor){ const x = this.x; for (let i=0;i<n;i++) this.col(c=>{
    if (floor==='lava'){ c[12] = c[13] = 'L'; }
    if (floor==='spike'){ c[this.g+1] = '^'; for (let y=this.g+2;y<ROWS;y++) c[y] = 'G'; } }); return x; }
  coin(x,y){ this.lv.coins.push({x:x*TILE+20, y:y*TILE+20}); }
  arc(x,n,y){ for (let i=0;i<n;i++) this.coin(x+i, y-Math.round(Math.sin((i+.5)/n*Math.PI)*1.6)); }
  foe(x, type){
    type = type || this.pick(this.cfg.foes.filter(f=>f!=='brute'));
    const d = FOES[type]; let y = this.g*TILE-d.h;
    if (type==='moth'||type==='drone') y -= 110; if (type==='shade') y -= 60;
    if (type==='spider') y = Math.max(20,(this.g-6)*TILE);
    this.lv.foes.push({type, x:x*TILE+(TILE-d.w)/2, y});
  }
  foesIn(x,n){ const k = Math.max(1,Math.round(n/9*(.8+this.diff*.11))); for (let i=0;i<k;i++) this.foe(x+2+Math.floor((i+this.r()*.6)*(n-3)/k)); }
  crate(x,y,loot){ this.set(x,y,'Q'); this.lv.loot[x+','+y] = loot || this.pick(['coin','coin','coin','coins','coins','heart','potion','banana','bolt','rune','magic']); }
  hidden(x,y,loot){ this.set(x,y,'H'); this.lv.loot[x+','+y] = loot || this.pick(['coins','life','magic','heart']); }
  plat(x,y,w,kind,ax,ay,per,ph){ this.lv.plats.push({kind, x:x*TILE, y:y*TILE, w:w*TILE, ax:ax*TILE, ay:ay*TILE, per, ph:ph||0}); }
  shift(){ this.g = Math.max(9,Math.min(11,this.g+this.pick([-1,0,1]))); }

  // ---- tramos ----
  flat(){ const n = this.int(11,15), x = this.ground(n); this.foesIn(x,n); this.arc(x+3,5,this.g-2); if (this.r()<.5) this.hidden(x+n-3,this.g-4); }
  bricks(){ const n = this.int(12,15), x = this.ground(n), y = this.g-4; const k = this.int(5,7);
    for (let i=0;i<k;i++) (i%2||this.r()<.25) ? this.crate(x+3+i,y) : this.set(x+3+i,y,'B');
    if (this.r()<.6 && this.g>=10){ for (let i=0;i<3;i++) this.set(x+5+i,y-4,'B'); this.crate(x+6,y-4,'coins'); for (let i=0;i<3;i++) this.coin(x+5+i,y-5); }
    this.foesIn(x,n); }
  gap(){ const k = this.int(1,3); for (let i=0;i<k;i++){ const n = this.int(2,this.diff>2?4:3), x = this.air(n); this.arc(x,n,this.g-3); this.ground(this.int(4,6)); } this.foe(this.x-3); }
  chims(){ this.ground(3); const k = this.int(2,3); for (let i=0;i<k;i++){ this.chimney(this.int(2,3)); const x = this.ground(this.int(5,7)); if (i<k-1||this.r()<.5) this.foe(x+2); this.arc(x+1,3,this.g-2); } }
  chimney(h, warp){ const x = this.x; for (let i=0;i<2;i++) this.col(c=>{ for (let y=this.g-h;y<ROWS;y++) c[y] = y<this.g?'C':'G'; }); this.lv.warps.push({x, y:this.g-h, h, to:warp||null}); return x; }
  steps(){ const h = this.int(3,4), x = this.x; for (let i=1;i<=h;i++) this.col(c=>{ for (let y=this.g-i;y<ROWS;y++) c[y] = y<this.g?'S':'G'; });
    if (this.r()<.6) this.air(this.int(2,3)); else { const y = this.g; this.g -= h; const a = this.ground(4); for (let i=0;i<4;i++) this.coin(a+i,this.g-2); this.g = y; }
    for (let i=h;i>=1;i--) this.col(c=>{ for (let y=this.g-i;y<ROWS;y++) c[y] = y<this.g?'S':'G'; }); const a = this.ground(5); this.foe(a+2); }
  hills(){ for (let i=0;i<3;i++){ this.g = Math.max(8,Math.min(11,this.g+this.pick([-2,-1,1,2]))); const n = this.int(5,7), x = this.ground(n); if (i) this.foe(x+3); this.arc(x+1,4,this.g-2); } this.g = Math.max(9,this.g); }
  hop(){ const k = this.int(3,5); let y = this.g; this.ground(1); for (let i=0;i<k;i++){ this.air(this.int(2,3)); y = Math.max(this.g-4,Math.min(this.g,y+this.pick([-2,-1,1,0]))); const x = this.air(3); for (let j=0;j<3;j++){ this.set(x+j,y,'='); if (this.r()<.7) this.coin(x+j,y-1-(i%2)); } if (i%2 && this.r()<.5) this.foe(x+1,this.cfg.foes.includes('moth')?'moth':undefined); } this.air(2); this.ground(4); }
  double(){ const n = this.int(13,17), x = this.ground(n); for (let i=3;i<n-2;i++){ this.set(x+i,this.g-3,'='); if (i%2) this.coin(x+i,this.g-4); } if (this.g>=10) for (let i=6;i<n-5;i++) this.set(x+i,this.g-6,'='); this.foesIn(x,n); this.foe(x+n-3); if (this.g>=10){ this.lv.items.push({x:(x+8)*TILE+20,y:(this.g-7)*TILE+20,k:this.pick(['banana','heart','potion'])}); } }
  moveh(){ this.ground(2); const k = this.int(1,2); for (let i=0;i<k;i++){ const x = this.air(11, this.wi===2?'lava':0); this.plat(x+4,this.g,3,'move',3,0,260-this.diff*8,this.r()); this.arc(x+2,7,this.g-3); this.ground(4); } }
  movev(){ this.ground(2); const k = this.int(2,3); for (let i=0;i<k;i++){ this.air(2); const x = this.air(3); this.plat(x,this.g-1.5,3,'move',0,2,210-this.diff*4,i*.5); this.coin(x+1,this.g-5); } this.air(2); this.ground(4); }
  van(){ this.ground(2); const k = this.int(3,5); for (let i=0;i<k;i++){ this.air(2); const x = this.air(2); this.plat(x,this.g-(i%3),2,'van',0,0,100,0); this.coin(x,this.g-2-(i%3)); this.coin(x+1,this.g-2-(i%3)); } this.air(2); this.ground(4); }
  spikes(){ this.ground(2); const k = this.int(2,3); for (let i=0;i<k;i++){ const n = this.int(3,6), x = this.air(n,'spike'); if (n>3) for (let j=0;j<2;j++) this.set(x+Math.floor(n/2)-1+j,this.g-2,'='); this.arc(x,n,this.g-4); this.ground(this.int(4,5)); } this.foe(this.x-2); }
  lava(){ this.ground(2); const k = this.int(3,5); for (let i=0;i<k;i++){ const a = this.air(this.int(2,3),'lava'); if (this.r()<.6) this.lv.jets.push({x:a*TILE+40,ph:this.r(),per:170}); if (i<k-1){ const h = this.int(0,2); for (let j=0;j<2;j++) this.col(c=>{ for (let y=this.g-h;y<ROWS;y++) c[y] = 'S'; }); this.coin(this.x-1,this.g-h-2); this.coin(this.x-2,this.g-h-2); } } this.ground(4); }
  tunnel(){ const n = this.int(13,18), x = this.ground(n), top = this.g-5; for (let i=1;i<n-1;i++) for (let y=0;y<=top;y++) this.set(x+i,y,'S'); for (let i=3;i<n-3;i+=2) this.coin(x+i,this.g-1); const k = 1+Math.round(this.diff/2); for (let i=0;i<Math.min(3,k);i++){ const f = this.pick(this.cfg.foes.filter(f=>f!=='brute'&&f!=='moth'&&f!=='drone'&&f!=='spider').concat(['ink'])); this.foe(x+5+i*4,f); } if (n>15) this.set(x+7,this.g-1,'S'); }
  web(){ const n = this.int(12,15), x = this.ground(n); for (let i=3;i<n-3;i++) for (let y=1;y<4;y++) if ((i+y)%4<2) this.set(x+i,this.g-y,'W'); this.foe(x+5,'spider'); this.foe(x+n-4,this.pick(['spider','hedge'])); for (let i=4;i<n-3;i+=3) this.coin(x+i,this.g-4); }
  tower(){ this.ground(2); const a = this.ground(6), h = 6; for (let i=1;i<5;i++) this.set(a+i,this.g-3,'='); const y = this.g; for (let i=0;i<7;i++) this.col(c=>{ for (let r=y-h;r<ROWS;r++) c[r] = r<y?'S':'G'; if (y-h>=5) c[y-h-4] = 'B'; }); for (let i=0;i<7;i++) this.coin(this.x-7+i,y-h-1); if (this.cfg.foes.includes('skel')) this.lv.foes.push({type:'skel',x:(this.x-3)*TILE,y:(y-h)*TILE-42}); const b = this.ground(6); this.set(b+1,y-3,'='); this.set(b+2,y-3,'='); this.foe(b+4); }
  belt(){ this.ground(2); const k = 2; for (let i=0;i<k;i++){ const n = this.int(7,9), x = this.ground(n, this.r()<.55?'<':'>'); this.arc(x+1,5,this.g-2); this.foe(x+n-2); if (i<k-1){ this.air(3); } } this.ground(3); }
  crush(){ this.ground(3); const k = this.int(2,3); for (let i=0;i<k;i++){ const x = this.ground(2); this.lv.crush.push({x:x*TILE,w:80,y0:(this.g-7)*TILE,y1:this.g*TILE,per:170-this.diff*6,ph:i*.37}); this.ground(4); this.coin(x+3,this.g-1); this.coin(x+4,this.g-1); } this.foe(this.x-2); }
  laser(){ this.ground(3); const k = this.int(3,4); for (let i=0;i<k;i++){ const x = this.ground(1); this.set(x,this.g-6,'S'); this.lv.lasers.push({x:x*TILE+20,y0:(this.g-5)*TILE,y1:this.g*TILE,per:190,on:85,ph:i*.31}); const a = this.ground(4); this.coin(a+1,this.g-1); this.coin(a+2,this.g-1); } this.foe(this.x-3); }
  wall(){ for (let i=0;i<3;i++) this.col(c=>c.fill('S')); }
  portalPair(ax,ay,bx,by){ const c = this.lv.portals.length/2; const p = (x,y,tx,ty)=>this.lv.portals.push({x:x*TILE+20,y:y*TILE,tx:tx*TILE+20,ty:ty*TILE,c}); p(ax,ay,bx,by); p(bx,by,ax,ay); }
  portal(){ const a = this.ground(8); this.foe(a+3); this.arc(a+1,4,this.g-2); const g1 = this.g; this.wall(); this.shift(); const b = this.ground(9); this.portalPair(a+6,g1-1,b+2,this.g-1); this.foe(b+7); }
  portal2(){ const a = this.ground(6), g1 = this.g; const x = this.air(14); for (let i=6;i<14;i++){ this.set(x+i,4,'S'); this.coin(x+i,2+(i%2)); } const b = this.ground(6); this.portalPair(a+4,g1-1,x+7,3); this.foe(b+3); for (let i=0;i<2;i++) for (let j=0;j<2;j++) this.set(x+2+i*5+j,this.g-1,'='); this.plat(x+11,this.g-1,2,'move',0,1,200,0); }
  brute(){ const x = this.ground(16); this.lv.foes.push({type:'brute',x:(x+9)*TILE,y:this.g*TILE-66}); for (let i=3;i<7;i++) this.set(x+i,this.g-3,'='); for (let i=11;i<14;i++) this.set(x+i,this.g-3,'='); this.crate(x+5,this.g-7,'rune'); }

  // ---- tramos con estrella ----
  starSpring(){ const x = this.ground(12); this.set(x+3,this.g-1,'J'); for (let i=5;i<9;i++) this.set(x+i,this.g-6,'='); this.star(x+7,this.g-8); for (let i=0;i<4;i++) this.coin(x+3,this.g-3-i); this.foe(x+9); }
  starSecret(){ const x = this.ground(14), g = this.g; for (let i=1;i<3;i++) this.set(x+i,g-3,'='); for (let i=4;i<12;i++) for (let y=1;y<=5;y++){ const inner = i>4&&i<11&&y<5; this.set(x+i,g-y, inner?' ':'S'); } this.set(x+4,g-1,'X'); this.set(x+4,g-2,'X'); for (let i=6;i<10;i++) this.coin(x+i,g-1); this.star(x+9,g-3); this.lv.secrets = (this.lv.secrets||[]).concat({x0:x+4,x1:x+11,y0:g-5,y1:g}); }
  starWarp(){ const x = this.ground(3); this.chimney(2,'room'); this.ground(6); this.foe(x+8); this.lv.wantRoom = true; }
  star(x,y){ this.lv.stars.push({x:x*TILE+20,y:y*TILE+20}); }

  build(){
    const len = 450 + Math.round(this.diff*18), kinds = ['starSpring','starSecret','starWarp'];
    for (let i=(this.wi*3+this.li)%3;i--;) kinds.push(kinds.shift());
    this.ground(13); let bag = [], last = '', st = 0, ck = 0, br = !this.cfg.foes.includes('brute');
    while (this.x<len){
      const f = this.x/len;
      if (st<3 && f>(st+.55)/3){ this[kinds[st++]](); this.ground(2); continue; }
      if (ck<2 && f>(ck+1)/3){ const x = this.ground(6); this.lv.checks.push({x:(x+2)*TILE+20,y:this.g*TILE}); this.crate(x+4,this.g-4,'heart'); ck++; continue; }
      if (!br && f>.8){ br = true; this.brute(); continue; }
      if (!bag.length) { bag = this.cfg.chunks.slice(); for (let i=bag.length-1;i>0;i--){ const j = this.int(0,i); [bag[i],bag[j]] = [bag[j],bag[i]]; } }
      let i = bag.findIndex(c=>c!==last); if (i<0) i = 0; last = bag.splice(i,1)[0];
      this[last](); if (this.r()<.6) this.shift(); this.ground(this.int(2,4));
    }
    while (st<3){ this[kinds[st++]](); this.ground(3); }
    const e = this.ground(15), lv = this.lv;
    lv.goal = {x:(e+9)*TILE, y:this.g*TILE};
    lv.main = {x0:0, x1:this.x*TILE};
    this.room();
    return this.done({x:3*TILE, y:10*TILE-36});
  }
  room(){ // sala secreta a la que se entra por una chimenea
    const lv = this.lv; this.g = 11; this.wall(); const x = this.x;
    for (let i=0;i<24;i++) this.col(c=>{ c[0] = c[1] = 'S'; for (let y=11;y<ROWS;y++) c[y] = 'S'; });
    for (let i=5;i<18;i++) for (let y=0;y<4;y++) if ((i+y)%2 && y!==2) this.coin(x+i,9-y*1.5);
    for (let i=8;i<15;i++) this.set(x+i,6,'='); this.star(x+11,4);
    for (let i=0;i<2;i++) for (let y=9;y<11;y++) this.set(x+20+i,y,'C');
    lv.room = {x0:x*TILE, x1:(x+24)*TILE, sx:(x+2)*TILE, sy:9*TILE};
    lv.warps.push({x:x+20,y:9,h:2,to:'back'}); this.wall();
  }
  arena(){
    const x = this.ground(24); const lv = this.lv;
    for (const a of [3,17]) for (let i=0;i<4;i++) this.set(x+a+i,this.g-3,'=');
    this.set(1,this.g,'J'); this.set(22,this.g,'J'); this.crate(11,this.g-5,'heart'); this.crate(12,this.g-5,'potion');
    lv.main = {x0:0,x1:24*TILE}; lv.arena = true; lv.goal = null;
    return this.done({x:3*TILE,y:10*TILE-36});
  }
  done(start){ const lv = this.lv; lv.grid = this.cols; lv.w = this.cols.length; lv.start = start; lv.world = this.wi; lv.level = this.li; lv.scene = this.cfg.scene; lv.name = this.cfg.name; return lv; }
}
function makeLevel(w, l){
  if (l===4){ const b = WORLDS[w].boss; return new Builder(w,l,{name:b.stage,scene:'boss',chunks:[],foes:['ink']}).arena(); }
  return new Builder(w,l,WORLDS[w].levels[l]).build();
}
