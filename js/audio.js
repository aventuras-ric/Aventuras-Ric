// Música y efectos sintetizados. Las melodías son originales, escritas como grados de escala.
const Sound = (()=>{
  let ac, mg, sg, noise, song = null, step = 0, next = 0, timer;
  const MAJ=[0,2,4,5,7,9,11], MIN=[0,2,3,5,7,8,10], DOR=[0,2,3,5,7,9,10], LYD=[0,2,4,6,7,9,11], MIX=[0,2,4,5,7,9,10];
  // cada compás: 8 corcheas. número = grado, . = silencio, - = mantener. ch = acorde (grado) por compás
  const S = {
    menu:{bpm:112,root:62,sc:LYD,wave:'triangle',bass:'pulse',dr:'soft',ch:[0,4,1,3],m:['4 - 2 . 6 - 4 .','5 . 4 2 1 - - .','3 - 5 . 8 - 5 .','6 5 3 . 4 - - .','4 - 2 . 6 - 9 .','8 . 6 4 5 - - .','3 5 8 . 7 5 3 .','2 . 1 . 0 - - .']},
    w1:{bpm:138,root:60,sc:MAJ,wave:'square',bass:'walk',dr:'pop',ch:[0,3,1,4,5,3,1,4],m:['7 . 4 5 . 2 4 .','3 . 5 7 - . 5 3','8 . 5 3 . 1 3 5','4 - . 6 8 . 6 .','9 . 7 5 . 7 9 .','10 9 7 5 3 - . 5','3 5 8 . 7 5 3 1','4 . 6 . 7 - - .']},
    w2:{bpm:116,root:57,sc:DOR,wave:'triangle',bass:'pluck',dr:'wood',ch:[0,3,0,6,2,3,4,0],m:['0 . 4 . 3 4 7 .','6 . 5 3 5 - - .','0 2 4 . 7 . 4 2','6 - 8 . 6 4 3 .','9 . 8 . 6 . 4 .','5 7 5 3 . 5 3 .','4 . 6 8 . 6 4 .','2 . 1 . 0 - - .']},
    w3:{bpm:126,root:55,sc:MIN,wave:'sawtooth',bass:'pulse',dr:'march',ch:[0,5,3,4,0,6,5,4],m:['0 - 0 2 4 - 2 .','5 - 7 5 4 - - .','3 . 5 . 7 . 8 7','4 - 6 - 8 - - .','9 . 7 . 4 . 7 9','8 . 6 . 3 - 6 .','7 5 2 5 7 - 5 .','4 . 3 . 4 - - .']},
    w4:{bpm:146,root:59,sc:MIX,wave:'square',bass:'octave',dr:'machine',ch:[0,0,6,3],m:['0 0 . 4 . 7 . 4','9 . 7 . 4 2 4 .','6 6 . 8 . 6 . 3','5 . 3 . 5 7 5 .','0 0 . 4 . 7 9 11','9 7 . 4 . 2 4 .','8 . 6 . 3 . 6 8','7 5 3 5 7 - - .']},
    w5:{bpm:132,root:65,sc:MAJ,wave:'square',bass:'bounce',dr:'samba',ch:[0,4,5,3,0,4,3,0],m:['4 . 4 2 . 4 . 7','6 . 4 . 1 . 4 .','5 . 7 9 . 7 . 5','3 . 5 . 7 - - .','4 . 4 2 . 4 7 9','8 . 6 . 4 . 6 .','5 . 3 . 5 3 1 .','2 . 1 . 0 - - .']},
    w6:{bpm:128,root:61,sc:LYD,wave:'triangle',bass:'octave',dr:'pop',ch:[0,1,4,0,5,1,3,4],m:['0 4 7 . 11 - 9 .','8 . 5 . 3 - 5 .','6 . 8 . 11 . 8 6','7 - - 4 2 - - .','9 . 12 . 9 . 7 .','8 10 8 5 . 3 5 .','6 . 7 . 10 . 7 .','8 6 4 6 8 - - .']},
    boss:{bpm:164,root:52,sc:MIN,wave:'sawtooth',bass:'octave',dr:'machine',ch:[0,0,5,6,0,3,5,4],m:['7 . 7 9 . 7 6 7','4 . 2 . 4 - - .','5 . 7 . 9 7 5 .','6 8 6 . 10 - - .','11 . 9 . 7 . 9 11','10 . 7 . 5 - 3 .','5 7 9 . 7 5 2 .','4 . 6 . 8 - 6 .']},
  };
  for (const k in S) S[k].m = S[k].m.map(b=>b.split(' '));
  const hz = n=>440*Math.pow(2,(n-69)/12);
  const note = (s,d)=>s.root+12*Math.floor(d/7)+s.sc[((d%7)+7)%7];
  function init(){ if (ac){ if (ac.state!=='running'&&!document.hidden) ac.resume().catch(()=>{}); return; }
    const C = window.AudioContext||window.webkitAudioContext; if (!C) return; try { ac = new C({latencyHint:'interactive'}); } catch(e){ ac = new C(); } ac.resume().catch(()=>{});
    const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    mg = ac.createGain(); sg = ac.createGain(); mg.connect(comp); sg.connect(comp); vol();
    noise = ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate); const d = noise.getChannelData(0); for (let i=0;i<d.length;i++) d[i] = Math.random()*2-1;
    next = ac.currentTime+.05; timer = setInterval(tick,40); }
  function vol(){ if (!ac) return; const v = save.vol; mg.gain.value = v.mute?0:v.music*.5; sg.gain.value = v.mute?0:v.sfx*.8; }
  function tone(f,t,d,w,g,out,f2){ const o = ac.createOscillator(), a = ac.createGain(); o.type = w; o.frequency.setValueAtTime(f,t); if (f2) o.frequency.exponentialRampToValueAtTime(Math.max(20,f2),t+d);
    a.gain.setValueAtTime(0.0001,t); a.gain.linearRampToValueAtTime(g,t+.008); a.gain.exponentialRampToValueAtTime(.0008,t+d); o.connect(a); a.connect(out); o.start(t); o.stop(t+d+.02); }
  function hiss(t,d,f,g,out,type='highpass'){ const s = ac.createBufferSource(), q = ac.createBiquadFilter(), a = ac.createGain(); s.buffer = noise; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(g,t); a.gain.exponentialRampToValueAtTime(.0008,t+d); s.connect(q); q.connect(a); a.connect(out); s.start(t); s.stop(t+d+.02); }
  function tick(){
    if (ac.state!=='running') return; if (next<ac.currentTime-.3) next = ac.currentTime+.05;
    while (next<ac.currentTime+.14){ if (song) play(S[song],step,next); next += 30/(song?S[song].bpm:120); step++; }
  }
  function play(s,i,t){
    const n = i%8, bar = Math.floor(i/8), e = 30/s.bpm, m = s.m[bar%s.m.length], c = s.ch[bar%s.ch.length], turn = Math.floor(bar/s.m.length)%2;
    if (m[n]!=='.'&&m[n]!=='-'){ let l = 1; while (m[n+l]==='-') l++; const f = hz(note(s,+m[n])+12); tone(f,t,e*l*1.15,s.wave,s.wave==='sawtooth'?.07:s.wave==='square'?.075:.17,mg); if (turn) tone(hz(note(s,+m[n]+2)+12),t,e*l,'triangle',.05,mg); }
    const B = {walk:[0,null,2,null,4,null,2,null],pulse:[0,0,0,0,0,0,0,0],pluck:[0,null,null,4,null,2,null,null],octave:[0,7,0,7,0,7,0,7],bounce:[0,null,4,4,null,0,4,null]}[s.bass][n];
    if (B!==null) tone(hz(note(s,c+B)-24),t,e*.95,'triangle',.24,mg);
    if (n%4===2) for (const k of [0,2,4]) tone(hz(note(s,c+k)),t,e*.7,'sine',.035,mg);
    const D = {soft:'k.h.s.h.',pop:'k.hks.hh',wood:'k..wk.w.',march:'k.sshks.',machine:'khshkhsh',samba:'k.hsk.sh'}[s.dr][n];
    if (D==='k') tone(130,t,.13,'sine',.3,mg,42); if (D==='s') hiss(t,.11,1800,.11,mg); if (D==='h') hiss(t,.04,7000,.06,mg); if (D==='w') tone(620,t,.05,'triangle',.12,mg,420);
  }
  const seq = (a,w,g,gap)=>{ const t = ac.currentTime; a.forEach((n,i)=>tone(hz(n),t+i*gap,gap*1.7,w,g,sg)); };
  const F = {
    jump:t=>tone(260,t,.16,'square',.1,sg,620), stomp:t=>{ tone(320,t,.12,'square',.13,sg,90); hiss(t,.07,900,.12,sg); },
    coin:t=>{ tone(1180,t,.06,'triangle',.22,sg); tone(1570,t+.05,.16,'triangle',.22,sg); },
    spell:t=>{ tone(900,t,.18,'sine',.2,sg,1900); tone(1400,t+.03,.12,'triangle',.08,sg,600); }, dark:t=>{ tone(240,t,.25,'sawtooth',.13,sg,70); tone(480,t,.2,'sine',.12,sg,160); },
    toss:t=>{ hiss(t,.1,1400,.14,sg,'bandpass'); tone(420,t,.11,'triangle',.16,sg,760); }, pop:t=>{ tone(700,t,.05,'square',.09,sg,1000); hiss(t,.03,4000,.07,sg); },
    hit:t=>{ tone(220,t,.07,'square',.12,sg,140); }, foe:t=>{ tone(520,t,.2,'square',.12,sg,110); hiss(t+.02,.13,700,.14,sg); },
    hurt:t=>{ tone(340,t,.28,'sawtooth',.15,sg,90); }, brick:t=>{ hiss(t,.18,500,.3,sg,'lowpass'); tone(160,t,.1,'square',.1,sg,70); },
    bump:t=>tone(170,t,.08,'square',.13,sg,110), crate:t=>seq([72,76,81],'triangle',.18,.05), power:t=>seq([64,69,73,76,81],'square',.09,.06), life:t=>seq([69,73,76,74,78,81],'triangle',.2,.09),
    star:t=>seq([76,81,85,88],'triangle',.2,.07), check:t=>seq([67,74,79],'triangle',.2,.1), warp:t=>tone(700,t,.45,'sine',.2,sg,120), portal:t=>{ tone(300,t,.35,'sine',.18,sg,1300); tone(450,t+.05,.3,'triangle',.1,sg,1700); },
    spring:t=>tone(180,t,.3,'triangle',.25,sg,900), special:t=>{ seq([60,67,72,79],'sawtooth',.09,.045); hiss(t,.3,2500,.1,sg); }, slam:t=>{ tone(110,t,.35,'sine',.45,sg,32); hiss(t,.25,300,.35,sg,'lowpass'); },
    roar:t=>{ tone(95,t,.7,'sawtooth',.25,sg,50); tone(140,t,.6,'square',.1,sg,60); }, warn:t=>tone(880,t,.08,'square',.07,sg), zap:t=>tone(1500,t,.14,'sawtooth',.07,sg,300), click:t=>tone(620,t,.05,'triangle',.18,sg,820),
    win:t=>{ [[67,0],[71,.13],[74,.26],[79,.39],[76,.6],[79,.73],[83,.86],[86,1.05]].forEach(([n,d])=>{ tone(hz(n),t+d,.35,'square',.09,sg); tone(hz(n-12),t+d,.35,'triangle',.16,sg); }); },
    lose:t=>{ [[67,0],[66,.22],[62,.44],[59,.7],[55,1]].forEach(([n,d])=>tone(hz(n),t+d,.45,'triangle',.24,sg)); },
    dead:t=>{ [[72,0],[67,.1],[63,.2],[60,.32]].forEach(([n,d])=>tone(hz(n),t+d,.22,'square',.11,sg)); },
  };
  return { init, vol, sleep(h){ if (ac){ (h?ac.suspend():ac.resume()).catch(()=>{}); } }, sfx(n){ if (ac&&ac.state==='running') F[n](ac.currentTime); }, music(n){ if (song===n) return; song = n; step = 0; } };
})();
