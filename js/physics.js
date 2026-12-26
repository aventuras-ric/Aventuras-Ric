// Físicas de plataformas. Funciones puras respecto al nivel: también las usa la prueba automática.
const PHY = { walk:3.7, run:5.7, acc:.24, airAcc:.2, fric:.32, gUp:.56, gCut:1.35, gDown:.92, maxFall:13, jump:13.3 };
const SOLID = new Set(['G','S','B','Q','U','C','<','>','J']);

function tileAt(lv, cx, cy){
  if (cx<0 || cx>=lv.w) return 'S';
  if (cy<0) return lv.grid[cx][0]==='S' ? 'S' : ' ';
  if (cy>=ROWS) return ' ';
  return lv.grid[cx][cy];
}
const solidAt = (lv,cx,cy) => SOLID.has(tileAt(lv,cx,cy));

function platPos(pl, t){
  const s = Math.sin((t/pl.per + pl.ph)*Math.PI*2);
  return { x: pl.x + pl.ax*s, y: pl.y + pl.ay*s };
}
function platOn(pl, t){ // plataformas que desaparecen
  if (pl.kind!=='van' || pl.t0===undefined) return true;
  const d = t-pl.t0;
  if (d>190){ pl.t0 = undefined; return true; }
  return d<42;
}

// Mueve una caja contra las casillas. Devuelve por b.hitX, b.ground y b.bump lo que tocó.
function moveBox(lv, b, oneWay=true){
  b.hitX = 0; b.bump = null;
  b.x += b.vx;
  let y0 = Math.floor(b.y/TILE), y1 = Math.floor((b.y+b.h-.01)/TILE);
  if (b.vx>0){
    const cx = Math.floor((b.x+b.w)/TILE);
    for (let cy=y0; cy<=y1; cy++) if (solidAt(lv,cx,cy)){ b.x = cx*TILE-b.w-.01; b.hitX = 1; b.vx = 0; break; }
  } else if (b.vx<0){
    const cx = Math.floor(b.x/TILE);
    for (let cy=y0; cy<=y1; cy++) if (solidAt(lv,cx,cy)){ b.x = (cx+1)*TILE; b.hitX = -1; b.vx = 0; break; }
  }
  const prevBottom = b.y+b.h;
  b.y += b.vy; b.ground = false;
  const x0 = Math.floor(b.x/TILE), x1 = Math.floor((b.x+b.w-.01)/TILE);
  if (b.vy>=0){
    const cy = Math.floor((b.y+b.h)/TILE);
    for (let cx=x0; cx<=x1; cx++){
      const c = tileAt(lv,cx,cy);
      if (SOLID.has(c) || (oneWay && c==='=' && prevBottom<=cy*TILE+.5)){ b.y = cy*TILE-b.h; b.vy = 0; b.ground = true; b.under = c; if (c==='J') break; }
    }
  } else {
    const cy = Math.floor(b.y/TILE), hits = [];
    for (let cx=x0; cx<=x1; cx++) if (solidAt(lv,cx,cy) || tileAt(lv,cx,cy)==='H') hits.push(cx);
    if (hits.length){
      // corrección de esquina: si solo roza, se aparta un poco
      if (b.nudge && hits.length===1 && x0!==x1){
        const cx = hits[0], over = cx===x1 ? b.x+b.w-cx*TILE : (cx+1)*TILE-b.x;
        if (over<9 && tileAt(lv,cx,cy)!=='H'){ b.x += cx===x1 ? -over-.02 : over+.02; return; }
      }
      const mid = (b.x+b.w/2)/TILE;
      hits.sort((a,c)=>Math.abs(a+.5-mid)-Math.abs(c+.5-mid));
      b.bump = {x:hits[0], y:cy}; b.y = (cy+1)*TILE; b.vy = 0;
    }
  }
}

function newBody(x, y, hero){
  return { x, y, w:26, h:36, vx:0, vy:0, ground:false, under:'', face:1, coyote:0, buf:0, plat:null, portalCd:0, nudge:true, speed:hero?hero.speed:1, jumpK:hero?hero.jump:1, sprung:0 };
}

// Un paso (1/60 s) del jugador
function stepPlayer(p, inp, lv, t, sim){
  p.jumped = false; p.springed = false; p.ported = false;
  // arrastre de la plataforma que pisa
  if (p.plat){
    const a = platPos(p.plat,t-1), b = platPos(p.plat,t);
    p.x += b.x-a.x; p.y = b.y-p.h;
    const cy0 = Math.floor(p.y/TILE), cy1 = Math.floor((p.y+p.h-.01)/TILE);
    for (let cy=cy0; cy<=cy1; cy++){
      if (solidAt(lv,Math.floor((p.x+p.w)/TILE),cy)) p.x = Math.floor((p.x+p.w)/TILE)*TILE-p.w-.01;
      if (solidAt(lv,Math.floor(p.x/TILE),cy)) p.x = (Math.floor(p.x/TILE)+1)*TILE;
    }
  }
  const mid = tileAt(lv, Math.floor((p.x+p.w/2)/TILE), Math.floor((p.y+p.h*.6)/TILE));
  const web = mid==='W' ? .5 : 1;
  const max = (inp.run ? PHY.run : PHY.walk)*p.speed*(p.boost||1)*web;
  const dir = (inp.right?1:0)-(inp.left?1:0);
  const acc = p.ground ? PHY.acc : PHY.airAcc;
  if (dir){
    p.face = dir;
    if (Math.sign(p.vx)===-dir) p.vx += dir*acc*2.2;
    else if (Math.abs(p.vx)<max) p.vx = dir*Math.min(max, Math.abs(p.vx)+acc);
    else p.vx -= Math.sign(p.vx)*Math.min(Math.abs(p.vx)-max, .18);
  } else {
    const f = p.ground ? PHY.fric : .08;
    p.vx = Math.abs(p.vx)<=f ? 0 : p.vx-Math.sign(p.vx)*f;
  }
  p.coyote = p.ground ? (p.assist?9:6) : p.coyote-1;
  p.buf = inp.jumpPressed ? (p.assist?10:7) : p.buf-1;
  if (p.buf>0 && p.coyote>0){
    p.vy = -(PHY.jump+Math.min(1,Math.abs(p.vx)/PHY.run)*.6)*p.jumpK*(web<1?.85:1);
    p.buf = 0; p.coyote = 0; p.ground = false; p.plat = null; p.jumped = true; p.sprung = 0;
  }
  if (p.vy>=0) p.sprung = 0;
  p.vy = Math.min(PHY.maxFall, p.vy + (p.vy<0 ? (inp.jump||p.sprung ? PHY.gUp : PHY.gCut) : PHY.gDown));
  const belt = p.ground && (p.under==='>'?1.6:p.under==='<'?-1.6:0);
  const prevB = p.y+p.h;
  if (belt){ p.vx += belt; moveBox(lv,p); if (p.vx) p.vx -= belt; } else moveBox(lv,p);
  // plataformas móviles y efímeras
  p.plat = null;
  if (p.vy>=0 && !p.ground) for (const pl of lv.plats){
    if (Math.abs(pl.x-p.x)>400 || (!sim && !platOn(pl,t))) continue;
    const a = platPos(pl,t), dy = a.y-platPos(pl,t-1).y;
    if (p.x+p.w>a.x+2 && p.x<a.x+pl.w-2 && prevB<=a.y-dy+Math.max(6,dy+6) && p.y+p.h>=a.y-1){
      p.y = a.y-p.h; p.vy = 0; p.ground = true; p.under = 'P'; p.plat = pl;
      if (pl.kind==='van' && pl.t0===undefined && !sim) pl.t0 = t;
      break;
    }
  }
  if (p.ground && p.under==='J'){ p.vy = -19; p.ground = false; p.sprung = 1; p.springed = true; p.coyote = 0; }
  // portales
  if (p.portalCd>0) p.portalCd--;
  else for (const po of lv.portals){
    const mx = p.x+p.w/2, my = p.y+p.h/2;
    if (Math.abs(mx-po.x)<20 && Math.abs(my-po.y)<44){
      p.x = po.tx-p.w/2; p.y = po.ty-p.h/2; p.portalCd = 50; p.ported = true; p.plat = null; p.vy = Math.min(p.vy,0); break;
    }
  }
  const z = p.zone || lv.main;
  if (p.x<z.x0){ p.x = z.x0; p.vx = Math.max(0,p.vx); }
  if (p.x+p.w>z.x1){ p.x = z.x1-p.w; p.vx = Math.min(0,p.vx); }
}
