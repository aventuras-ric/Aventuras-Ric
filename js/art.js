// Arte vectorial original. Cada figura se dibuja con el origen en el centro de los pies.
const INK = '#2a2140', TAU = Math.PI*2;
if (typeof CanvasRenderingContext2D!=='undefined') for (const K of [CanvasRenderingContext2D,window.Path2D]) if (K&&!K.prototype.roundRect) K.prototype.roundRect = function(x,y,w,h,r){ // Safari anterior a la 16
  const m = Math.min(Math.abs(w),Math.abs(h))/2, q = [0,1,2,3].map(i=>Math.max(0,Math.min(m,Array.isArray(r)?(r[i]===undefined?r[0]:r[i]):r||0))); this.moveTo(x+q[0],y); this.arcTo(x+w,y,x+w,y+h,q[1]); this.arcTo(x+w,y+h,x,y+h,q[2]); this.arcTo(x,y+h,x,y,q[3]); this.arcTo(x,y,x+w,y,q[0]); this.closePath(); };
let c; // contexto activo
const use = x=>{ c = x; c.lineJoin = c.lineCap = 'round'; };
const fs = (f,s=2.5)=>{ if (f){ c.fillStyle = f; c.fill(); } if (s){ c.lineWidth = s; c.strokeStyle = INK; c.stroke(); } };
const el = (x,y,rx,ry,f,s,r=0)=>{ c.beginPath(); c.ellipse(x,y,Math.max(0,rx),Math.max(0,ry),r,0,TAU); fs(f,s); };
const rr = (x,y,w,h,r,f,s)=>{ c.beginPath(); c.roundRect(x,y,w,h,r); fs(f,s); };
const poly = (p,f,s)=>{ c.beginPath(); for (let i=0;i<p.length;i+=2) i?c.lineTo(p[i],p[i+1]):c.moveTo(p[0],p[1]); c.closePath(); fs(f,s); };
const path = (d,f,s=2.5)=>{ const p = new Path2D(d); if (f){ c.fillStyle = f; c.fill(p); } if (s){ c.lineWidth = s; c.strokeStyle = INK; c.stroke(p); } };
const line = (x,y,a,b,col,w)=>{ c.beginPath(); c.moveTo(x,y); c.lineTo(a,b); c.lineWidth = w; c.strokeStyle = col; c.stroke(); };
const limb = (x,y,a,b,col,w)=>{ line(x,y,a,b,INK,w+4.5); line(x,y,a,b,col,w); };
const eye = (x,y,r=2.6,shut)=>{ if (shut){ line(x-r,y-r,x+r,y+r,INK,2); line(x+r,y-r,x-r,y+r,INK,2); } else { el(x,y,r,r*1.35,INK,0); el(x+r*.3,y-r*.5,r*.4,r*.45,'#fff',0); } };
const star = (x,y,r,f,s=2,k=.5,n=5,a=0)=>{ c.beginPath(); for (let i=0;i<n*2;i++){ const q = i%2?r*k:r, t = a-Math.PI/2+i*Math.PI/n; c.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q); } c.closePath(); fs(f,s); };
const toast = (x,y,r)=>{ c.save(); c.translate(x,y); path(`M${-r*.8} ${r} L${-r*.8} 0 C${-r*1.5} ${-r*.9} ${-r*.5} ${-r*1.2} 0 ${-r} C${r*.5} ${-r*1.2} ${r*1.5} ${-r*.9} ${r*.8} 0 L${r*.8} ${r}Z`,'#f5cf8a',2.2); c.restore(); };

const yarn = (x,y,r,a=0)=>{ el(x,y,r,r,'#6fa58c',2.4); c.save(); c.translate(x,y); c.rotate(a); c.beginPath(); c.arc(0,0,r*.9,0,TAU); c.clip(); c.lineWidth = Math.max(1.2,r*.1); c.strokeStyle = '#3f6b58'; for (const [q,n] of [[0,3],[1.1,3],[2.2,2]]){ c.rotate(q); for (let i=0;i<n;i++){ c.beginPath(); c.arc(0,-r*1.3,r*(.75+i*.28),.4,Math.PI-.4); c.stroke(); } } c.restore(); };
const zap = (x,y,k,s)=>poly([x+2*k,y-9*k,x-6*k,y+1.5*k,x-.5*k,y+1.5*k,x-3*k,y+9*k,x+6*k,y-2.5*k,x+1*k,y-2.5*k,x+5*k,y-9*k],'#2fd0c4',s);
// ---- héroes. pose p: {st, t, atk 0..1, face, sq}. Todos comparten esqueleto; o = {L piernas, H torso, colores} ----
function person(p,X,o){
  const {L,H} = o, run = p.st==='run', mv = run?1:p.st==='walk'?.65:0, q = p.t*(run?.42:.3), bob = mv?Math.abs(Math.sin(q))*1.6:Math.sin(p.t*.07)*.5, T = -L-H, ay = T+6;
  const sw = mv?Math.sin(p.t*.36)*7:Math.sin(p.t*.07), hand = (x,y)=>el(x,y,3.9,3.9,o.skin,2);
  const sleeve = (x0,y0,x1,y1)=>{ if (o.short){ limb(x0,y0,x1,y1,o.skin,4.5); limb(x0,y0,x0+(x1-x0)*.45,y0+(y1-y0)*.45,o.sleeve,6.5); } else limb(x0,y0,x1,y1,o.sleeve,6); hand(x1,y1); };
  c.save(); c.translate(0,-bob); if (o.back) o.back(T-9); const up = p.st==='win'; sleeve(-8,ay,up?-20:-13-sw,up?ay-9:ay+12); c.restore();
  for (const k of [-1,1]){ let dx = 0, dy = 0; if (mv){ dx = k*Math.sin(q)*11*mv; dy = -Math.max(0,Math.cos(q)*k)*7*mv; } else if (p.st==='jump'){ dx = k*7; dy = k>0?-8:-2; } else if (p.st==='fall'){ dx = k*8; dy = -4; }
    const x = k*4; limb(x,-L-bob,x+dx,-4+dy,o.pants,6.5); path(`M${x+dx-5} ${-1.5+dy} C${x+dx-6} ${-9+dy} ${x+dx+3} ${-9+dy} ${x+dx+5} ${-6+dy} C${x+dx+10} ${-5+dy} ${x+dx+10} ${-2+dy} ${x+dx+9} ${-1+dy} L${x+dx-5} ${-1+dy}Z`,o.shoe,2.2); line(x+dx-4,-.8+dy,x+dx+8,-.8+dy,'#fff6e0',1.6); }
  c.save(); c.translate(0,-bob); const w = o.w||11, body = `M${-w+2} ${T+1} C${-w-2} ${T+5} ${-w+1} ${-L-4} ${-w+1.5} ${-L+2} C-4 ${-L+4} 4 ${-L+4} ${w-1.5} ${-L+2} C${w-1} ${-L-4} ${w+2} ${T+5} ${w-2} ${T+1}Z`;
  path(body,o.shirt); c.save(); c.clip(new Path2D(body)); o.torso(T,-L); c.restore(); path(body,'');
  o.head(T-9,X); 
  const u = up||p.st==='jump', k = p.atk>0, hx = k?20:u?21:12+sw, hy = k?ay-1-p.atk*3:u?ay-9:ay+12; sleeve(9,ay+1,hx,hy); if (k) o.prop(hx+8,hy-3,p); c.restore();
}
const face = (y,X,o)=>{ // óvalo, oreja, ojos con iris, cejas, nariz y colorete
  el(-13,y+2,4,5,o.skin,2.2); el(1,y,15.5,o.long||14.5,o.skin); if (o.under) o.under(); for (const x of [-7,14]) el(x+(x>0?-1:0),y+6,3.2,2.2,'#f0907a66',0);
  for (const x of [.5,11.5]){ if (X){ eye(x,y,3,1); continue; } el(x,y,3.9,4.7,'#fff',1.1); el(x+.9,y+.3,2.7,3.4,o.iris,0); el(x+1.1,y+.4,1.6,2.2,INK,0); el(x+.2,y-1.2,1.1,1.2,'#fff',0); path(`M${x-3.8} ${y-2.6} Q${x} ${y-6.6} ${x+3.8} ${y-2.6}`,'',1.7); }
  line(-3,y-7.6,2.8,y-8.6,o.brow,2.2); line(9.5,y-8.6,14,y-7.8,o.brow,2.2); el(6.7,y+4.4,2.5,1.9,o.nose,0); path(`M4.800 ${y+5.4} Q6.700 ${y+7} 8.600 ${y+5.4}`,'',1.2); };
const HERO_ART = {
  fatima(p,X){ const H = '#33222a', S = '#f2bf99'; person(p,X,{L:16,H:19,skin:S,pants:'#36466a',shoe:'#2f9c96',sleeve:'#5d3b35',shirt:'#5d3b35',
    torso(T,B){ c.fillStyle = '#3a2a2e'; for (let i=-12;i<14;i+=9) c.fillRect(i,T,4,30); for (let y=T+2;y<B+3;y+=8){ c.fillStyle = '#3a2a2e88'; c.fillRect(-14,y,28,4); line(-14,y+6,14,y+6,'#8fbcc0',1.2); } for (let i=-5;i<14;i+=9){ line(i+1,T,i+1,B+4,'#8fbcc0',1.2); line(i+3,T,i+3,B+4,'#b98d5a',.8); } poly([-3,T-2,8,T-2,1,T+6],S,1.8); },
    head(y,X){ el(-3,y-20,7,6.5,H); path(`M-6 ${y-22} Q-3 ${y-25} 1 ${y-22}`,'',0); c.lineWidth = 1.5; c.strokeStyle = '#6b4a52'; c.stroke(new Path2D(`M-6.500 ${y-21} Q-3 ${y-24} .5 ${y-21}`)); face(y,X,{skin:S,iris:'#80512a',brow:H,nose:'#dd9a76'});
      path(`M-14.500 ${y+2} C-17 ${y-12} -8 ${y-17} 1 ${y-16.5} C11 ${y-16} 17 ${y-9} 16.500 ${y-2} C13 ${y-11} 7 ${y-12.5} 1 ${y-12} C-6 ${y-11.5} -11 ${y-6} -14.500 ${y+2}Z`,H,2); line(-10,y-11,-4,y-14.5,'#6b4a52',1.4); path(`M-15 ${y-6} q-4 -1 -4 -5`,'',1.2);
      el(-13,y+9,2.8,3.1,null,3.4); c.lineWidth = 1.7; c.strokeStyle = '#eef3f7'; c.beginPath(); c.ellipse(-13,y+9,2.8,3.1,0,0,TAU); c.stroke(); for (const x of [1.5,11.5]){ line(x-4,y-3.6,x-6,y-5.6,INK,1.3); } el(13,y+3.8,.8,.8,'#8a4b35',0); path(`M3.500 ${y+9.5} Q8 ${y+13} 12.500 ${y+9.5}Z`,'#d2717b',1.6); },
    prop(x,y,p){ SHOT_ART.fatima.call(null,p.t,x,y); } }); },
  angel2(p,X){ const H = '#54372a', S = '#f5c6a5', G = '#5f8b77'; person(p,X,{L:16,H:19,w:12.5,skin:S,pants:'#3f4257',shoe:'#cb7c37',sleeve:G,shirt:G,
    torso(T,B){ line(-14,B-1,14,B-1,'#4a7060',1.6); line(-8,T+7,-7.5,T+13,'#4a7060',1.5); },
    head(y,X){ rr(-6,y+10,14,7,2.5,'#6f9d88',2.2); for (let i=-3;i<8;i+=3) line(i,y+13,i,y+16,'#4a7060',1.2);
      face(y,X,{skin:S,iris:'#6b9ab8',brow:H,nose:'#e0a080',long:15.5,under(){ c.save(); c.beginPath(); c.ellipse(1,y,14.4,14.4,0,0,TAU); c.clip(); path(`M-16 ${y-2} C-13 ${y+7} -4 ${y+7} 1 ${y+6} Q8 ${y+3.5} 14 ${y+6} L17 ${y+1} L17 ${y+18} L-16 ${y+18}Z`,H,0); for (const [a,b] of [[-9,9],[-5,12],[-1,11],[11,12],[4,14]]) line(a,y+b,a+.6,y+b+2,'#8a6046',1.2); c.restore(); }});
      path(`M-14.500 ${y+2} C-18 ${y-10} -10 ${y-17} -6 ${y-17} q2 -3.500 5 -1.500 q3 -2.500 5.500 0 q3 -1.500 4.500 1.500 C15 ${y-14} 17 ${y-8} 16 ${y-3} C15 ${y-8} 13 ${y-10} 11 ${y-10} C8 ${y-10} 8 ${y-12.5} 5 ${y-13} L-1 ${y-13} C-4 ${y-9.5} -8 ${y-10} -10 ${y-9} C-12 ${y-5} -13 ${y-1} -14.500 ${y+2}Z`,H,2);
      path(`M3 ${y+8.8} L14 ${y+8.8} Q8.500 ${y+14.5} 3 ${y+8.8}Z`,'#fff',1.7); },
    prop(x,y){ yarn(x,y,7,p.t*.1); } }); },
  ian2(p,X){ const H = '#66432c', S = '#f2c4a0', K = '#272b36', w = Math.sin(p.t*.15)*1; person(p,X,{L:11,H:16,skin:S,pants:K,shoe:'#f0b93a',sleeve:'#229c95',shirt:K,
    torso(T,B){ line(1,T,1,B+4,'#9aa3b4',1.8); line(-13,B-1.5,13,B-1.5,'#229c95',2); zap(-5,T+8.500,.6,0); poly([-5,T,1,T+1,-3,T+5],'#3a4152',1.3); poly([7,T,1,T+1,5,T+5],'#3a4152',1.3); },
    back(y){ path(`M-15 ${y-6} C-21 ${y+4} ${-24+w} ${y+10} ${-20+w} ${y+14} C-14 ${y+18} 8 ${y+16} 14 ${y+13} L14 ${y-6}Z`,'#4f3222'); },
    head(y,X){ face(y,X,{skin:S,iris:'#8f6d38',brow:'#4f3222',nose:'#dd9a76'});
      path(`M0 ${y-9.5} C-6 ${y-6} -8 ${y} -8.500 ${y+4} C-9 ${y+8} -9 ${y+11} -8 ${y+13} C-14 ${y+13} -18 ${y+9} -16 ${y+3} C-20 ${y-9} -11 ${y-19} 2 ${y-19} C14 ${y-19} 21 ${y-9} 18 ${y+2} C19 ${y+7} 18 ${y+10} 15 ${y+12} C16 ${y+6} 17 ${y+2} 15 ${y-2} C12 ${y-6} 6 ${y-7} 0 ${y-9.5}Z`,H); line(-12,y-6,-9,y-12,'#95694a',1.6); line(6,y-14.500,12.500,y-9,'#95694a',1.6); line(-13,y+5,-12,y+9,'#95694a',1.5);
      el(5.500,y+3,.7,.7,'#8a4b35',0); el(12.500,y+4.500,.7,.7,'#8a4b35',0); path(`M3 ${y+9} Q8 ${y+12.5} 13 ${y+8.5}`,'',1.9); },
    prop(x,y){ zap(x,y,1,2); } }); },
  noel2(p,X){ const H = '#9a6a3c', S = '#f8d0ae'; person(p,X,{L:9,H:16,skin:S,pants:'#30416c',shoe:'#8f5fc9',sleeve:'#f8f6f0',shirt:'#f8f6f0',short:1,
    torso(T){ el(1,T,6,3,'#30416c',0); star(0,T+8.500,4.800,'#f0b93a',1.5); },
    head(y,X){ face(y,X,{skin:S,iris:'#66431f',brow:'#8a5c32',nose:'#e6a586'});
      const C = [[-15,-3],[-15,-9],[-10,-14],[-4,-17],[3,-18],[10,-15.500],[15,-10],[17,-4],[-9,-9],[-2,-12],[5,-12],[11,-10]]; for (const [a,b] of C) el(a,y+b,5,4.800,H,4.500); for (const [a,b] of C) el(a,y+b,5,4.800,H,0); c.lineWidth = 1.4; C.forEach(([a,b],i)=>{ c.strokeStyle = i%2?'#c9985c':'#6f4826'; c.beginPath(); c.arc(a,y+b,2.500,i,i+4.300); c.stroke(); });
      el(14,y+9,.7,.7,'#8a4b35',0); path(`M4.500 ${y+10} Q6.500 ${y+8} 8.200 ${y+9} Q10 ${y+8} 11.500 ${y+10} Q8 ${y+12.500} 4.500 ${y+10}Z`,'#e08482',1.5); },
    prop(x,y,p){ star(x,y,8,'#ffd23f',2,.5,5,p.t*.1); } }); },
};
function drawHero(x,id,X,Y,p,sc=1){ use(x); c.save(); c.translate(X,Y); c.scale((p.face||1)*sc,sc); if (p.sq) c.scale(1+p.sq*.16,1-p.sq*.2);
  if (p.st==='dead'){ c.translate(0,-28); c.rotate(p.t*.09); c.translate(0,28); } else if (p.st==='hurt') c.rotate(-.22); HERO_ART[id](p,p.st==='hurt'||p.st==='dead'); c.restore(); }

// ---- enemigos ----
const FOE_ART = {
  ink(e,t){ const s = Math.sin(t*.16)*2.5; path(`M${-17-s} 0 C-19 -10 -12 ${-22+s} -4 ${-25+s} C-2 -31 6 -32 5 ${-25+s} C14 ${-22+s} 19 -10 ${17+s} 0 C10 -4 6 1 0 -2 C-6 1 -10 -4 ${-17-s} 0Z`,'#3d57c9'); el(3,-14+s,4.5,5.5,'#fff',0); el(12,-14+s,3.8,5,'#fff',0); eye(5,-13+s,2); eye(13,-13+s,2); },
  moth(e,t){ const f = Math.sin(t*.5)*9; el(0,-14,19,19,'rgba(255,230,120,.25)',0); path(`M0 -16 C-8 ${-30-f} -24 ${-28-f} -20 -12 C-14 -8 -6 -8 0 -12Z`,'#ff9ec4',2.2); path(`M4 -16 C12 ${-30-f} 26 ${-28-f} 23 -12 C16 -8 10 -8 4 -12Z`,'#ffc3da',2.2); el(2,-12,8,11,'#ffe27a'); eye(1,-16,2); eye(7,-16,2); },
  hedge(e,t){ for (let i=0;i<6;i++){ const a = -2.95+i*.42; poly([Math.cos(a-.2)*13-3,-12+Math.sin(a-.2)*12,Math.cos(a)*25-3,-12+Math.sin(a)*22,Math.cos(a+.2)*13-3,-12+Math.sin(a+.2)*12],'#5b8f3a',2); } const s = Math.sin(t*.2)*2; el(-9+s,-1,5,3,'#54371f',2); el(6-s,-1,5,3,'#54371f',2); el(-2,-12,17,12,'#7a5230'); el(11,-9,8,7,'#e9c39b'); el(18,-9,2.5,2.2,INK,0); eye(11,-12,2); line(6,-18,13,-16,INK,2.4); },
  frog(e,t){ const j = e.vy<0?1:0; el(-10,-4,8,j?8:5,'#3da873',2.2); el(9,-4,8,j?8:5,'#3da873',2.2); el(0,-13,17,12-j,'#56cf91'); el(-3,-25,6,6,'#56cf91'); el(9,-25,6,6,'#56cf91'); eye(-1,-25,2.5); eye(11,-25,2.5); path('M-4 -13 Q5 -7 13 -13','',2); },
  spider(e,t){ if (e.thread) line(0,-24,0,-e.thread,'rgba(255,255,255,.8)',1.8); for (const s of [-1,1]) for (let i=0;i<3;i++){ const w = Math.sin(t*.25+i*2)*2; line(s*8,-14,s*(18+i),-22+i*7+w,INK,2.8); line(s*(18+i),-22+i*7+w,s*(20+i),-8+i*4+w,INK,2.8); } el(0,-15,14,12.5,'#c2496b'); el(-4,-13,3.6,4.4,'#fff',0); el(5,-13,3.6,4.4,'#fff',0); eye(-3,-12,1.8); eye(6,-12,1.8); },
  skel(e,t){ const s = Math.sin(t*.14)*4, B = '#f4efdf'; limb(-4,-14,-5+s,-2,B,3.5); limb(4,-14,5-s,-2,B,3.5); rr(-8,-26,16,13,4,B,2.3); line(-5,-22,5,-22,INK,1.6); line(-5,-18,5,-18,INK,1.6); limb(6,-24,e.wind>0?-2:13,e.wind>0?-38:-17,B,3.5); el(1,-35,12,11,'#fffaf0'); el(-1,-35,3.2,4,INK,0); el(8,-35,3,4,INK,0); path('M-10 -41 C-8 -50 8 -51 12 -42 L17 -40 L-10 -40Z','#8a4b6e',2.2); },
  shade(e,t){ const w = Math.sin(t*.1)*3; path(`M-15 -20 C-16 -40 16 -40 15 -20 L17 ${-3+w} L9 -8 L4 ${-w} L-3 -8 L-9 ${w} L-17 -6Z`,'#5a3b8c'); el(-1,-22,4.5,5,'#ffe27a',0); el(9,-22,4,5,'#ffe27a',0); el(0,-21,1.8,2.6,INK,0); el(10,-21,1.8,2.6,INK,0); },
  bot(e,t){ const s = Math.sin(t*.2)*1.5, R = e.wind>0?'#ff5e57':'#7dffd0'; rr(-13+s,-6,11,6,3,'#4a5b6b',2.2); rr(2-s,-6,11,6,3,'#4a5b6b',2.2); rr(-15,-25,30,20,5,'#e2725b'); rr(-12,-39,25,15,6,'#cfdbe2'); rr(-3,-36,16,8,4,'#26364f',0); el(5+s,-32,2.8,2.8,R,0); line(0,-39,0,-46,INK,2.4); el(0,-47,3.2,3.2,R,2); },
  drone(e,t){ line(0,-16,0,-24,INK,3); el(0,-25,Math.abs(Math.sin(t*1.3)*15)+3,2.6,'#dff3f7',1.8); el(0,-10,19,10,'#5cb8c9'); el(4,-11,7,6,'#26364f',2); el(5,-11,3,3,'#ff5e57',0); },
  toast(e,t){ const s = Math.sin(t*.28)*3; limb(-6,-6,-7+s,-1,'#8c98a3',3); limb(6,-6,7-s,-1,'#8c98a3',3); toast(0,-25,7); rr(-16,-25,32,20,6,'#8d4a9c'); el(0,-15,3.5,4,'#ffe9a8',0); el(10,-15,3.5,4,'#ffe9a8',0); eye(1,-14,1.6); eye(11,-14,1.6); line(-4,-21,3,-18.5,INK,2.4); line(14,-21,8,-18.5,INK,2.4); },
  jam(e,t){ const s = Math.sin(t*(e.rush>0?.6:.2))*2; el(-7+s,-1,6,3.5,'#8c2540',2); el(7-s,-1,6,3.5,'#8c2540',2); rr(-15,-29,30,27,8,'#f4567a'); rr(-15,-18,30,11,1,'#fff3dc',2); rr(-16,-37,32,9,3,'#fff',2.4); eye(1,-13,2.2); eye(10,-13,2.2); if (e.rush>0) path('M-1 -19 L4 -17 M13 -19 L8 -17','',2); },
  brute(e,t){ const s = Math.sin(t*.12)*4, m = [['#8a93b0','#646d8c'],['#7b9a55','#577038'],['#8d5a86','#643b60'],['#8fa4ae','#657a85'],['#e0a050','#ac7029'],['#8d7ae0','#6452b0']][e.wi||0]; rr(-24+s,-14,18,14,6,m[1]); rr(6-s,-14,18,14,6,m[1]); path('M-32 -20 C-36 -52 -22 -68 0 -68 C24 -68 36 -50 32 -20 C28 -6 -28 -6 -32 -20Z',m[0],3); limb(-29,-40,-37,-16-s,m[0],11); limb(28,-40,37,-16+s,m[0],11); poly([-18,-64,-25,-80,-8,-68],'#fff1dc'); poly([18,-64,25,-80,8,-68],'#fff1dc'); for (const o of [2,18]){ el(o,-46,6,6,'#ffe27a',2); eye(o+2,-45,2.4); } line(-6,-55,8,-51,INK,3.5); line(25,-55,14,-51,INK,3.5); rr(-2,-34,24,9,4,INK,0); },
};
function drawFoe(x,e,X,Y,t){ use(x); c.save(); c.translate(X,Y); c.scale(e.dir<0?-1:1,1); if (e.sq) c.scale(1.25,.3); FOE_ART[e.type](e,t); c.restore(); }

// ---- jefes ----
const mad = (x,y,s)=>{ el(x,y,9*s,10*s,'#fff'); el(x+3*s,y+1,4*s,5*s,INK,0); };
const BOSS_ART = {
  octo(b,t){ for (let i=0;i<6;i++){ const X = -60+i*24, w = Math.sin(t*.1+i)*8; limb(X*.6,-34,X+w,-6,i%2?'#2f46a8':'#3d57c9',12); } path('M-58 -40 C-66 -110 -36 -142 0 -142 C36 -142 66 -110 58 -40 C40 -24 -40 -24 -58 -40Z','#4a68e0',4); el(-28,-112,12,8,'#8ea4ff',0,-.6); mad(8,-84,1.8); mad(42,-84,1.6); line(-8,-108,20,-100,INK,5); line(58,-108,36,-100,INK,5); path('M6 -54 Q26 -70 46 -54 Q26 -46 6 -54Z',INK,0); },
  root(b,t){ const s = Math.sin(t*.09)*5; for (const k of [-1,1]){ limb(k*30,-24,k*48+s*k,-8,'#6e4527',16); limb(k*48,-84,k*86,-50+s*k,'#6e4527',16); } path('M-54 -14 C-60 -60 -52 -110 -44 -128 L44 -128 C54 -110 60 -60 54 -14 C30 -4 -30 -4 -54 -14Z','#9b6b43',4); path('M-60 -122 C-84 -140 -60 -172 -36 -160 C-28 -186 18 -186 28 -162 C54 -174 82 -146 60 -122 C40 -106 -40 -106 -60 -122Z','#5fae3c',4); for (const [X,q] of [[6,14],[40,12]]){ el(X,-84,q,13,'#2c1c12',3); el(X+3,-83,5,7,'#ffe27a',0); } path('M-2 -48 L8 -58 L18 -48 L28 -58 L38 -48 L46 -56 L44 -38 C30 -30 8 -30 -2 -40Z','#2c1c12'); },
  morgat(b,t){ const f = Math.sin(t*.08)*5, A = b.alt, sk = A?'#ffe0b0':'#3a2c62'; c.translate(0,-10+f); path(`M-34 -92 L34 -92 L56 ${-8+f} L32 -18 L14 ${2-f} L-8 -16 L-28 ${2+f} L-60 ${-10-f}Z`,A?'#b8402e':'#4b2a7c',4); path('M-34 -92 L34 -92 L38 -74 C14 -64 -14 -64 -38 -74Z',A?'#ffb52e':'#35b86a',3);
    if (A) path(`M-34 -118 C-50 ${-150+f} -26 -156 -24 ${-176-f} C-10 -166 -6 -160 0 ${-184+f} C12 -168 22 -170 28 ${-178-f} C30 -156 50 -148 34 -118Z`,'#ff8f2e',4); else path('M-38 -116 L-46 -166 L-12 -146 L14 -146 L44 -166 L40 -116Z',sk,4);
    el(0,-116,40,32,sk,4); if (!A) star(2,-154,17,'#c8f56a',3,.4,3); for (const o of [8,30]){ el(o,-118,10,12,A?'#b8402e':'#c8f56a',0); el(o+3,-118,3,10,INK,0); } path('M10 -96 Q20 -90 32 -98','',3.5);
    const a = b.cast>0; limb(26,-78,a?70:46,a?-92:-54,sk,13); if (a) star(82,-94,16,A?'#ffcf3f':'#7dffb0',2,.4,6,t*.1); },
  mech(b,t){ const s = Math.sin(t*.1)*3; for (const k of [-1,1]){ limb(k*30,-40,k*38,-16,'#8fa4ae',16); rr(k*38-22,-18,44,18,6,'#4a5b6b',4); limb(k*58,-100,k*86,-62+s*k,'#8fa4ae',16); el(k*88,-54+s*k,17,17,'#e2725b',4); } rr(-58,-124,116,86,16,'#5cb8c9',4); el(-20,-80,17,17,'#ffcf3f',3); star(-20,-80,11,'#c98a2e',2,.7,8,t*.03); for (let i=0;i<3;i++) rr(12+i*13,-94,8,26,3,i<=b.phase?'#ff5e57':'#26364f',2); rr(-38,-168,78,44,14,'#cfdbe2',4); rr(-18,-158,54,24,10,'#26364f',3); el(10+Math.sin(t*.05)*14,-146,8,8,b.cast>0?'#ff5e57':'#7dffd0',0); for (const k of [-1,1]){ line(k*20,-168,k*28,-188,INK,4); el(k*28,-190,6,6,'#ff5e57',3); } },
  toaster(b,t){ const s = Math.sin(t*.12)*4, p = b.cast>0?22:Math.max(0,s); for (const k of [-1,1]){ limb(k*36,-24,k*42+s,-8,'#8c98a3',12); el(k*42+s+4,-6,18,8,'#4a201c',4); } toast(-26,-134-p,22); toast(28,-132-p*.7,22); path('M-72 -20 L-72 -98 C-72 -128 -50 -130 0 -130 C50 -130 72 -128 72 -98 L72 -20 C46 -10 -46 -10 -72 -20Z','#8d4a9c',4); rr(-56,-130,112,11,5,'#4a201c',3); rr(-84,-96+p,14,22,5,'#ffcf3f',3); mad(8,-88,1.8); mad(46,-88,1.6); line(-10,-112,22,-102,INK,6); line(64,-112,38,-102,INK,6); path('M-4 -56 L58 -56 L50 -42 L6 -42Z','#ffb52e',3); },
  paradox(b,t){ for (let i=0;i<8;i++){ const a = t*.02+i*TAU/8, R = 82+Math.sin(t*.07+i)*8, X = Math.cos(a)*R, Y = -86+Math.sin(a)*R*.92; i%2?star(X,Y,13,'#ffe14d'):star(X,Y,13,'#cfdbe2',2.5,.72,8,t*.05); } el(0,-86,66,66,['#7d63d8','#e07bb0','#3fc7a6'][b.phase],4); el(6,-90,38,32,'#fffbe8',4); const g = Math.sin(t*.04)*8; el(12+g,-90,19,22,'#ff5e8a',3); el(14+g,-90,8,14,INK,0); el(18+g,-98,4,5,'#fff',0); path(`M-34 -108 Q6 ${-136+b.phase*6} 46 -108`,'',6); path('M-22 -46 Q6 -32 34 -48','',4); },
};
function drawBoss(x,b,X,Y,t){ use(x); c.save(); c.translate(X,Y); c.scale(b.dir<0?-1:1,1); if (b.sq) c.scale(1+b.sq*.12,1-b.sq*.18); BOSS_ART[b.id](b,t); c.restore(); }

// ---- objetos y proyectiles ----
const ITEM_ART = {
  coin(t){ const w = Math.abs(Math.cos(t*.07)); el(0,0,3+9*w,12,'#ffcf3f',2.4); if (w>.4) star(0,0,6*w,'#e39a1f',0,.4,4); }, star(t){ c.rotate(Math.sin(t*.05)*.18); el(0,0,22,22,'rgba(255,240,150,.35)',0); star(0,0,18,'#ffe14d',3,.55); star(-1,-2,9,'#fff7c2',0,.55); },
  heart(){ path('M0 12 C-18 0 -14 -14 -5 -12 C-2 -11 0 -8 0 -6 C0 -8 2 -11 5 -12 C14 -14 18 0 0 12Z','#ff5273'); el(-6,-5,3,2.2,'#ffc2cf',0,-.6); }, life(){ path('M-9 0 C-22 -12 -26 4 -10 6Z M9 0 C22 -12 26 4 10 6Z','#fff',2.2); ITEM_ART.heart(); },
  potion(t){ rr(-4,-14,8,8,2,'#cfe9f5',2.2); el(0,3,11,10.5,'#cfe9f5'); path('M-10 3 Q0 -1 10 3 C10 15 -10 15 -10 3Z','#8b5cf0',0); rr(-5,-17,10,4,1.5,'#b5793f',2); }, banana(){ path('M-9 -12 C-12 6 0 14 14 9 C16 8 15 5 13 5 C2 6 -3 -2 -4 -12Z','#ffd93b'); path('M-10 -15 L-3 -15 L-4 -11 L-9 -11Z','#7a5a22',2); },
  bolt(){ el(0,0,14,14,'#3fc7a6'); poly([3,-10,-7,2,-1,2,-3,10,7,-2,1,-2],'#fff',2); }, rune(t){ star(0,0,15,'#ff8f3a',2.6,.68,6,t*.02); star(0,0,8,'#fff1b8',0,.4,4,-t*.02); }, magic(t){ star(0,0,16,`hsl(${t*5%360} 95% 65%)`,2.6,.52); star(0,0,8,'#fff',0,.52); },
};
function drawItem(x,k,X,Y,t,s=1){ use(x); c.save(); c.translate(X,Y); c.scale(s,s); ITEM_ART[k](t); c.restore(); }
const SHOT_ART = {
  fatima(t,x=0,y=0){ for (let i=2;i>0;i--) el(x-i*9,y,4,7-i*1.5,null,0), c.lineWidth = 2.5, c.strokeStyle = `rgba(143,230,224,${.8-i*.25})`, c.stroke(); const w = 4.5+Math.abs(Math.sin(t*.2))*3.5; c.beginPath(); c.ellipse(x,y,w,8.5,0,0,TAU); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(); c.lineWidth = 3.4; c.strokeStyle = '#a8fff6'; c.stroke(); },
  angel2(t){ yarn(0,0,11,t*.22); }, ian2(t){ line(-20,0,-8,0,'#8ff5ec99',4); zap(0,0,1.05,2); }, noel2(t){ star(0,0,11,'#ffd23f',2.2,.5,5,t*.2); },
  roll(t){ c.beginPath(); c.moveTo(-16,24); for (let i=1;i<9;i++) c.lineTo(-16-i*9,24+Math.sin(t*.4+i)*4); c.lineWidth = 3; c.strokeStyle = '#3f6b58'; c.stroke(); yarn(0,0,30,t*.2); },
  bone(t){ c.rotate(t*.3); line(-8,0,8,0,INK,9); line(-8,0,8,0,'#fff8e6',5); }, spark(t){ el(0,0,8,8,'#ff5e57',2); star(0,0,6,'#ffe9a8',0,.4,4,t*.4); }, bomb(t){ el(0,0,10,10,'#3a4658'); line(3,-9,6,-14,INK,3); star(7,-15,4+t%4,'#ffcf3f',0); },
  octo(){ el(0,0,11,11,'#3d57c9'); el(-3,-4,3.5,2.5,'#8ea4ff',0); }, root(t){ c.rotate(t*.1); el(0,2,9,11,'#c98a4e'); path('M-11 -3 C-10 -14 10 -14 11 -3Z','#6e4527'); }, orb(t){ el(0,0,12,12,'#7dffb0',0); el(0,0,10,10,'#4b1a78'); star(0,0,6,'#c8f56a',0,.4,4,t*.2); }, ember(){ el(0,0,12,12,'#ff8f2e'); el(0,2,6,7,'#ffe27a',0); },
  mech(t){ c.rotate(t*.2); star(0,0,13,'#cfdbe2',2.5,.78,6); el(0,0,5,5,'#4a5b6b',2); }, toaster(t){ c.rotate(t*.13); toast(0,0,13); }, paradox(t){ star(0,0,14,'#ff9ed2',2.5,.5,5,t*.1); }, wave(){ path('M-16 14 C-12 -14 4 -24 16 -12 C8 -12 6 0 14 14Z','#ffe9a8'); },
};
function drawShot(x,s,t){ use(x); c.save(); c.translate(s.x,s.y); if (['angel2','ian2','noel2','roll','wave'].includes(s.k)) c.scale(s.vx<0?-1:1,1); else c.rotate(Math.atan2(s.vy,s.vx)); SHOT_ART[s.k](t); c.restore(); }

// ---- casillas ----
function makeTiles(pal,wi,k){
  const T = {}, mk = (n,fn,w=1)=>{ const cv = document.createElement('canvas'); cv.width = Math.round(40*k*w); cv.height = Math.round(40*k); const x = cv.getContext('2d'); x.scale(k,k); use(x); fn(); T[n] = cv; }, box = (x,y,w,h,f)=>{ c.fillStyle = f; c.fillRect(x,y,w,h); };
  const dirt = ()=>{ box(0,0,40,40,pal.body); if (wi===3){ box(0,38,40,2,pal.body2); box(38,0,2,40,pal.body2); } else if (wi===4) for (const [a,b,r] of [[9,10,4],[27,7,3],[31,27,5],[13,30,3]]) el(a,b,r,r*.8,pal.body2,0); else for (const [a,b,w,h] of [[4,8,12,6],[24,14,10,5],[8,26,9,5],[25,31,12,5]]) rr(a,b,w,h,3,pal.body2,0); };
  mk('G',dirt);
  mk('Gt',()=>{ dirt(); if (wi===3){ box(0,0,40,13,pal.top); for (let i=-1;i<4;i++) poly([i*14+2,13,i*14+9,13,i*14+15,3,i*14+8,3],INK,0); } else for (const [col,y] of [[pal.top2,15],[pal.top,10]]){ c.fillStyle = col; c.beginPath(); c.moveTo(0,0); c.lineTo(40,0); c.lineTo(40,y); for (let i=4;i>0;i--) c.quadraticCurveTo(i*10-5,y+9,i*10-10,y); c.fill(); } box(0,2,40,3,'#ffffff55'); box(0,0,40,2,INK); });
  mk('S',()=>{ rr(1,1,38,38,5,pal.stone,2); box(3,30,34,7,pal.stone2); box(5,4,28,3,'#ffffff55'); el(11,17,2,2,pal.stone2,0); });
  mk('B',()=>{ rr(1,1,38,38,3,pal.brick2,2); for (const [a,b,w] of [[3,3,21],[26,3,11],[3,15,10],[15,15,22],[3,27,21],[26,27,11]]){ box(a,b,w,10,pal.brick); box(a,b,w,2.5,'#ffffff44'); } });
  for (let f=0;f<3;f++) mk('Q'+f,()=>{ rr(1.5,1.5,37,37,9,['#2fb7b0','#49cdc4','#74e2d8'][f],3); for (const [a,b] of [[8,8],[32,8],[8,32],[32,32]]) el(a,b,1.8,1.8,'#14615f',0); line(9,29,19,20,'#fff',4); star(23,17,10,'#ffe14d',2); }); // caja del cometa
  mk('U',()=>{ rr(1.5,1.5,37,37,9,'#a7a0ae',3); line(12,28,28,12,'#7e7688',3); });
  mk('=',()=>{ box(0,0,40,14,INK); box(0,2.5,40,9,wi===3?'#cfdbe2':wi===4?'#f5cf8a':'#d9a066'); box(0,8,40,3.5,'#0003'); box(18,2,2.5,9,'#0003'); });
  mk('^',()=>{ for (let i=0;i<3;i++) poly([i*13.3+1,40,i*13.3+7,10,i*13.3+13,40],'#dfe6f2',2); });
  mk('W',()=>{ for (let i=0;i<4;i++){ const a = i*Math.PI/4; line(20-Math.cos(a)*26,20-Math.sin(a)*26,20+Math.cos(a)*26,20+Math.sin(a)*26,'#ffffffcc',1.6); } for (const r of [7,14,20]){ c.beginPath(); for (let i=0;i<9;i++) c.lineTo(20+Math.cos(i*Math.PI/4)*r,20+Math.sin(i*Math.PI/4)*r); c.stroke(); } });
  mk('>',()=>{ dirt(); rr(-3,1,46,18,0,'#4a5b6b',2); for (const o of [6,26]) poly([o,5,o+7,10,o,15],'#ffcf3f',0); });
  mk('<',()=>{ dirt(); rr(-3,1,46,18,0,'#4a5b6b',2); for (const o of [14,34]) poly([o,5,o-7,10,o,15],'#ff8f5a',0); });
  mk('J',()=>{ rr(3,28,34,11,4,'#4a5b6b'); path('M10 28 L30 22 L10 16 L30 11','',4); rr(2,3,36,9,4,'#ff5e8a'); });
  mk('Cm',()=>{ box(6,0,68,40,'#7d3b32'); for (const [a,b,w] of [[8,2,24],[35,2,22],[60,2,12],[8,15,12],[23,15,24],[50,15,22],[8,28,24],[35,28,22],[60,28,12]]) box(a,b,w,10,a%3?'#b5574a':'#c4695a'); box(58,0,16,40,'#0002'); box(4,0,3,40,INK); box(73,0,3,40,INK); },2);
  mk('Ct',()=>{ c.drawImage(T.Cm,0,0,80,40); rr(1.5,4,77,20,5,'#e09a55',3); box(6,7,66,4,'#fff5'); },2);
  return T;
}

// ---- fondos con paralaje ----
const LW = 1600, LH = 560;
const BD = {
  hills(col,h,r,x,ex,o){ const H = h*(.6+r()*.5); c.fillStyle = col; c.beginPath(); c.ellipse(x,LH,300,H,0,Math.PI,TAU); c.fill(); },
  peaks(col,h,r,x,ex){ const H = h*(.6+r()*.5), y = LH-H; poly([x-270,LH,x-60,y+H*.35,x,y,x+70,y+H*.35,x+270,LH],col,0); if (ex) poly([x-34,y+H*.2,x,y,x+40,y+H*.2,x+20,y+H*.3,x,y+H*.2,x-18,y+H*.3],ex,0); },
  domes(col,h,r,x,ex){ const H = h*(.6+r()*.5), w = 90+r()*50, y = LH-H; c.fillStyle = col; c.fillRect(x-w/2,y,w,H); c.fillRect(x-w,LH-H*.5,w*2,H*.5); c.beginPath(); c.arc(x,y,w*.62,Math.PI,TAU); c.fill(); c.save(); c.translate(x,y-w*.3); c.rotate(-.7); c.fillRect(0,-9,w*.85,18); c.fillRect(w*.7,-13,16,26); c.restore(); for (let j=0;j<3;j++) rr(x-9,y+40+j*52,18,26,[9,9,0,0],ex,0); },
  trees(col,h,r,x,ex){ const H = h*(.7+r()*.4); c.fillStyle = ex; c.fillRect(x-9,LH-H*.7,18,H*.7); for (const [a,b,s] of [[0,-H,46],[-34,-H*.8,38],[34,-H*.8,38],[0,-H*.72,44]]) el(x+a,LH+b+20,s,s,col,0); },
  trunks(col,h,r,x,ex){ const w = 60+r()*45; path(`M${x-w*1.2} ${LH} Q${x-w*.45} ${LH-90} ${x-w*.45} ${LH-280} L${x-w*.6} 0 L${x+w*.6} 0 L${x+w*.45} ${LH-280} Q${x+w*.45} ${LH-90} ${x+w*1.2} ${LH}Z`,col,0); for (let j=0;j<5;j++) el(x-130+j*65,8+(j%2)*22,56,56,ex,0); },
  arches(col,h,r,x,ex){ c.fillStyle = col; c.beginPath(); c.rect(x-160,0,321,LH); c.moveTo(x+92,220); c.arc(x,220,92,0,Math.PI,true); c.lineTo(x-92,430); c.lineTo(x+92,430); c.fill('evenodd'); c.fillRect(x-4,125,8,305); c.fillRect(x-92,270,184,8); c.fillStyle = '#0000001c'; c.fillRect(x-108,430,216,16); },
  keep(col,h,r,x,ex){ const H = h*(.6+r()*.5), y = LH-H; c.fillStyle = col; c.fillRect(x-65,y,130,H); for (let j=0;j<4;j++) c.fillRect(x-73+j*39,y-22,27,26); c.fillRect(x-160,LH-H*.45,320,H*.45); for (let j=0;j<4;j++) rr(x-34+(j%2)*52,y+32+(j>>1)*60,14,26,2,ex,0); },
  lab(col,h,r,x,ex){ const H = h*(.6+r()*.5), y = LH-H; rr(x-90,y,180,H+20,24,col,0); c.fillRect(x+40,y-70,26,80); c.fillRect(x+30,y-78,46,14); c.fillRect(x-160,LH-80,320,18); for (let j=0;j<3;j++) el(x-50+j*50,y+50,16,16,ex,0); },
  gears(col,h,r,x){ star(x,LH-h*(.3+r()*.8),70+r()*60,col,0,.82,12,r()); }, roofs(col,h,r,x){ const H = h*(.6+r()*.5); c.fillStyle = col; c.fillRect(x-115,LH-H*.6,230,H); poly([x-130,LH-H*.6,x,LH-H*1.2,x+130,LH-H*.6],col,0); el(x,LH-H*.75,11,11,'#fff8',0); },
  ovens(col,h,r,x,ex){ const H = h*(.7+r()*.4); path(`M${x-110} ${LH} L${x-110} ${LH-H*.5} Q${x-100} ${LH-H} ${x} ${LH-H} Q${x+100} ${LH-H} ${x+110} ${LH-H*.5} L${x+110} ${LH}Z`,col,0); c.fillRect(x+30,LH-H-60,34,90); c.fillStyle = ex; c.beginPath(); c.arc(x,LH-H*.4,38,Math.PI,TAU); c.fill(); },
  isles(col,h,r,x,ex){ const y = 120+r()*180, w = 70+r()*50; path(`M${x-w} ${y} Q${x-w*.4} ${y+w*1.1} ${x} ${y+w*1.2} Q${x+w*.5} ${y+w*.9} ${x+w} ${y}Z`,col,0); el(x,y,w,13,ex,0); star(x,y-26,28,col,0,.8,9); },
  rock(col,h,r,x){ for (const o of [-80,0,80]){ poly([x+o-46,0,x+o,60+r()*150,x+o+46,0],col,0); poly([x+o-60,LH,x+o+10,LH-90-r()*100,x+o+70,LH],col,0); } },
  clouds(col,h,r,x){ const y = 60+r()*190, s = .7+r()*.6; c.fillStyle = col; c.beginPath(); for (const [a,b,q] of [[-44,8,22],[-18,-8,30],[16,-4,27],[44,9,20]]){ c.moveTo(x+a*s+q*s,y+b*s); c.arc(x+a*s,y+b*s,q*s,0,TAU); } c.fill(); rr(x-62*s,y+4*s,124*s,25*s,13*s,col,0); },
  stars(col,h,r,x){ for (let i=0;i<12;i++) star(x-150+r()*300,r()*340,2+r()*5,col,0,.35,4); },
};
const SCENES = {}; // "forma paralaje tono altura extra"
for (const [k,v] of Object.entries({
  campus:'clouds .08 w,hills .18 far 230,domes .3 mid 300 w,hills .5 near 110',halls:'clouds .06 w,arches .35 mid',garden:'clouds .09 w,domes .22 far 240 w,trees .4 mid 190 near,hills .55 near 80',roofs:'clouds .08 w,domes .2 far 330 w,roofs .4 mid 190,roofs .6 near 110',
  forest:'clouds .08 w,hills .18 far 210,trees .32 mid 230 near,trees .52 near 150 body2',trees:'hills .12 far 260,trunks .28 mid 0 near,trees .5 near 130 body2',cave:'rock .2 far,rock .4 mid,rock .6 near',webs:'trunks .2 far 0 mid,trees .35 mid 300 near,hills .55 near 90',
  keep:'clouds .08 peach,peaks .18 far 300,keep .35 mid 260 accent,hills .55 near 90',lava:'clouds .07 peach,peaks .2 far 380 accent,peaks .4 mid 230 accent,hills .6 near 80',dungeon:'keep .2 far 400 accent,arches .4 near',night:'stars .04 accent,clouds .08 peach,keep .22 far 420 accent,keep .45 mid 260 accent',
  lab:'clouds .08 w,lab .2 far 280 w,lab .4 mid 180 accent,hills .6 near 60',factory:'gears .12 far 330,lab .3 mid 320 w,lab .5 near 150 accent',laser:'arches .25 mid,gears .45 near 160',gears:'clouds .06 w,gears .15 far 430,gears .32 mid 300,gears .5 near 130',
  beach:'clouds .08 w,isles .14 far 0 top,hills .3 mid 150,hills .5 near 70',peaks:'clouds .08 w,peaks .16 far 420 w,peaks .32 mid 280 w,hills .55 near 90',bakery:'clouds .08 w,ovens .22 far 360 w,ovens .42 mid 230 accent,hills .6 near 60',jamland:'clouds .08 w,peaks .18 far 330 accent,hills .34 rose 170,hills .55 near 90',
  rift:'stars .04 w,isles .14 far 0 top,isles .3 mid 0 accent,hills .55 near 80',clock:'stars .04 w,domes .18 far 380 accent,gears .32 mid 300,lab .5 near 140 accent',gearwood:'stars .04 w,trunks .2 far 0 mid,gears .36 mid 260,trees .52 near 170 body2',knot:'stars .04 accent,isles .12 far 0 top,keep .24 mid 320 accent,ovens .42 near 190 accent' })) SCENES[k] = v.split(',').map(s=>s.split(' '));
const BOSS_SCENES = ['halls','trees','night','factory','bakery','knot'];
function makeBackdrop(pal,scene,wi,q=1){
  const list = SCENES[scene]||SCENES[BOSS_SCENES[wi]], dim = scene==='cave'||scene==='dungeon', tone = {...pal,w:'#ffffffd9',peach:'#ffd0a0aa',rose:'#ec7d98'};
  const layers = list.map(([s,p,col,h,ex],i)=>{ const cv = document.createElement('canvas'); cv.width = LW*q; cv.height = LH*q; const x = cv.getContext('2d'); x.scale(q,q); use(x); const r = rng(wi*31+i*7+scene.length); for (let j=0;j<5;j++){ const seed = r()*1e6, X = (j+.5)*320; for (const o of [-LW,0,LW]) BD[s](tone[col],+h||0,rng(seed),X+o,tone[ex]||'#fff'); } return {cv,p:+p}; });
  return {layers,sky:dim?[pal.near,pal.far]:pal.sky};
}
const freeCanvas = cv=>{ cv.width = cv.height = 0; }; // iOS limita la memoria total de lienzos
const freeBackdrop = b=>b&&b.layers.forEach(l=>freeCanvas(l.cv)), freeTiles = T=>T&&Object.values(T).forEach(freeCanvas);
function drawBackdrop(x,b,cam,vw,top,vh,yb){ if (b.gk!==yb||b.gx!==x){ b.gk = yb; b.gx = x; b.g = x.createLinearGradient(0,top,0,yb); b.g.addColorStop(0,b.sky[0]); b.g.addColorStop(1,b.sky[1]); } x.fillStyle = b.g; x.fillRect(0,top,vw,vh); for (const l of b.layers) for (let o = -((cam*l.p)%LW); o<vw; o += LW) x.drawImage(l.cv,o,yb-LH,LW,LH); }
function drawDecor(x,wi,k,X,Y,pal){ use(x); c.save(); c.translate(X,Y); const g = pal.top2;
  if (k===0) for (const o of [-9,0,9]) line(o,0,o*1.5,-13-(o?0:5),g,4);
  else if (k===1){ if (wi===3){ rr(-4,-26,8,26,2,'#8fa4ae',2); el(0,-30,8,8,'#ff8f5a',2.2); } else if (wi===2) path('M-8 0 L-4 -20 L2 -4 L8 -26 L12 0Z','#d86b9a',2.2); else { line(0,0,0,-20,g,4); for (let i=0;i<5;i++) el(Math.cos(i*TAU/5)*7,-24+Math.sin(i*TAU/5)*7,5,5,'#ff8fb0',1.8); el(0,-24,4,4,pal.accent,1.6); } }
  else if (k===2){ el(-12,-9,14,12,g,2.2); el(12,-9,14,12,g,2.2); el(0,-15,16,15,pal.top,2.2); } else el(0,-6,14,9,pal.stone,2.2);
  c.restore(); }
