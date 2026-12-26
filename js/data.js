// Datos del juego: héroes, mundos, niveles y enemigos. Todo original.
const TILE = 40, ROWS = 14;

const HEROES = [
  { id:'fatima', name:'Fatima', kind:'Aros de luz', color:'#2f9c96', color2:'#c6efec', hud:[-1,1],
    hp:5, speed:1.02, jump:1.05, atk:{name:'Aro de luz', cd:19, dmg:1, speed:12.5, life:70, home:1}, snd:'spell', sp:'nova',
    special:'Gran destello', text:'Puntería y alcance: sus aros llegan lejísimos y corrigen el rumbo. Gran destello golpea a todos los enemigos en pantalla.' },
  { id:'angel2', name:'Angel', kind:'Fuerza y aguante', color:'#5f8b77', color2:'#d3ead9', hud:[-1,0],
    hp:7, speed:.95, jump:1, atk:{name:'Ovillo de lana', cd:28, dmg:2, speed:8, life:50}, snd:'dark', sp:'giant',
    special:'Ovillo gigante', text:'Es quien más aguanta y quien más fuerte pega, aunque lanza despacio. Su ovillo gigante atraviesa todo lo que encuentra.' },
  { id:'ian2', name:'Ian', kind:'Velocidad y rayos', color:'#e0a526', color2:'#ffeaa8', hud:[-1,-9],
    hp:5, speed:1.07, jump:1, atk:{name:'Rayo', cd:12, dmg:.7, speed:10, life:36}, snd:'pop', sp:'burst',
    special:'Tormenta y turbo', text:'Es quien más corre. Dispara rayos sin descanso; su especial suelta una ráfaga y le da turbo.' },
  { id:'noel2', name:'Noel', kind:'Lluvia de estrellas', color:'#8f5fc9', color2:'#e4d3fa', hud:[-1,-9],
    hp:6, speed:1, jump:1.03, atk:{name:'Estrella saltarina', cd:19, dmg:1.1, speed:8, life:80, arc:1}, snd:'toss', sp:'fan',
    special:'Siete estrellas', text:'Lanza estrellas en parábola que alcanzan zonas elevadas. Su especial suelta siete de golpe.' },
];

// w,h en px; hp; velocidad; puntos
const FOES = {
  ink:   {name:'Tintón',      w:32,h:26,hp:1,sp:.9, pts:100},
  moth:  {name:'Farolilla',   w:32,h:26,hp:1,sp:1.3,pts:150,fly:1},
  hedge: {name:'Espinardo',   w:36,h:28,hp:2,sp:.8, pts:200,spiky:1},
  frog:  {name:'Croqueta',    w:34,h:28,hp:1,sp:2.4,pts:150},
  spider:{name:'Hilandera',   w:34,h:28,hp:1,sp:2.6,pts:200,fly:1},
  skel:  {name:'Huesitos',    w:28,h:42,hp:2,sp:.7, pts:250},
  shade: {name:'Penumbra',    w:32,h:34,hp:2,sp:1.35,pts:250,fly:1},
  bot:   {name:'Tuercobot',   w:34,h:38,hp:2,sp:1,  pts:250},
  drone: {name:'Zumbón',      w:38,h:24,hp:2,sp:1.6,pts:250,fly:1},
  toast: {name:'Tostín rebelde',w:32,h:30,hp:1,sp:1.5,pts:200},
  jam:   {name:'Mermelón',    w:32,h:36,hp:2,sp:.9, pts:250},
  brute: {name:'Mole',        w:66,h:66,hp:9,sp:.65,pts:1000,big:1},
};

// Cada nivel tiene su propia mezcla de tramos ('chunks'), escenario y semilla.
const L = (name, scene, chunks, foes) => ({name, scene, chunks:chunks.split(' '), foes:foes.split(' ')});
const WORLDS = [
  { name:'Academia Celeste', text:'Un observatorio-escuela sobre las nubes. Alguien ha volcado el tintero mayor.', music:'w1',
    pal:{sky:['#4fb9f5','#c9efff'],far:'#a5dcf3',mid:'#7cc6de',near:'#63b58d',top:'#5fc24a',top2:'#3d9434',body:'#c98a4e',body2:'#a76c38',brick:'#c4704a',brick2:'#94482f',stone:'#93a5bd',stone2:'#6a7c96',accent:'#ffcf3f'},
    levels:[
      L('Jardines del Observatorio','campus','flat bricks gap chims steps flat double bricks','ink ink moth'),
      L('Pasillos de los Mapas','halls','bricks tunnel double hop chims van bricks','ink moth skel'),
      L('Invernadero Lunar','garden','gap hills movev bricks spikes double chims','ink frog moth hedge'),
      L('Tejados y Cúpulas','roofs','hop tower moveh van gap bricks hop','moth skel ink brute'),
    ], boss:{id:'octo',name:'Tintópodo',stage:'La Gran Cúpula',hp:60}},
  { name:'Bosque Susurrante', text:'Árboles del tamaño de montañas, cuevas y telas que se pegan a las botas.', music:'w2',
    pal:{sky:['#5cc9e0','#e2f7cf'],far:'#a9dcae',mid:'#6fbf83',near:'#3f9a63',top:'#7ccb3c',top2:'#4d9a2a',body:'#9b6b43',body2:'#77492b',brick:'#a87545',brick2:'#7a4e2a',stone:'#8fa08a',stone2:'#65785f',accent:'#ff8f5a'},
    levels:[
      L('Claro Esmeralda','forest','hills gap bricks steps hop flat double','frog hedge ink'),
      L('Copas Gigantes','trees','tower hop movev van bricks moveh hop','moth frog spider'),
      L('Cueva Goteante','cave','tunnel spikes tunnel hop chims bricks movev','spider ink skel'),
      L('El Telar','webs','tunnel web double van web tower gap','spider hedge frog brute'),
    ], boss:{id:'root',name:'Raigrún',stage:'Corazón de Raíz',hp:78}},
  { name:'Reino de la Ceniza', text:'Castillos bajo un atardecer eterno. El suelo es lava, y no es una forma de hablar.', music:'w3',
    pal:{sky:['#7a3fa0','#ff9d6b'],far:'#a4568f',mid:'#7c3f7c',near:'#5a2f66',top:'#b9577a',top2:'#86375c',body:'#6b4a72',body2:'#4f3459',brick:'#8b5f8e',brick2:'#60406a',stone:'#8a7c9c',stone2:'#5f5373',accent:'#ffb52e'},
    levels:[
      L('Puente de Brasas','keep','lava bricks steps gap van flat double','skel shade ink'),
      L('Ríos de Lava','lava','lava moveh lava hop movev lava bricks','shade moth skel'),
      L('Mazmorra de Trampas','dungeon','spikes crush tunnel spikes van crush bricks','skel shade spider brute'),
      L('Torre del Eclipse','night','tower lava crush tower hop movev double','shade skel moth brute'),
    ], boss:{id:'morgat',name:'Morgat',stage:'Trono de Ceniza',hp:88}},
  { name:'Laboratorio Mostacho', text:'Inventos a medio terminar, cintas transportadoras y láseres que nadie apagó.', music:'w4',
    pal:{sky:['#38b6c9','#d3f5ee'],far:'#9fd8da',mid:'#6fb7c2',near:'#4b8fa3',top:'#f2b33d',top2:'#c07f1e',body:'#6f8794',body2:'#526773',brick:'#d97a3a',brick2:'#a3521f',stone:'#a3b5bd',stone2:'#72868f',accent:'#ff5e57'},
    levels:[
      L('Taller de Cachivaches','lab','belt bricks steps moveh flat spikes chims','bot drone ink'),
      L('Cadena de Montaje','factory','belt crush belt moveh double crush gap','bot toast drone'),
      L('Pasillo Láser','laser','laser tunnel laser hop laser bricks van','bot drone shade'),
      L('Engranajes Locos','gears','movev laser tower moveh belt crush hop','drone bot jam brute'),
    ], boss:{id:'mech',name:'MegaTuerca 3000',stage:'Hangar 13',hp:105}},
  { name:'Isla Tostada', text:'Playas de mantequilla y montes crujientes. Los Tostines se han rebelado.', music:'w5',
    pal:{sky:['#6fd0f2','#fff0ae'],far:'#ffe08a',mid:'#f6c14d',near:'#e39a35',top:'#ffd34d',top2:'#e0a020',body:'#d48a45',body2:'#ad6428',brick:'#e0913f',brick2:'#a95d22',stone:'#d9b98a',stone2:'#a98658',accent:'#e84a5f'},
    levels:[
      L('Playa de Mantequilla','beach','hills gap bricks chims double moveh steps','toast frog jam'),
      L('Montes Crujientes','peaks','tower steps hop hills movev gap tower','toast hedge moth'),
      L('La Panificadora','bakery','belt crush bricks belt van laser double','toast bot jam'),
      L('Valle de la Mermelada','jamland','web hop spikes crush moveh chims van','jam toast drone brute'),
    ], boss:{id:'toaster',name:'Tostadora Suprema',stage:'El Gran Horno',hp:120}},
  { name:'El Multiverso', text:'Todos los mundos anudados en uno. Los portales ya no saben adónde llevan.', music:'w6',
    pal:{sky:['#5b4be0','#ff9ed2'],far:'#a48bf0',mid:'#7d63d8',near:'#5a45b5',top:'#4fd6b8',top2:'#25a08a',body:'#7b62c4',body2:'#5b459c',brick:'#e07bb0',brick2:'#a94d80',stone:'#a6a4e0',stone2:'#7573b5',accent:'#ffe14d'},
    levels:[
      L('Grieta Estelar','rift','portal hop moveh bricks portal2 gap van','moth bot ink shade'),
      L('Academia Mecánica','clock','belt laser double portal crush movev bricks','bot skel drone moth'),
      L('Bosque de Engranajes','gearwood','web portal2 tower lava belt hop spikes','spider toast hedge jam'),
      L('Nudo de Portales','knot','portal crush portal2 lava laser tower movev van','shade brute drone toast skel'),
    ], boss:{id:'paradox',name:'Paradoja',stage:'El Fin de los Mundos',hp:160}},
];
const LEVELS_PER_WORLD = 5; // 4 niveles + jefe
const TOTAL = WORLDS.length * LEVELS_PER_WORLD;

const ACTIONS = [['left','Izquierda'],['right','Derecha'],['jump','Saltar'],['run','Correr'],['attack','Atacar'],['special','Poder especial'],['down','Entrar (chimeneas)'],['pause','Pausar']];
const DEFAULT_KEYS = [
  {left:'KeyA',right:'KeyD',jump:'Space',run:'ShiftLeft',attack:'KeyJ',special:'KeyK',down:'KeyS',pause:'KeyP'},
  {left:'ArrowLeft',right:'ArrowRight',jump:'ArrowUp',run:'ShiftRight',attack:'Comma',special:'Period',down:'ArrowDown',pause:'Backspace'},
];
function rng(seed){ let a = seed>>>0; return () => { a = a+0x6D2B79F5|0; let t = Math.imul(a^a>>>15,1|a); t = t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
