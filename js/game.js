// Motor. players es una lista: para el cooperativo basta con pasar dos héroes a Game.start().
const FLOOR = 400;
const Game = {
  state:'menu', V:{w:960,h:560,s:1,oy:0}, t:0, players:[], shake:0, msgs:[],
  active(){ return this.state==='play'; },
  init(cv){ this.cv = cv; this.x = cv.getContext('2d',{alpha:false}); this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches; this.res = 1; this.resize();
    const again = ()=>{ this.resize(); setTimeout(()=>this.resize(),120); setTimeout(()=>this.resize(),450); }; addEventListener('resize',again); addEventListener('orientationchange',again); if (window.visualViewport) visualViewport.addEventListener('resize',()=>this.resize()); if (window.ResizeObserver) (this.ro = new ResizeObserver(()=>this.resize())).observe(cv);
    let last = 0, acc = 0; const loop = n=>{ requestAnimationFrame(loop); let d = n-last; last = n; if (this.state==='menu'||this.hold){ acc = 0; return; } if (d>14.5&&d<19) d = 16.667; // absorbe el temblor de un monitor de 60 Hz
      acc = Math.min(67,acc+d); let k = 0; const a = performance.now(); while (acc>=16.6){ acc -= 16.667; k++; if (this.state==='play'||this.state==='ending') this.step(); if (this.state==='menu') return; } if (k||this.redraw){ this.redraw = false; this.draw(); } if (this.state==='play') this.tune(d,performance.now()-a); }; requestAnimationFrame(loop); },
  // Calidad adaptable: si no llega a ~55 fps baja la resolución interna; si bajar no ayuda (p. ej. modo ahorro a 30 Hz), la devuelve.
  tune(d,cpu){ const q = this.tq = this.tq||{n:0,d:0,bad:0}; if (d>120) return; q.n++; q.d += d; if (q.n<75) return; const avg = q.d/q.n; q.n = q.d = 0; this.fps = 1000/avg; if (q.stop) return;
    if (q.try){ if (avg>q.try*.93){ this.res = q.was; q.stop = true; } else q.bad = 0; q.try = 0; if (q.stop) return this.resize(); }
    q.bad = avg>18.2?q.bad+1:0; if (q.bad>=2&&this.res>.5){ q.try = avg; q.was = this.res; this.res = Math.max(.5,this.res*.8); q.bad = 0; this.resize(); } },
  resize(){ const cv = this.cv, W = cv.clientWidth||innerWidth, H = cv.clientHeight||innerHeight, k = `${W}x${H}x${this.res}x${devicePixelRatio}`; if (k===this.rk&&!this.lvNew) return; this.rk = k; this.lvNew = false;
    const d = Math.min(2,devicePixelRatio||1)*this.res, tall = W/H<.95, V = this.V, s = Math.max(4,Math.floor((tall?W/450:Math.max(H/560,W/1400))*d*40))/40; // casillas en píxeles enteros: sin costuras ni reescalado
    const cw = Math.round(W*d), ch = Math.round(H*d); if (cv.width!==cw||cv.height!==ch){ cv.width = cw; cv.height = ch; } V.s = s; V.css = s/d; V.w = cw/s; V.h = ch/s; V.pad = tall?Math.min(290,Math.max(0,V.h-600)):0; V.oy = Math.round((V.h-560-V.pad)*s)/s;
    const i = typeof Touch!=='undefined'?Touch.insets():{l:0,r:0,t:0,b:0}, z = V.k = Math.max(1,Math.min(1.4,.86/V.css)); V.hud = {l:i.l/V.css,t:i.t/V.css,w:(V.w-(i.l+i.r)/V.css)/z,h:V.h/z,pad:V.pad,res:(62/V.css)/z};
    if (typeof Touch!=='undefined') Touch.layout(); if (this.lv){ this.assets(); this.camInit = true; if (this.players.length) this.follow(); this.redraw = true; } },
  assets(){ const w = this.lv.world, key = w+this.lv.scene, V = this.V; if (key!==this.akey){ freeBackdrop(this.back); this.akey = key; this.pal = WORLDS[w].pal; this.back = makeBackdrop(this.pal,this.lv.scene,w,1); this.tk = ''; }
    if (this.tk!==w+'x'+V.s){ freeTiles(this.tiles); this.tk = w+'x'+V.s; this.tiles = makeTiles(this.pal,w,V.s); if (this.coins) this.coins.forEach(freeCanvas); this.coins = null; } this.dropChunks(); },
  // El terreno fijo se pinta una vez por trozos de 10 columnas y se reutiliza
  dropChunks(){ if (this.chunks) for (const q of this.chunks.values()) freeCanvas(q.cv); this.chunks = new Map(); },
  dirty(cx){ for (const i of [cx,cx+1]){ const q = this.chunks.get(Math.floor(i/10)); if (q) q.ok = false; } },
  chunk(n){ const S = this.V.s; let q = this.chunks.get(n); if (q) this.chunks.delete(n); else if (this.chunks.size>7){ const o = this.chunks.keys().next().value; q = this.chunks.get(o); this.chunks.delete(o); q.ok = false; } else { const cv = document.createElement('canvas'); cv.width = Math.round(400*S); cv.height = Math.round(560*S); q = {cv,ok:false}; } this.chunks.set(n,q); if (q.ok) return q.cv;
    q.ok = true; const x = q.cv.getContext('2d'), lv = this.lv, T = this.tiles, X0 = n*10; x.setTransform(1,0,0,1,0,0); x.clearRect(0,0,q.cv.width,q.cv.height); x.setTransform(S,0,0,S,-X0*40*S,0);
    for (const d of lv.decor) if (d.x>=X0-2&&d.x<X0+12&&lv.grid[d.x][d.y-1]===' ') drawDecor(x,lv.world,d.k,d.x*TILE+20,d.y*TILE,this.pal);
    for (let i=Math.max(0,X0-1);i<X0+10&&i<lv.w;i++) for (let j=0;j<ROWS;j++){ const ch = lv.grid[i][j]; if (' HLXQ'.includes(ch)||this.bumps.some(b=>b.x===i&&b.y===j)) continue; const g = this.tileArt(i,j,ch); if (g) x.drawImage(g[0],i*40,j*40,g[1],40); } return q.cv; },
  tileArt(i,j,ch){ const g = this.lv.grid, T = this.tiles, up = g[i][j-1]; if (ch==='G') return [up!=='G'&&!'S<>'.includes(up)?T.Gt:T.G,40]; if (ch==='C') return g[i-1]&&g[i-1][j]==='C'?null:[up==='C'?T.Cm:T.Ct,80]; return [T[ch],40]; },

  // Partida a medias: foto del nivel (control alcanzado, monedas, estrellas y lo ya recogido, roto o vencido) para seguir otro día
  sig(){ const q = this.lv; return [q.w,q.foes.length,q.items.length,q.coins.length,q.stars.length,q.checks.length].join(); }, // si una actualización cambia el nivel, la foto ya no vale
  keep(){ if (!this.lv||!this.players.length||!(this.state==='play'||this.state==='pause')) return; const has = l=>new Set(l.filter(o=>o.id!==undefined).map(o=>o.id)), it = has(this.items), fo = has(this.foes), miss = (n,h)=>Array.from({length:n},(_,i)=>i).filter(i=>!h.has(i));
    save.mid = {w:this.w,l:this.l,sig:this.sig(),check:{x:this.check.x,y:this.check.y},on:this.lv.checks.map(k=>k.on?1:0),got:this.got,score:this.score,stars:this.stars,time:this.time,items:miss(this.nItems,it),foes:miss(this.nFoes,fo),used:this.used,phase:this.boss?this.boss.phase:0}; },
  restore(m){ const lv = this.lv; this.check = m.check; lv.checks.forEach((k,i)=>k.on = !!m.on[i]); this.got = m.got; this.score = m.score; this.stars = m.stars; this.time = m.time; this.used = m.used; for (const k in m.used){ const [x,y] = k.split(','); lv.grid[x][y] = m.used[k]; }
    const it = new Set(m.items), fo = new Set(m.foes); this.items = this.items.filter(o=>!it.has(o.id)); this.foes = this.foes.filter(o=>!fo.has(o.id)); },
  start(w,l,heroes,fresh){
    const lv = this.lv = makeLevel(w,l); this.bumps = []; this.players = []; this.lvNew = true; this.resize(); this.assets(); this.heroes = heroes; this.w = w; this.l = l; this.t = 0; this.time = 0; this.score = 0; this.got = 0; this.stars = 0; this.shake = 0; this.stop = 0;
    this.shots = []; this.bad = []; this.parts = []; this.haz = []; this.msgs = []; this.check = lv.start; this.bumps = [];
    this.foes = lv.foes.map(f=>this.mkFoe(f.type,f.x,f.y)); this.items = lv.items.map(i=>({...i,still:1})).concat(lv.coins.map(o=>({...o,k:'coin',still:1})),lv.stars.map((o,i)=>({...o,k:'star',still:1,i})));
    this.items.forEach((o,i)=>o.id = i); this.foes.forEach((o,i)=>o.id = i); this.nItems = this.items.length; this.nFoes = this.foes.length; this.used = {}; this.refills = [];
    const m = save.mid, on = !fresh&&m&&m.w===w&&m.l===l&&m.sig===this.sig(); if (on) this.restore(m);
    this.players = heroes.map((id,i)=>this.mkPlayer(id,i)); this.boss = lv.arena?makeBoss(WORLDS[w].boss,w,heroes[0]):null; this.cam = 0; this.camInit = true; this.state = 'play'; Input.release();
    const u = save.stats.use; heroes.forEach(h=>u[h] = (u[h]||0)+1); save.world = w; save.last = w*5+l; if (on&&this.boss&&m.phase) this.bossAt(m.phase); this.keep(); persist();
    this.say(lv.name, on&&m.time>300?'Sigues donde lo dejaste':`Mundo ${w+1}-${l+1}`, 150); Sound.music(lv.arena?'boss':WORLDS[w].music);
  },
  mkPlayer(id,i){ const h = HEROES.find(h=>h.id===id), p = newBody(this.check.x+i*34,this.check.y,h); return Object.assign(p,{hero:h,i,hp:h.hp,energy:50,inv:90,cd:0,atk:0,anim:0,st:'idle',dead:0,turbo:0,rune:0,magic:0,burst:0,zone:this.lv.main,sq:0}); },
  mkFoe(type,x,y){ const d = FOES[type]; return {type,x,y,w:d.w,h:d.h,hp:d.hp*(type==='brute'?1+this.w*.15:1),vx:0,vy:0,dir:-1,d,hx:x,hy:y,t:Math.floor(x)%97,wind:0,wi:this.w,flash:0,cd:60}; },
  say(a,b,t){ this.msgs = [{a,b,t,t0:t}]; },
  add(n,x,y){ this.score += n; if (x!==undefined) this.parts.push({k:'txt',s:'+'+n,x,y,vx:0,vy:-1,life:45}); },
  burst(x,y,cols,n=8,sp=3){ if (this.parts.length>160) return; for (let i=0;i<n;i++){ const a = Math.random()*TAU, v = sp*(.4+Math.random()); this.parts.push({k:i%3?'dot':'star',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,g:.12,life:22+Math.random()*16,c:cols[i%cols.length],r:2+Math.random()*4}); } },
  near(x,y){ let b = null, m = 1e9; for (const p of this.players) if (!p.dead){ const d = Math.abs(p.x-x)+Math.abs(p.y-y); if (d<m){ m = d; b = p; } } return b; },

  step(){
    if (this.stop>0){ this.stop--; return; }
    this.t++; const t = this.t, lv = this.lv;
    if (this.state==='play'){ this.time++; save.stats.time++; if (this.time%300===0){ this.keep(); persist(); } }
    for (const p of this.players) this.stepHero(p,t);
    Input.clear(); if (this.state==='menu') return;
    const L = this.cam-220, R = this.cam+this.V.w+220;
    for (const e of this.foes) if (e.x>L && e.x<R) stepFoe(this,e,t);
    this.foes = this.foes.filter(e=>!e.gone);
    if (this.boss) this.boss.step(this,t);
    this.stepShots(t); this.stepTraps(t,L,R); this.stepItems(t);
    for (const p of this.parts){ p.x += p.vx; p.y += p.vy; p.vy += p.g||0; p.life--; } this.parts = this.parts.filter(p=>p.life>0);
    if (this.bumps.length) this.bumps = this.bumps.filter(b=>{ if (--b.t>0) return true; this.dirty(b.x); return false; }); for (const m of this.msgs) m.t--; this.msgs = this.msgs.filter(m=>m.t>0);
    if (this.shake>0) this.shake -= .6;
    this.follow();
    if (this.state==='ending' && --this.endT<=0) this.finish();
  },
  follow(){ const p = this.players.find(p=>!p.dead)||this.players[0], z = p.zone, vw = this.V.w, look = p.face*Math.min(70,vw*.09)+p.vx*9;
    let to = p.x+13-vw*.45+look; const max = z.x1-vw; to = max<z.x0 ? (z.x0+z.x1-vw)/2 : Math.max(z.x0,Math.min(max,to));
    this.cam = this.camInit?to:this.cam+(to-this.cam)*.1; this.camInit = false; },

  stepHero(p,t){
    p.anim++; if (p.inv>0) p.inv--; if (p.cd>0) p.cd--; if (p.atk>0) p.atk = Math.max(0,p.atk-.09); if (p.sq>.01||p.sq<-.01) p.sq *= .8; else p.sq = 0;
    for (const k of ['turbo','rune','magic']) if (p[k]>0) p[k]--;
    if (p.dead){ p.dead++; p.vy += .5; p.y += p.vy; if (p.dead>95) this.afterDeath(p); return; }
    if (this.state==='ending'){ p.vx *= .8; p.vy += .9; moveBox(this.lv,p); p.st = 'win'; return; }
    const inp = Input.read(p.i,this.players.length), was = p.ground, vy0 = p.vy;
    p.boost = p.turbo>0?1.3:1; p.assist = Input.isTouch; stepPlayer(p,inp,this.lv,t);
    if (p.jumped){ Sound.sfx('jump'); save.stats.jumps++; p.sq = -.8; } if (p.springed){ Sound.sfx('spring'); p.sq = -1; } if (p.ported){ Sound.sfx('portal'); this.burst(p.x+13,p.y+18,['#ff9ed2','#8ff0ff','#fff'],16,4); this.camInit = Math.abs(p.x-this.cam-this.V.w/2)>this.V.w; }
    if (p.ground&&!was&&vy0>5){ p.sq = 1; for (const o of [-1,1]) this.parts.push({k:'dot',x:p.x+13,y:p.y+36,vx:o*1.5,vy:-.4,life:14,c:'#fff',r:4}); }
    if (p.ground && Math.abs(p.vx)>5 && t%7===0) this.parts.push({k:'dot',x:p.x+13-p.face*10,y:p.y+35,vx:-p.vx*.1,vy:-.5,life:14,c:'#ffffffcc',r:4});
    p.st = p.inv>70&&p.hurt?'hurt':!p.ground?(p.vy<0?'jump':'fall'):Math.abs(p.vx)>4.2?'run':Math.abs(p.vx)>.4?'walk':'idle';
    if (p.bump) this.bump(p.bump.x,p.bump.y,p);
    // ataque
    if (inp.attack && p.cd<=0){ p.cd = p.hero.atk.cd; this.fire(p,0,0); }
    if (p.burst>0 && t%4===0){ p.burst--; this.fire(p,(Math.random()-.5)*2.2,0); }
    p.energy = Math.min(100,p.energy+.045); if (inp.specialPressed){ if (p.energy>=100) this.special(p); else this.parts.push({k:'txt',s:'Falta energía',x:p.x+13,y:p.y-20,vx:0,vy:-.7,life:35}); }
    // peligros del terreno
    const cy = Math.floor((p.y+p.h-6)/TILE); for (const cx of [Math.floor((p.x+5)/TILE),Math.floor((p.x+p.w-5)/TILE)]){ const c = tileAt(this.lv,cx,cy); if (c==='^'||c==='L'){ this.hurt(p,c==='L'?2:1,0); if (!p.dead){ p.vy = -14.5; p.sprung = 1; } break; } }
    if (p.y>ROWS*TILE+60){ this.kill(p); return; }
    // chimeneas y puntos de control
    if (!inp.down) p.used = false; // hay que soltar ▼ antes de usar otra chimenea
    p.canEnter = null; if (p.ground && p.under==='C') for (const w of this.lv.warps) if (w.to && p.x+13>w.x*TILE+8 && p.x+13<w.x*TILE+72){ p.canEnter = w; if (inp.down&&!p.used) this.warp(p,w); break; } if (p.i===0){ Touch.enter(!!p.canEnter); Touch.power(p.energy); }
    for (const k of this.lv.checks) if (!k.on && Math.abs(p.x+13-k.x)<34){ k.on = true; this.check = {x:k.x-13,y:k.y-36}; Sound.sfx('check'); this.burst(k.x,k.y-70,['#ffe14d','#fff'],14); p.hp = Math.min(p.hero.hp,p.hp+1); this.say('Punto de control','',70); this.keep(); persist(); }
    const g = this.lv.goal; if (g && this.state==='play' && p.zone===this.lv.main && p.x+13>g.x-16) this.win();
  },
  fire(p,ay,k){ const a = p.hero.atk, sp = (k||p.hero.id); p.atk = 1; const vx = p.face*(a.speed+Math.abs(p.vx)*.35), dmg = a.dmg*(p.rune>0?2:1), arc = a.arc||0;
    this.shots.push({k:sp,x:p.x+13+p.face*22,y:p.y+10,vx,vy:ay-(arc?arc*5.5:0),g:arc*.3,r:9,dmg,life:a.life,home:a.home}); if (p.rune>0) this.shots.push({k:sp,x:p.x+13+p.face*18,y:p.y+2,vx,vy:ay-1.4-(arc?arc*5.5:0),g:arc*.3,r:9,dmg:a.dmg,life:a.life,home:a.home});
    save.stats.shots++; Sound.sfx(p.hero.snd); },
  special(p){ p.energy = 0; p.atk = 1; save.stats.specials++; Sound.sfx('special'); const x = p.x+13+p.face*20, y = p.y+14, id = p.hero.id; this.burst(x,y,[p.hero.color,p.hero.color2,'#fff'],20,5);
    if (p.hero.sp==='giant') this.shots.push({k:'roll',x,y:y-6,vx:p.face*7.5,vy:0,g:0,r:30,dmg:5,life:140,pierce:1,ghost:1,hit:new Map()});
    if (p.hero.sp==='nova'){ this.nova = 34; this.novaAt = {x:p.x+13,y:p.y+18}; for (const e of this.foes) if (e.x>this.cam-20&&e.x<this.cam+this.V.w+20) this.hitFoe(e,5); if (this.boss) this.boss.damage(this,10); this.bad = []; }
    if (p.hero.sp==='fan') for (let i=0;i<7;i++) this.shots.push({k:id,x,y,vx:p.face*(5+i*.9),vy:-9+i*1.35,g:.3,r:11,dmg:1.6,life:100});
    if (p.hero.sp==='burst'){ p.burst = 14; p.turbo = 360; } },
  hurt(p,n,dir,why){ if (p.inv>0||p.magic>0||p.dead||this.state!=='play') return; if (this.onHurt) this.onHurt(why); p.hp -= n; p.hurt = 1; Sound.sfx('hurt'); this.shake = 6; if (p.hp<=0) return this.kill(p); p.inv = 100; p.vx = dir*5; p.vy = -6; p.plat = null; },
  kill(p){ if (p.dead||this.state!=='play') return; p.hp = 0; p.dead = 1; p.st = 'dead'; p.anim = 0; p.vy = -12; save.stats.deaths++; Sound.sfx('dead'); this.shake = 8; },
  afterDeath(p){ if (p.gone) return; if (this.players.some(q=>!q.dead)){ p.gone = 1; return; }
    save.lives--; if (save.lives<=0){ this.state = 'over'; save.mid = null; save.lives = 5; save.coins += this.got; this.record(); persist(); Sound.music(null); Sound.sfx('lose'); UI.lose(this.score); return; }
    persist(); this.bad = []; this.haz = []; this.shots = []; this.players = this.heroes.map((h,i)=>this.mkPlayer(h,i)); if (this.lv.arena){ const ph = this.boss?this.boss.phase:0; this.boss = makeBoss(WORLDS[this.w].boss,this.w,this.heroes[0]); this.bossAt(ph); } this.camInit = true; UI.fade(); },
  away(){ if (this.state==='ending') this.finish(); this.keep(); persist(); if (this.active()) UI.pause(); }, // al salir de la app: si ya había ganado, cuenta la victoria
  bossAt(ph){ this.boss.phase = ph; this.boss.hp = this.boss.max*(3-ph)/3; },
  record(){ save.score += this.score; save.stats.record = Math.max(save.stats.record,this.score); this.score = 0; },
  warp(p,w){ p.used = true; Sound.sfx('warp'); UI.fade(); const r = this.lv.room; if (w.to==='room'){ p.back = {x:w.x*TILE+27,y:w.y*TILE-36}; p.zone = r; p.x = r.sx; p.y = r.sy; this.say('¡Zona secreta!','',80); } else { p.zone = this.lv.main; const b = p.back||this.lv.start; p.x = b.x; p.y = b.y; } p.vx = p.vy = 0; p.inv = 60; p.hurt = 0; this.camInit = true; },

  bump(cx,cy,p){ const lv = this.lv, ch = tileAt(lv,cx,cy), X = cx*TILE+20, Y = cy*TILE; this.bumps.push({x:cx,y:cy,t:10}); this.dirty(cx);
    for (const e of this.foes) if (Math.abs(e.x+e.w/2-X)<36 && Math.abs(e.y+e.h-Y)<6) this.hitFoe(e,3);
    if (ch==='B'){ lv.grid[cx][cy] = this.used[cx+','+cy] = ' '; Sound.sfx('brick'); this.add(20); for (const [a,b] of [[-2,-6],[2,-6],[-3,-3],[3,-3]]) this.parts.push({k:'brick',x:X,y:Y+20,vx:a,vy:b,g:.45,life:50,c:this.pal.brick}); }
    else if (ch==='Q'||ch==='H'){ lv.grid[cx][cy] = 'U'; if (!lv.arena) this.used[cx+','+cy] = 'U'; const k = cx+','+cy, l = lv.loot[k]||'coin'; if (lv.arena) this.refill = {x:cx,y:cy,t:this.t+900}, (this.refills = this.refills||[]).push(this.refill);
      if (l==='coin'){ this.coin(X,Y-14); this.parts.push({k:'coin',x:X,y:Y-10,vx:0,vy:-6,g:.4,life:26}); } else if (l==='coins') for (let i=0;i<6;i++) this.items.push({k:'coin',x:X,y:Y-14,vx:(i-2.5)*1.1,vy:-7-i%2*2,life:420,wait:18}); else { this.items.push({k:l,x:X,y:Y-14,vx:l==='heart'||l==='potion'?0:1.1,vy:-7,life:900,wait:18}); Sound.sfx('crate'); } }
    else Sound.sfx('bump'); },
  coin(x,y){ this.got++; save.stats.coins++; Sound.sfx('coin'); this.add(50); for (const p of this.players) p.energy = Math.min(100,p.energy+1.6); if ((save.coins+this.got)%100===0){ save.lives++; Sound.sfx('life'); this.say('¡Vida extra!','100 monedas',90); } },
  take(o,p){ const P = '#fff'; this.burst(o.x,o.y,['#ffe14d',P],7,2.4);
    if (o.k==='coin') return this.coin(o.x,o.y);
    if (o.k==='star'){ this.stars |= 1<<o.i; Sound.sfx('star'); return this.add(1000,o.x,o.y-20); }
    this.add(200,o.x,o.y-20); Sound.sfx(o.k==='life'?'life':'power'); const hp = n=>p.hp = Math.min(p.hero.hp,p.hp+n);
    ({heart:()=>hp(3),banana:()=>{ hp(1); this.add(500); },potion:()=>p.energy = 100,bolt:()=>p.turbo = 600,rune:()=>p.rune = 720,magic:()=>p.magic = 480,life:()=>{ save.lives++; this.say('¡Vida extra!','',80); }})[o.k](); },
  stepItems(t){ if (this.nova>0) this.nova--; if (this.refills) this.refills = this.refills.filter(r=>{ if (t<r.t) return true; if (this.lv.grid[r.x][r.y]==='U'){ this.lv.grid[r.x][r.y] = 'Q'; this.dirty(r.x); } return false; });
    for (const o of this.items){ if (o.wait) o.wait--; if (!o.still){ const b = {x:o.x-10,y:o.y-10,w:20,h:20,vx:o.vx,vy:Math.min(10,o.vy+.4)}; const v = o.vx; moveBox(this.lv,b); o.x = b.x+10; o.y = b.y+10; o.vx = b.hitX?-v:o.k==='coin'&&b.ground?v*.8:v; o.vy = b.vy; if (--o.life<0) o.off = 1; }
      for (const p of this.players) if (!p.dead && !o.wait && !o.off && Math.abs(p.x+13-o.x)<28 && Math.abs(p.y+18-o.y)<32){ o.off = 1; this.take(o,p); } }
    this.items = this.items.filter(o=>!o.off); },

  stepShots(t){
    for (const s of this.shots){ s.life--; s.vy += s.g; if (s.home){ let b = null, m = 260; for (const e of this.foes){ const dx = (e.x+e.w/2-s.x)*Math.sign(s.vx), dy = Math.abs(e.y+e.h/2-s.y); if (dx>0&&dx<m&&dy<130){ m = dx; b = e; } } const ty = b?b.y+b.h/2:null; if (ty!==null) s.vy += Math.max(-.5,Math.min(.5,(ty-s.y)*.02)); s.vy *= .92; }
      s.x += s.vx; s.y += s.vy; if (s.life<=0) s.off = 1;
      const cx = Math.floor(s.x/TILE), cy = Math.floor(s.y/TILE);
      if (solidAt(this.lv,cx,cy)){ if (s.ghost){ if (tileAt(this.lv,cx,cy)==='B') this.bump(cx,cy); } else { s.off = 1; this.burst(s.x,s.y,['#fff',this.players[0].hero.color2],5,2); } }
      const can = o=>{ if (!s.hit) return true; const h = s.hit.get(o); if (h!==undefined && (!s.every||t-h<s.every)) return false; s.hit.set(o,t); return true; };
      for (const e of this.foes) if (!s.off && !e.gone && !e.sq && s.x+s.r>e.x && s.x-s.r<e.x+e.w && s.y+s.r>e.y && s.y-s.r<e.y+e.h && can(e)){ this.hitFoe(e,s.dmg,Math.sign(s.vx)); if (!s.pierce) s.off = 1; }
      const b = this.boss; if (b && !s.off && b.hits(s.x,s.y,s.r) && can(b)){ b.damage(this,s.dmg); this.burst(s.x,s.y,['#fff',this.players[0].hero.color],5,3); if (!s.pierce) s.off = 1; } }
    this.shots = this.shots.filter(s=>!s.off);
    for (const s of this.bad){ if (s.wait>0){ s.wait--; continue; } s.life--; s.vy += s.g||0; s.x += s.vx; s.y += s.vy; if (s.life<=0||s.y>700) s.off = 1; if (!s.ghost && solidAt(this.lv,Math.floor(s.x/TILE),Math.floor(s.y/TILE))){ s.off = 1; this.burst(s.x,s.y,['#fff','#ffb52e'],5,2); if (s.k==='bomb') this.haz.push({k:'boom',x:s.x-34,y:s.y-34,w:68,h:68,warn:0,life:12,dmg:1}); }
      for (const p of this.players) if (!s.off && s.x+s.r>p.x+3 && s.x-s.r<p.x+p.w-3 && s.y+s.r>p.y+3 && s.y-s.r<p.y+p.h){ this.hurt(p,1,Math.sign(s.vx),s.k); if (s.k!=='wave') s.off = 1; } }
    this.bad = this.bad.filter(s=>!s.off); },
  hitFoe(e,n,dir=0){ if (e.gone||e.sq) return; e.hp -= n; e.flash = 6; if (dir&&!e.d.big){ e.vx += dir*1.5; } if (e.hp>0){ Sound.sfx('hit'); return; }
    e.gone = 1; save.stats.foes++; Sound.sfx('foe'); this.add(e.d.pts,e.x+e.w/2,e.y-8); this.burst(e.x+e.w/2,e.y+e.h/2,['#fff','#ffe14d','#ff9ec4'],e.d.big?26:12,e.d.big?6:3.5); for (const p of this.players) p.energy = Math.min(100,p.energy+7); if (e.d.big){ this.shake = 8; for (let i=0;i<8;i++) this.items.push({k:'coin',x:e.x+33,y:e.y+20,vx:(i-3.5),vy:-8,life:420,wait:15}); } },
  stepTraps(t,L,R){ const lv = this.lv, box = (p,x,y,w,h)=>p.x+p.w-4>x&&p.x+4<x+w&&p.y+p.h-3>y&&p.y+4<y+h;
    for (const p of this.players){ if (p.dead) continue;
      for (const z of lv.lasers) if (z.x>L&&z.x<R&&laserOn(z,t)===2&&box(p,z.x-5,z.y0,10,z.y1-z.y0)) this.hurt(p,1,p.x+13<z.x?-1:1);
      for (const z of lv.crush) if (z.x>L&&z.x<R){ const y = crushY(z,t); if (box(p,z.x+4,y-400,z.w-8,400)) this.hurt(p,1,p.x+13<z.x+z.w/2?-1:1); }
      for (const z of lv.jets) if (z.x>L&&z.x<R){ const y = jetY(z,t); if (box(p,z.x-10,y-10,20,20)) this.hurt(p,1,p.x+13<z.x?-1:1); }
      for (const h of this.haz) if (h.warn<=0 && box(p,h.x,h.y,h.w,h.h)) this.hurt(p,h.dmg,p.x+13<h.x+h.w/2?-1:1,h.k); }
    for (const z of lv.crush) if (z.x>L&&z.x<R&&Math.abs(crushY(z,t)-z.y1)<1&&crushY(z,t-1)<z.y1-1){ Sound.sfx('slam'); this.shake = Math.max(this.shake,3); }
    for (const h of this.haz){ if (h.warn>0) h.warn--; else h.life--; } this.haz = this.haz.filter(h=>h.life>0); },

  win(){ if (this.state!=='play') return; this.state = 'ending'; this.endT = 130; Sound.music(null); Sound.sfx('win'); this.say('¡Nivel superado!','',130); for (const p of this.players) this.burst(p.x+13,p.y,['#ffe14d','#ff9ec4','#8ff0ff'],30,6); },
  finish(){ const {w,l} = this, i = w*5+l, sec = Math.round(this.time/60), id = `${w}-${l}`, bonus = Math.max(0,(this.lv.arena?180:300)-sec)*20; this.score += bonus; const o = save.best[id]||{score:0,time:9999,stars:0,coins:0}, rec = this.score>o.score;
    const r = {w,l,score:this.score,bonus,time:sec,coins:this.got,stars:this.stars,record:rec,arena:!!this.lv.arena}; save.best[id] = {score:Math.max(o.score,this.score),time:Math.min(o.time,sec),stars:o.stars|this.stars,coins:Math.max(o.coins,this.got)};
    save.coins += this.got; this.got = 0; save.mid = null; save.stats.levels++; r.last = i===TOTAL-1; r.unlocked = i>=save.max&&l===4&&!r.last; save.max = Math.max(save.max,Math.min(TOTAL-1,i+1)); if (r.last) save.won = true; if (this.lv.arena) save.stats.bosses++; this.record(); persist(); this.state = 'over'; UI.win(r); },
};
const laserOn = (z,t)=>{ const k = (t+z.ph*z.per)%z.per; return k<z.on?2:k>z.per-28?1:0; };
const crushY = (z,t)=>{ const k = ((t/z.per+z.ph)%1), h = z.y1-z.y0; return k<.5?z.y0:k<.58?z.y0+h*Math.pow((k-.5)/.08,2):k<.7?z.y1:z.y1-h*(k-.7)/.3; };
const jetY = (z,t)=>{ const k = ((t/z.per+z.ph)%1); return k>.7?620:560-Math.sin(k/.7*Math.PI)*330; };

function stepFoe(G,e,t){
  e.t++; if (e.flash>0) e.flash--; if (e.sq){ if (--e.sq<=1) e.gone = 1; return; }
  const p = G.near(e.x,e.y), mx = e.x+e.w/2, my = e.y+e.h/2, dx = p?p.x+13-mx:9999, dy = p?p.y+18-my:9999, see = Math.abs(dx)<330&&Math.abs(dy)<170, sp = e.d.sp*(1+G.w*.05), T = e.type;
  const toss = (k,vx,vy,g,r=8)=>G.bad.push({k,x:mx+e.dir*14,y:e.y+10,vx,vy,g,r,life:180});
  if (e.d.fly){
    if (T==='moth'){ if (see&&e.cd--<0){ e.dive = 60; e.cd = 150; } if (e.dive>0){ e.dive--; e.vx += Math.sign(dx)*.12; e.vy += Math.sign(dy)*.12; } else { e.vx = Math.sin(e.t*.02)*sp; e.vy = (e.hy-e.y)*.02+Math.cos(e.t*.06)*.8; } e.vx = Math.max(-2.6,Math.min(2.6,e.vx)); e.vy = Math.max(-2.4,Math.min(2.4,e.vy)); }
    if (T==='shade'){ if (see){ e.vx += Math.sign(dx)*.05; e.vy += Math.sign(dy)*.05; } e.vx = Math.max(-sp,Math.min(sp,e.vx*.99)); e.vy = Math.max(-sp,Math.min(sp,e.vy*.99)); if (!see) e.vy = Math.sin(e.t*.05)*.5; }
    if (T==='drone'){ e.vx += Math.sign(see?dx:e.hx-e.x)*.05; e.vx = Math.max(-sp,Math.min(sp,e.vx)); e.vy = (e.hy-e.y)*.03+Math.sin(e.t*.08)*.5; if (see&&Math.abs(dx)<50&&e.cd--<0){ G.bad.push({k:'bomb',x:mx,y:e.y+30,vx:0,vy:1,g:.25,r:10,life:200}); e.cd = 80; } }
    if (T==='spider'){ if (Math.abs(dx)<90&&!e.drop&&e.y<=e.hy+2) e.drop = 1; const c = Math.floor(mx/TILE); if (e.drop===1){ e.vy = Math.min(8,e.vy+.4); if (solidAt(G.lv,c,Math.floor((e.y+e.h+8)/TILE))||e.y>500){ e.drop = 2; e.cd = 45; } } else if (e.drop===2){ e.vy = 0; if (--e.cd<0){ e.vy = -1.8; if (e.y<=e.hy){ e.drop = 0; e.vy = 0; } } } else e.vy = Math.sin(e.t*.05)*.5; e.thread = Math.max(1,e.y+e.h+40); e.vx = 0; }
    e.x += e.vx; e.y += e.vy; if (Math.abs(e.vx)>.1) e.dir = Math.sign(e.vx); if (T==='spider'&&p) e.dir = Math.sign(dx)||1;
  } else {
    let v = e.dir*sp; const face = ()=>{ if (dx) e.dir = Math.sign(dx); };
    if (T==='frog'){ v = e.ground?0:e.dir*sp; if (e.ground&&--e.cd<0){ if (see) face(); e.vy = -10; e.cd = 45; } }
    if (T==='toast'){ if (see) face(); v = e.dir*sp; if (e.ground&&e.t%50===0) e.vy = -8; }
    if (T==='skel'||T==='bot'){ if (e.wind>0){ v = 0; face(); if (--e.wind===1) T==='skel'?toss('bone',e.dir*(3+Math.abs(dx)*.008),-7,.25):toss('spark',e.dir*5,0,0); } else if (see&&--e.cd<0){ e.wind = 28; e.cd = 110; } }
    if (T==='jam'){ if (e.rush>0){ e.rush--; v = e.dir*4.4; } else if (see&&Math.abs(dy)<60&&--e.cd<0){ face(); e.rush = 70; e.cd = 90; } }
    if (T==='brute'){ if (see) face(); if (see&&e.ground&&--e.cd<0){ e.vy = -11; e.cd = 150; e.slam = 1; } }
    e.vx += (v-e.vx)*(T==='frog'?1:.25); e.vy = Math.min(12,e.vy+.55); const was = e.ground;
    if (was&&e.vy>=0&&T!=='frog'){ const ax = Math.floor((e.vx>0?e.x+e.w+2:e.x-2)/TILE), ay = Math.floor((e.y+e.h+4)/TILE), c = tileAt(G.lv,ax,ay); if (!SOLID.has(c)&&c!=='='){ e.vx = 0; if (!e.rush) e.dir *= -1; else e.rush = 0; } }
    moveBox(G.lv,e); if (e.hitX) e.dir = -e.hitX; if (e.slam&&e.ground){ e.slam = 0; G.shake = 6; Sound.sfx('slam'); for (const o of [-1,1]) G.bad.push({k:'wave',x:mx+o*30,y:e.y+e.h-14,vx:o*4,vy:0,r:12,life:55}); }
  }
  if (e.y>640){ e.gone = 1; return; }
  for (const q of G.players){ if (q.dead||q.x+q.w-3<e.x||q.x+3>e.x+e.w||q.y+q.h<e.y||q.y+4>e.y+e.h) continue;
    if (q.magic>0){ G.hitFoe(e,9); continue; }
    if (q.vy>0&&q.y+q.h-q.vy<e.y+16&&!e.d.spiky){ q.vy = Input.read(q.i,G.players.length).jump?-13:-9; q.sprung = 0; q.y = e.y-q.h; Sound.sfx('stomp'); G.hitFoe(e,2); if (e.gone&&!e.d.fly){ e.gone = 0; e.sq = 16; } G.stop = 2; }
    else if (e.t>5) G.hurt(q,e.d.big?2:1,Math.sign(q.x+13-mx)||1); }
}

// ---- jefes: cada ataque es un generador que avanza un fotograma por yield ----
function makeBoss(cfg,w,heroId){
  const alt = cfg.id==='morgat'&&heroId==='morgat', B = {id:cfg.id,name:alt?'Reina Ceniza':cfg.name,alt,max:cfg.hp,hp:cfg.hp,x:760,y:FLOOR,w:{octo:104,root:100,morgat:80,mech:120,toaster:140,paradox:124}[cfg.id],h:{octo:136,root:150,morgat:142,mech:164,toaster:128,paradox:150}[cfg.id],vx:0,vy:0,dir:-1,phase:0,cast:0,flash:0,inv:90,sq:0,intro:80};
  const wait = function*(n){ for (let i=0;i<n;i++) yield; }, spd = ()=>1+B.phase*.13+w*.025, kind = alt?'ember':{morgat:'orb'}[cfg.id]||cfg.id;
  const look = G=>{ const p = G.near(B.x,B.y); if (p) B.dir = p.x+13<B.x?-1:1; return p; }, shoot = (G,x,y,vx,vy,o={})=>G.bad.push({k:kind,x,y,vx,vy,r:11,life:260,...o});
  const A = {
    *hop(G){ const p = look(G); B.sq = 1; yield* wait(34/spd()); B.sq = -.5; B.vy = -14; B.vx = Math.max(-3.4,Math.min(3.4,((p?p.x:B.x)-B.x)/48)); do yield; while (B.y<FLOOR); B.vx = 0; B.sq = 1; G.shake = 9; Sound.sfx('slam'); for (const o of [-1,1]) shoot(G,B.x+o*B.w/2,FLOOR-14,o*3.6*spd(),0,{k:'wave',r:10,life:75}); yield* wait(12); B.sq = 0; },
    *volley(G){ const p = look(G); B.cast = 40; yield* wait(26); const n = 3+B.phase, x = B.x+B.dir*50, y = B.y-B.h*.55, a = p?Math.atan2(p.y+18-y,p.x+13-x):0; for (let i=0;i<n;i++) shoot(G,x,y,Math.cos(a+(i-(n-1)/2)*.24)*4.2*spd(),Math.sin(a+(i-(n-1)/2)*.24)*4.2*spd()); Sound.sfx('dark'); },
    *rain(G){ B.cast = 60; Sound.sfx('warn'); const n = 5+B.phase*2; for (let i=0;i<n;i++){ const p = G.near(B.x,B.y), x = i%3===0&&p?p.x+13:50+Math.random()*860; G.haz.push({k:'mark',x:x-14,y:FLOOR-6,w:28,h:6,warn:999,life:1,ttl:52}); shoot(G,x,-30,0,5.5,{g:.06,wait:34}); yield* wait(11/spd()); } },
    *spikes(G){ B.cast = 50; const p = G.near(B.x,B.y), c = p?p.x+13:480; for (let i=0;i<3+B.phase;i++){ const x = Math.max(30,Math.min(930,c+(i-1-B.phase/2)*105)); G.haz.push({k:'spike',x:x-20,y:FLOOR-88,w:40,h:88,warn:42,life:34,dmg:1}); } Sound.sfx('warn'); yield* wait(46); Sound.sfx('slam'); G.shake = 5; yield* wait(30); },
    *charge(G){ look(G); const d = B.dir; for (let i=0;i<58/spd();i++){ B.sq = Math.sin(i)*.4; yield; } B.sq = 0; B.vx = d*5.4*spd(); for (let i=0;i<150&&!(d<0?B.x<=B.w/2+8:B.x>=952-B.w/2);i++) yield; B.vx = 0; G.shake = 10; Sound.sfx('slam'); B.sq = .8; yield* wait(46); B.sq = 0; },
    *beam(G){ look(G); B.cast = 70; const d = B.dir, x = d<0?0:B.x+40, wd = d<0?B.x-40:960-B.x-40; G.haz.push({k:'beam',x,y:FLOOR-32,w:Math.max(10,wd),h:24,warn:40,life:18,dmg:1}); Sound.sfx('warn'); yield* wait(40); Sound.sfx('zap'); yield* wait(26); },
    *summon(G){ B.cast = 40; yield* wait(24); if (G.foes.length<3) for (const o of [-1,1]){ const T = {octo:'ink',root:'frog',morgat:'shade',mech:'bot',toaster:'toast',paradox:o>0?'drone':'toast'}[cfg.id], f = G.mkFoe(T,Math.max(20,Math.min(900,B.x+o*120)),T==='shade'||T==='drone'?210:300); G.foes.push(f); G.burst(f.x+16,f.y+16,['#fff','#ff9ed2'],10); } Sound.sfx('portal'); yield* wait(20); },
    *blink(G){ G.burst(B.x,B.y-70,['#8b3fc4','#7dffb0','#fff'],20,5); Sound.sfx('warp'); B.hide = 1; yield* wait(26); const p = G.near(B.x,B.y); B.x = p&&p.x<480?640+Math.random()*220:100+Math.random()*220; B.hide = 0; G.burst(B.x,B.y-70,['#8b3fc4','#7dffb0','#fff'],20,5); look(G); yield* wait(14); },
    *spiral(G){ B.cast = 90; for (let i=0;i<14+B.phase*5;i++){ const a = i*.62; shoot(G,B.x,B.y-B.h*.55,Math.cos(a)*3.2,Math.sin(a)*3.2,{life:200}); if (i%3===0) Sound.sfx('pop'); yield* wait(5); } } };
  const K = {octo:[['hop','volley'],['hop','rain','volley'],['hop','hop','rain','summon','volley']],root:[['spikes','volley'],['spikes','charge','rain'],['charge','spikes','summon','rain']],morgat:[['blink','volley'],['blink','spiral','spikes'],['blink','volley','blink','spiral','summon']],mech:[['beam','volley'],['charge','beam','rain'],['beam','hop','rain','summon','charge']],toaster:[['rain','hop'],['charge','rain','summon'],['hop','rain','charge','volley','hop']],paradox:[['spiral','hop','volley'],['blink','beam','rain','spikes'],['blink','spiral','charge','spikes','summon','beam']]}[cfg.id];
  let run = null, n = 0;
  B.hits = (x,y,r)=>!B.hide&&x+r>B.x-B.w/2&&x-r<B.x+B.w/2&&y+r>B.y-B.h&&y-r<B.y;
  B.damage = (G,d)=>{ if (B.inv>0||B.dead||B.hide) return; B.hp -= d; B.flash = 5; Sound.sfx('hit'); G.score += Math.round(d*30); for (const p of G.players) p.energy = Math.min(100,p.energy+1.2);
    const ph = B.hp<=B.max/3?2:B.hp<=B.max*2/3?1:0; if (B.hp<=0){ B.hp = 0; B.dead = 1; G.bad = []; G.haz = []; G.foes.forEach(f=>G.hitFoe(f,99)); Sound.music(null); Sound.sfx('roar'); G.add(5000*(w+1),B.x,B.y-B.h); } else if (ph>B.phase){ B.phase = ph; B.inv = 80; B.sq = 1; B.vx = 0; run = null; n = 0; B.rest = 60; Sound.sfx('roar'); G.shake = 12; G.say(ph===1?'¡Se ha enfadado!':'¡Última fase!',B.name,80); } };
  B.step = (G,t)=>{ if (B.unsq>0&&--B.unsq===0) B.sq = 0; if (B.flash>0) B.flash--; if (B.inv>0) B.inv--; if (B.cast>0) B.cast--; for (const h of G.haz) if (h.ttl&&--h.ttl<=0) h.life = 0;
    if (B.dead){ B.dead++; B.sq = Math.sin(t*.8); if (B.dead%9===0){ G.burst(B.x+(Math.random()-.5)*B.w,B.y-Math.random()*B.h,['#fff','#ffe14d','#ff8f5a'],14,5); G.shake = 6; Sound.sfx('foe'); } if (B.dead>110){ G.boss = null; G.win(); } return; }
    B.vy += .7; B.x = Math.max(B.w/2,Math.min(960-B.w/2,B.x+B.vx)); B.y += B.vy; if (B.y>=FLOOR){ B.y = FLOOR; B.vy = 0; }
    if (B.intro>0){ B.intro--; if (B.intro===50){ Sound.sfx('roar'); G.shake = 8; G.say(B.name,'Jefe final',90); } return; }
    if (B.rest>0){ B.rest--; if (!B.rest) B.sq = 0; } else { if (!run) run = A[K[B.phase][n++%K[B.phase].length]](G); if (run.next().done){ run = null; B.rest = Math.round(66/spd()); } }
    if (B.hide) return; for (const p of G.players){ if (p.dead||p.x+p.w<B.x-B.w/2+8||p.x>B.x+B.w/2-8||p.y+p.h<B.y-B.h||p.y>B.y) continue; if (p.vy>0&&p.y+p.h-p.vy<B.y-B.h+34){ p.vy = -13.5; p.sprung = 1; p.vx = (p.x+13<B.x?-1:1)*5; Sound.sfx('stomp'); B.damage(G,3); B.sq = .8; B.unsq = 9; } else G.hurt(p,1,p.x+13<B.x?-1:1,'contacto'); } };
  return B;
}

// ---- dibujo ----
Game.draw = function(){
  const x = this.x, V = this.V, lv = this.lv, t = this.t, pal = this.pal, cam = Math.round(this.cam*V.s)/V.s, px = v=>Math.round(v*V.s)/V.s, sh = this.calm?0:Math.max(0,this.shake), oy = V.oy; if (!lv) return;
  x.setTransform(V.s,0,0,V.s,0,0); drawBackdrop(x,this.back,this.cam,V.w,0,V.h,560+oy);
  x.fillStyle = lv.world===2||lv.scene==='lava'?'#ff7a2e':pal.body; if (V.pad) x.fillRect(0,560+oy,V.w,V.pad);
  x.save(); x.translate(px(-cam+(Math.random()-.5)*sh),px(oy+(Math.random()-.5)*sh)); use(x);
  const a = Math.max(0,Math.floor(cam/TILE)), b = Math.min(lv.w-1,Math.floor((cam+V.w)/TILE)+1), T = this.tiles, vis = (X,w=80)=>X>cam-w-60&&X<cam+V.w+w;
  if (V.pad) for (let i=a;i<=b;i++) if (lv.grid[i][13]===' '||lv.grid[i][13]==='=') { x.fillStyle = '#2a214055'; x.fillRect(i*TILE,560,40.5,V.pad); }
  for (let n=Math.floor(a/10);n<=Math.floor(b/10);n++) x.drawImage(this.chunk(n),n*400,0,400,560);
  const p0 = this.players[0], sec = lv.secrets||[];
  // casillas vivas: lava, cajas que brillan, muros falsos y bloques golpeados
  for (let i=a;i<=b;i++){ const col = lv.grid[i]; for (let j=0;j<ROWS;j++){ const ch = col[j]; if (ch!=='L'&&ch!=='Q'&&ch!=='X') continue; const X = i*TILE, Y = j*TILE;
    if (ch==='L'){ const top = col[j-1]!=='L'; x.fillStyle = '#ff7a2e'; x.fillRect(X,Y+(top?8:0),40,top?32:40); if (top){ x.fillStyle = '#ffd24a'; x.beginPath(); x.moveTo(X,Y+16); for (let k=0;k<=4;k++) x.lineTo(X+k*10,Y+8+Math.sin(t*.06+(i*4+k)*.8)*3); x.lineTo(X+40,Y+16); x.fill(); } }
    else if (ch==='X'){ x.globalAlpha = p0.x+26>X-6&&p0.x<X+46?.35:1; x.drawImage(T.S,X,Y,40,40); x.globalAlpha = 1; }
    else if (!this.bumps.length||!this.bumps.some(q=>q.x===i&&q.y===j)) x.drawImage(T['Q'+[0,0,0,1,2,1][Math.floor(t/9)%6]],X,Y,40,40); } }
  for (const q of this.bumps){ const ch = lv.grid[q.x][q.y]; if (' HLX'.includes(ch)) continue; const g = ch==='Q'?[T.Q0,40]:this.tileArt(q.x,q.y,ch); if (g) x.drawImage(g[0],q.x*40,px(q.y*40-Math.sin(q.t/10*Math.PI)*9),g[1],40); }
  for (const s of sec) if (vis(s.x0*TILE,400)){ const inn = p0.x+26>s.x0*TILE&&p0.x<(s.x1+1)*TILE&&p0.y+36>s.y0*TILE+8; s.a = (s.a===undefined?1:s.a)+((inn?0:1)-(s.a===undefined?1:s.a))*.15; s.draw = s.a; }
  for (const w of lv.warps) if (w.to&&vis(w.x*TILE)){ drawItem(x,'star',w.x*TILE+40,w.y*TILE-26+Math.sin(t*.08)*4,t,.45); }
  for (const k of lv.checks) if (vis(k.x)){ line(k.x,k.y,k.x,k.y-78,INK,7); line(k.x,k.y,k.x,k.y-78,'#cfa36a',3); el(k.x,k.y-88,15,15,k.on?'#ffe14d':'#a9b3c9',3); star(k.x,k.y-88,9,k.on?'#fff':'#7f8aa6',0,.5,5,k.on?t*.04:0); }
  if (lv.goal&&vis(lv.goal.x,200)){ const g = lv.goal, Y = g.y-62; rr(g.x-46,g.y-12,92,14,4,pal.stone,3); el(g.x,Y,46,56,'#fff',3); for (let i=0;i<4;i++) el(g.x,Y,40-i*9,50-i*11,['#ff9ed2','#8b7bf0','#5cc9f5','#fff7c2'][i],0,t*.02*(i%2?1:-1)); for (let i=0;i<7;i++){ const q = t*.02+i*TAU/7; star(g.x+Math.cos(q)*47,Y+Math.sin(q)*57,9,'#ffe14d',2); } }
  for (const o of lv.portals) if (vis(o.x)){ const C = [['#ff9ed2','#e0529a'],['#8ff0ff','#2f9fd0'],['#ffe14d','#e39a1f'],['#a8f59a','#3fa85a']][o.c%4]; el(o.x,o.y,24,42,C[1],3); el(o.x,o.y,17,33,C[0],0); el(o.x,o.y,9,20,'#fff',0,t*.05); for (let i=0;i<3;i++){ const q = t*.05+i*2.1; star(o.x+Math.cos(q)*26,o.y+Math.sin(q)*42,5,'#fff',1.5); } }
  for (const z of lv.jets) if (vis(z.x)){ const y = jetY(z,t); if (y<600){ el(z.x,y,14,16,'#ff8f2e',3); el(z.x,y+3,7,9,'#ffe27a',0); } }
  for (const z of lv.lasers) if (vis(z.x)){ const s = laserOn(z,t); rr(z.x-13,z.y0-4,26,14,4,'#4a5b6b',2.5); if (s===2){ line(z.x,z.y0+10,z.x,z.y1,'#ff5e5766',14+Math.sin(t)*2); line(z.x,z.y0+10,z.x,z.y1,'#ff5e57',7); line(z.x,z.y0+10,z.x,z.y1,'#fff',2.5); } else if (s===1) line(z.x,z.y0+10,z.x,z.y1,'#ff5e5788',2); }
  for (const z of lv.crush) if (vis(z.x)){ const y = crushY(z,t), m = z.x+z.w/2; rr(m-11,-20,22,Math.max(4,y),2,'#8fa4ae',3); rr(z.x+2,y-46,z.w-4,40,7,lv.world===4?'#e09a55':'#e2725b',3); for (let i=0;i<4;i++) poly([z.x+5+i*18,y-7,z.x+14+i*18,y,z.x+22+i*18,y-7],'#fff',2); }
  for (const q of lv.plats) if (vis(q.x,200)){ if (!platOn(q,t)) continue; const o = platPos(q,t), v = q.kind==='van', d = v&&q.t0!==undefined?t-q.t0:0; x.globalAlpha = d?Math.max(.2,1-d/50):1; rr(o.x+(d?Math.sin(t*1.5)*2:0),o.y,q.w,16,8,v?'#ffffffee':pal.accent,3); if (v) for (let i=0;i<3;i++) el(o.x+14+i*q.w/3.2,o.y+14,11,7,'#ffffffcc',0); else for (let i=0;i<2;i++) el(o.x+q.w*(.25+i*.5),o.y+8,3,3,INK,0); x.globalAlpha = 1; }
  for (const o of this.items) if (vis(o.x)) if (o.still||o.life>120||o.life%8<4) if (o.k==='coin') this.drawCoin(x,o.x,o.y+(o.still?Math.sin(t*.06+o.x)*2.5:0),t+o.x*.2); else drawItem(x,o.k,o.x,o.y+(o.still?Math.sin(t*.06+o.x)*2.5:0),t+o.x*.2);
  for (const s of sec) if (s.draw>.03&&vis(s.x0*TILE,400)){ x.globalAlpha = s.draw; for (let i=s.x0+1;i<s.x1;i++) for (let j=s.y0+1;j<s.y1;j++) x.drawImage(T.S,i*TILE,j*TILE,40.4,40.4); x.globalAlpha = 1; }
  for (const h of this.haz){ if (h.k==='mark'){ el(h.x+14,FLOOR-3,22,6,'#ff5e57aa',0); } else if (h.warn>0){ x.globalAlpha = .35+.3*Math.sin(t*.6); if (h.k==='spike') el(h.x+20,FLOOR-3,26,8,'#ff5e57',0); else rr(h.x,h.y+9,h.w,6,3,'#ff5e57',0); x.globalAlpha = 1; } else if (h.k==='spike') for (let i=0;i<2;i++) poly([h.x+i*20,FLOOR,h.x+10+i*20,h.y+i*14,h.x+20+i*20,FLOOR],pal.stone,3); else if (h.k==='beam'){ rr(h.x,h.y,h.w,h.h,10,'#ff5e57',0); rr(h.x,h.y+7,h.w,h.h-14,5,'#fff',0); } else el(h.x+h.w/2,h.y+h.h/2,h.w/2,h.h/2,'#ffcf3f',3); }
  for (const e of this.foes) if (vis(e.x)){ if (e.flash>0) x.globalAlpha = .45; drawFoe(x,e,e.x+e.w/2,e.y+e.h,e.t); x.globalAlpha = 1; if (e.d.big){ rr(e.x,e.y-28,e.w,8,4,'#2a2140',0); rr(e.x+2,e.y-26,Math.max(0,(e.w-4)*Math.min(1,e.hp/(e.d.hp*(1+this.w*.15)))),4,2,'#ff5273',0); } }
  const B = this.boss; if (B&&!B.hide){ x.globalAlpha = B.flash>0?.5:1; el(B.x,FLOOR+2,B.w*.55,7,'#2a214033',0); drawBoss(x,B,B.x,B.y,t); x.globalAlpha = 1; }
  for (const p of this.players){ if (p.gone||(p.inv>0&&!p.dead&&this.state==='play'&&t%8<3)) continue; const X = p.x+13, Y = p.y+36; if (p.magic>0) for (let i=0;i<3;i++) star(X-p.vx*(i+1)*2,Y-28,30-i*5,`hsla(${t*9+i*50} 95% 65% / .35)`,0,.7,8,t*.1+i); if (p.turbo>0&&Math.abs(p.vx)>3) for (let i=0;i<3;i++) line(X-p.face*(20+i*8),Y-12-i*14,X-p.face*(42+i*8),Y-12-i*14,'#fff',3); drawHero(x,p.hero.id,X,Y,{st:p.st,t:p.anim,atk:p.atk,face:p.face,sq:p.sq}); if (p.canEnter) label(x,Input.isTouch?'Pulsa ▼':`${keyName(save.keys[0].down)} para entrar`,X,p.y-46); }
  for (const s of this.shots) drawShot(x,s,t); for (const s of this.bad) if (!(s.wait>0)) drawShot(x,s,t);
  if (this.nova>0){ const k = 1-this.nova/34, n = this.novaAt; x.globalAlpha = 1-k; el(n.x,n.y,k*620,k*620,'#c6fff966',0); for (let i=0;i<14;i++) star(n.x+Math.cos(i*.449)*k*560,n.y+Math.sin(i*.449)*k*300,20,'#fff',2,.4,4); x.globalAlpha = 1; }
  for (const q of this.parts){ x.globalAlpha = Math.min(1,q.life/14); if (q.k==='txt') label(x,q.s,q.x,q.y,15); else if (q.k==='coin') drawItem(x,'coin',q.x,q.y,t*3); else if (q.k==='brick') rr(q.x-8,q.y-6,16,12,2,q.c,2); else if (q.k==='star') star(q.x,q.y,q.r*1.5,q.c,0,.45,4,q.life*.1); else el(q.x,q.y,q.r,q.r,q.c,0); x.globalAlpha = 1; }
  if (this.w===0&&this.l===0) for (const [X,s] of hintList()) if (vis(X,300)) label(x,s,X,215,17*Math.min(1.2,V.k));
  const z = p0.zone, dark = pal.stone2; x.fillStyle = dark; if (z.x0>cam) x.fillRect(cam-20,-oy-20,z.x0-cam+20,V.h+40); if (z.x1<cam+V.w) x.fillRect(z.x1,-oy-20,cam+V.w-z.x1+40,V.h+40);
  x.restore(); const h = V.hud; x.save(); x.translate(h.l,h.t); x.scale(V.k,V.k); this.hud(x,h,t); x.restore();
};
Game.drawCoin = function(x,X,Y,t){ if (!this.coins) this.coins = Array.from({length:12},(_,i)=>{ const cv = document.createElement('canvas'); cv.width = cv.height = Math.ceil(30*this.V.s); const q = cv.getContext('2d'); q.scale(this.V.s,this.V.s); drawItem(q,'coin',15,15,(i+.5)/12*Math.PI/.07); return cv; }); const a = t*.07/Math.PI, i = Math.floor((a-Math.floor(a))*12), S = this.V.s; use(x); x.drawImage(this.coins[i],Math.round((X-15)*S)/S,Math.round((Y-15)*S)/S,this.coins[i].width/S,this.coins[i].height/S); };
function hintList(){ const k = save.keys[0], T = Input.isTouch; return [[230,T?'Muévete con las flechas':`Muévete con ${keyName(k.left)} y ${keyName(k.right)}, o con las flechas`],[620,T?'Mantén Saltar para llegar más alto':`Salta con ${keyName(k.jump)}: mantén pulsado para llegar más alto`],[1040,T?'Ataca y cae encima de los bichos':`Ataca con ${keyName(k.attack)} · Poder especial con ${keyName(k.special)}`]]; }
function label(x,s,X,Y,sz=16){ x.font = `${sz}px "Lilita One", sans-serif`; x.textAlign = 'center'; x.lineWidth = 5; x.strokeStyle = INK; x.strokeText(s,X,Y); x.fillStyle = '#fff'; x.fillText(s,X,Y); x.textAlign = 'left'; }
Game.hud = function(x,V,t){ const p = this.players[0], n = V.w<560, L = 14, txt = (s,X,Y,z,al='left')=>{ x.font = `${z}px "Lilita One", sans-serif`; x.textAlign = al; x.lineWidth = 5; x.strokeStyle = INK; x.strokeText(s,X,Y); x.fillStyle = '#fff'; x.fillText(s,X,Y); x.textAlign = 'left'; }; use(x);
  el(L+24,38,25,25,p.hero.color2,3); x.save(); x.beginPath(); x.arc(L+24,38,23,0,TAU); x.clip(); drawHero(x,p.hero.id,L+22+p.hero.hud[0],84+p.hero.hud[1],{st:p.st==='hurt'?'hurt':'idle',t,atk:0,face:1},1); x.restore();
  const bw = n?104:150; rr(L+54,18,bw,17,8,'#2a2140cc',2.5); const k = Math.max(0,p.hp/p.hero.hp); if (k>0) rr(L+56,20,(bw-4)*k,13,6,k>.5?'#5fd35a':k>.25?'#ffb52e':'#ff5273',0); for (let i=1;i<p.hero.hp;i++) line(L+54+bw*i/p.hero.hp,20,L+54+bw*i/p.hero.hp,33,'#2a214088',1.5);
  rr(L+54,40,bw*.86,12,6,'#2a2140cc',2.5); if (p.energy>3) rr(L+56,42,(bw*.86-4)*p.energy/100,8,4,p.energy>=100?`hsl(${190+Math.sin(t*.15)*20} 90% 65%)`:'#5aa8e8',0);
  ITEM_ART.life&&drawItem(x,'heart',L+66,68,t,.7); txt('×'+save.lives,L+78,74,17);
  const R = V.w-V.res; drawItem(x,'coin',R-(n?56:62),30,0,.85); txt(String(this.got+save.coins),R-(n?42:46),37,20); if (!n){ txt(String(this.score).padStart(6,'0'),V.w/2,36,24,'center'); } else txt(String(this.score),R,62,16,'right');
  if (!this.lv.arena) for (let i=0;i<3;i++) star((n?R-46:V.w/2-24)+i*(n?20:24),n?80:56,n?9:11,this.stars>>i&1?'#ffe14d':'#2a214066',2.5,.55);
  let bx = L+66; for (const [k,m,ic] of [['turbo',600,'bolt'],['rune',720,'rune'],['magic',480,'magic']]) if (p[k]>0){ drawItem(x,ic,bx,102,t,.75); rr(bx-14,116,28*Math.min(1,p[k]/m),4,2,'#fff',0); bx += 38; }
  const b = this.boss; if (b&&!b.intro){ const W = Math.min(420,V.w-60), X = (V.w-W)/2, Y = V.pad?120:78; rr(X,Y,W,18,9,'#2a2140',3); if (b.hp>0) rr(X+3,Y+3,(W-6)*b.hp/b.max,12,6,['#ff8f5a','#ff5e57','#d8327a'][b.phase],0); for (const f of [1/3,2/3]) line(X+W*f,Y+2,X+W*f,Y+16,'#fff9',2); txt(b.name,V.w/2,Y-5,17,'center'); }
  for (const m of this.msgs){ x.globalAlpha = Math.min(1,m.t/20,(m.t0-m.t)/8); const Y = V.pad?230:V.h*.33, z = Math.min(44,V.w/(m.a.length*.56)); txt(m.a,V.w/2,Y,z,'center'); if (m.b) txt(m.b,V.w/2,Y-z,20,'center'); x.globalAlpha = 1; } };
