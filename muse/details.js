/* =====================================================================
   DETAILS: the finishing touches of a hand-made mood board, drawn by Muse in the board's own colours and in the page's theme:
   tape, torn paper, notes, woven labels, swing tags, colour chips, stamps, film, stitching, pins and clips, ink marks, and a few
   pieces that belong to one theme (stencilled numbers and chenille patches for sport, pressed leaves for nature, rhinestones for 2000s).
   Each kind draws an SVG at its own size; Muse turns it into a transparent PNG when it goes into a document.
   Loaded after engine.js (and the theme packs) and before app.js.
   ===================================================================== */
(function(){
'use strict';
const f=n=>Math.round(n*10)/10;
const rnd=s=>mulberry((s||1)*7919+17);
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const HAND='"Bradley Hand","Noteworthy","Segoe Print","Ink Free",cursive',SERIF='"Didot","Bodoni 72","Bodoni MT",Georgia,serif',MONO='"Courier New",Courier,monospace',SANS='"Helvetica Neue",Helvetica,Arial,sans-serif';
/* shared SVG pieces (every drawing gets its own id prefix U, so several can sit in one page) */
const shadow=(U,dy,blur,op)=>`<filter id="${U}sh" x="-25%" y="-25%" width="150%" height="170%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="#1b140c" flood-opacity="${op}"/></filter>`;
const grain=(U,seed,amt)=>`<filter id="${U}gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="${seed%97+1}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${amt} 0" result="a"/><feComposite in="a" in2="SourceGraphic" operator="in"/></filter>`;
const torn=(U,seed,sc,fx,fy)=>`<filter id="${U}tr" x="-8%" y="-15%" width="116%" height="130%"><feTurbulence type="fractalNoise" baseFrequency="${fx||.08} ${fy||.6}" numOctaves="3" seed="${seed%89+3}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="${sc}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
const jag=(x,y0,y1,r,amp,steps)=>{let d='';for(let i=0;i<=steps;i++){const y=y0+(y1-y0)*i/steps;d+=`L${f(x+(i%2?amp:-amp)*(.4+.6*r()))} ${f(y)}`}return d}; /* a torn tape end */
const tapePath=(W,H,r)=>{const a=H*.09;return`M${f(10+a)} 2${'L'+f(W-10)+' '+f(2+(r()-.5)*1.2)}${jag(W-10,2,H-2,r,4,9)}L${f(10)} ${f(H-2)}${jag(10,H-2,2,r,4,9)}Z`};
const words=(spec,key,def)=>((spec.text&&spec.text[key])||def);
function pal(spec){const c=spec.colors&&spec.colors.length?spec.colors:['#C9B8A6','#8A6A4F','#E9DCC6','#3B352E'];
  const c1=spec.tint&&spec.tint.c?spec.tint.c:c[0],c2=c[1]||adj(c1,30,0,-.15),c3=c[2]||adj(c1,0,-.1,.25),dark=c.slice().sort((a,b)=>lightOf(a)-lightOf(b))[0],light=c.slice().sort((a,b)=>lightOf(b)-lightOf(a))[0];
  return{c1,c2,c3,dark:lightOf(dark)<.35?dark:adj(dark,0,0,-.3),light:lightOf(light)>.8?light:adj(light,0,-.1,.25),ink:'#2A2622',paper:'#F3EEE4'}}
/* ---------- the kinds. w,h: drawing size; L: long side on the page in board units (1200 = the spread's width); role: where Embellish puts it ---------- */
const K={};
const def=(id,o)=>{K[id]=Object.assign({id},o)};

def('tape',{name:'Washi tape',w:340,h:70,L:250,role:'tape',tags:['tape','paper','delicate','playful','pattern'],draw:(sp,U,r,p)=>{
  const v=Math.floor(r()*4),P=tapePath(340,70,r),c=lightOf(p.c1)>.82?adj(p.c1,0,.05,-.12):p.c1;let pat='';
  if(v===1)for(let x=-70;x<380;x+=16)pat+=`<path d="M${x} 0L${x+70} 70" stroke="${p.light}" stroke-width="4" opacity=".55"/>`;
  else if(v===2)for(let y=10;y<70;y+=13)for(let x=8+(y%26?6:0);x<340;x+=13)pat+=`<circle cx="${x}" cy="${y}" r="2.1" fill="${p.light}" opacity=".7"/>`;
  else if(v===3)for(let x=0;x<340;x+=12)pat+=`<path d="M${x} 0V70" stroke="${p.c2}" stroke-width=".8" opacity=".35"/>`;
  return`<defs>${shadow(U,.6,.8,.16)}${grain(U,sp.seed,.22)}<clipPath id="${U}c"><path d="${P}"/></clipPath></defs>
  <g filter="url(#${U}sh)" opacity=".86"><path d="${P}" fill="${c}"/><g clip-path="url(#${U}c)">${pat}<rect width="340" height="70" fill="#fff" filter="url(#${U}gr)"/><path d="M0 3.5H340" stroke="#fff" stroke-opacity=".35" stroke-width="1.4"/><path d="M0 66.5H340" stroke="#000" stroke-opacity=".08" stroke-width="1.4"/></g></g>`}});
def('masking',{name:'Masking tape',w:300,h:58,L:220,role:'tape',tags:['tape','paper','vintage','handmade','neutral'],draw:(sp,U,r,p)=>{
  const P=tapePath(300,58,r);let wr='';for(let i=0;i<6;i++){const x=20+r()*260;wr+=`<path d="M${f(x)} 3Q${f(x+(r()-.5)*14)} 29 ${f(x+(r()-.5)*8)} 55" stroke="#8a7350" stroke-opacity=".12" stroke-width="${f(.6+r()*1.2)}" fill="none"/>`}
  return`<defs>${shadow(U,.5,.7,.15)}${grain(U,sp.seed,.35)}<clipPath id="${U}c"><path d="${P}"/></clipPath></defs>
  <g filter="url(#${U}sh)" opacity=".9"><path d="${P}" fill="#E8DCC0"/><g clip-path="url(#${U}c)">${wr}<rect width="300" height="58" fill="#7a6545" filter="url(#${U}gr)" opacity=".5"/></g></g>`}});
def('cleartape',{name:'Clear tape',w:280,h:56,L:200,role:'tape',tags:['tape','minimal','modern','industrial','memory'],draw:(sp,U,r,p)=>{
  const P=`M2 3H278V53H2Z`;
  return`<defs><linearGradient id="${U}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset=".55" stop-color="#fff" stop-opacity=".28"/><stop offset="1" stop-color="#fff" stop-opacity=".06"/></linearGradient></defs>
  <path d="${P}" fill="url(#${U}g)"/><path d="${P}" fill="#d8dde2" opacity=".18"/><path d="M2 3H278M2 53H278" stroke="#fff" stroke-opacity=".7" stroke-width="1"/><path d="M2 3V53M278 3V53" stroke="#c9ced3" stroke-opacity=".7" stroke-width=".8"/>`}});
def('glittertape',{name:'Glitter tape',w:320,h:60,L:230,role:'tape',only:['y2k'],tags:['tape','glitter','y2k','pop','glossy'],draw:(sp,U,r,p)=>{
  const P=tapePath(320,60,r);let g='';for(let i=0;i<420;i++){const x=r()*320,y=4+r()*52,k=r();g+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.5+k*1.3)}" fill="${k>.7?'#fff':k>.4?p.light:p.c2}" opacity="${f(.4+r()*.6)}"/>`}
  return`<defs>${shadow(U,.6,.8,.18)}<clipPath id="${U}c"><path d="${P}"/></clipPath></defs><g filter="url(#${U}sh)"><path d="${P}" fill="${p.c1}" opacity=".9"/><g clip-path="url(#${U}c)">${g}</g></g>`}});
def('scrap',{name:'Torn paper',w:300,h:120,L:240,role:'free',tags:['paper','torn','handmade','vintage','editorial'],draw:(sp,U,r,p)=>{
  const bg=[p.paper,'#EDE6D6','#D9C3A0',p.light][Math.floor(r()*4)];let t='';for(let i=0;i<6;i++){const y=26+i*13,w=200+r()*60;t+=`<rect x="28" y="${y}" width="${f(i===5?w*.5:w)}" height="3.2" rx="1" fill="${p.ink}" opacity=".55"/>`}
  return`<defs>${shadow(U,1,1.4,.2)}${torn(U,sp.seed,9)}${grain(U,sp.seed+3,.25)}</defs><g filter="url(#${U}sh)"><g filter="url(#${U}tr)"><rect x="10" y="12" width="280" height="96" fill="${bg}"/>${t}<rect x="10" y="12" width="280" height="96" fill="#6b5a40" filter="url(#${U}gr)" opacity=".5"/></g></g>`}});
def('note',{name:'Handwritten note',w:220,h:170,L:170,role:'free',tags:['paper','handwritten','note','personal','handmade'],draw:(sp,U,r,p)=>{
  const lines=String(words(sp,'note','colour story')).split('|');let l='';for(let y=48;y<165;y+=19)l+=`<path d="M12 ${y}H208" stroke="#8fb2c9" stroke-width=".8" opacity=".55"/>`;
  return`<defs>${shadow(U,1.2,1.6,.2)}${torn(U,sp.seed,6,.12,.2)}${grain(U,sp.seed,.18)}</defs><g filter="url(#${U}sh)"><g filter="url(#${U}tr)"><rect x="8" y="10" width="204" height="152" fill="#FBF8F1"/></g>${l}<path d="M34 10V162" stroke="#d98c8c" stroke-width=".8" opacity=".45"/>
  ${lines.map((t,i)=>`<text x="44" y="${66+i*38}" font-family='${HAND}' font-size="25" fill="${p.ink}" opacity=".88" transform="rotate(-2 110 85)">${esc(t)}</text>`).join('')}<rect x="8" y="10" width="204" height="152" fill="#6b5a40" filter="url(#${U}gr)" opacity=".25"/></g>`}});
def('label',{name:'Woven label',w:250,h:78,L:180,role:'pin',tags:['label','woven','garment','fashion','textiles','minimal'],draw:(sp,U,r,p)=>{
  const t=words(sp,'label','100% COTTON'),bg=lightOf(p.c1)>.6?p.c1:p.light,fg=lightOf(bg)>.55?p.dark:'#F5F0E8';let wv='';for(let y=6;y<74;y+=2.2)wv+=`<path d="M8 ${f(y)}H242" stroke="${fg}" stroke-width=".35" opacity=".12"/>`;
  return`<defs>${shadow(U,.8,1,.2)}</defs><g filter="url(#${U}sh)"><rect x="6" y="6" width="238" height="66" rx="2" fill="${bg}"/>${wv}<path d="M20 6V72M230 6V72" stroke="${fg}" stroke-width="1" stroke-dasharray="3 2.4" opacity=".55"/><rect x="6" y="6" width="9" height="66" fill="#000" opacity=".07"/><rect x="235" y="6" width="9" height="66" fill="#000" opacity=".07"/>
  <text x="125" y="45" text-anchor="middle" font-family='${SERIF}' font-size="${t.length>16?13:16}" letter-spacing="2.4" fill="${fg}">${esc(t)}</text></g>`}});
def('tag',{name:'Swing tag',w:150,h:250,L:190,role:'pin',tags:['label','tag','paper','fashion','handmade','kraft'],draw:(sp,U,r,p)=>{
  const t=String(words(sp,'tag','SS26|COLLECTION 01')).split('|');
  return`<defs>${shadow(U,1.2,1.5,.22)}${grain(U,sp.seed,.3)}<radialGradient id="${U}e"><stop offset=".55" stop-color="#d9d4c8"/><stop offset=".8" stop-color="#8d877a"/><stop offset="1" stop-color="#5f5a50"/></radialGradient></defs>
  <path d="M75 4C70 30 98 30 92 56" stroke="#B89B6E" stroke-width="2.2" fill="none" stroke-linecap="round"/><g filter="url(#${U}sh)"><path d="M30 46L52 30H98L120 46V238H30Z" fill="#C9A97C"/><path d="M30 46L52 30H98L120 46V238H30Z" fill="#5c4a30" filter="url(#${U}gr)" opacity=".45"/><circle cx="75" cy="56" r="9" fill="url(#${U}e)"/><circle cx="75" cy="56" r="4.6" fill="#fff" opacity=".0"/><circle cx="75" cy="56" r="4.4" fill="#2a2015" opacity=".55"/>
  <rect x="44" y="100" width="62" height="1" fill="${p.ink}" opacity=".5"/>${t.map((x,i)=>`<text x="75" y="${132+i*22}" text-anchor="middle" font-family='${SANS}' font-size="${i?10:17}" font-weight="${i?400:700}" letter-spacing="${i?1.6:1}" fill="${p.ink}" opacity=".82">${esc(x)}</text>`).join('')}</g>`}});
def('chip',{name:'Colour chips',w:260,h:200,L:200,role:'free',tags:['colour','swatch','palette','design','minimal'],draw:(sp,U,r,p)=>{
  const cs=(sp.colors&&sp.colors.length?sp.colors:[p.c1,p.c2,p.c3]).slice(0,3);
  return`<defs>${shadow(U,1.2,1.6,.2)}</defs>${cs.map((c,i)=>{const x=14+i*74,y=20+(i%2)*8,rot=(i-1)*4;return`<g filter="url(#${U}sh)" transform="rotate(${rot} ${x+48} ${y+80})"><rect x="${x}" y="${y}" width="96" height="156" fill="#FCFBF8"/><rect x="${x+6}" y="${y+6}" width="84" height="104" fill="${c}"/><text x="${x+8}" y="${y+128}" font-family='${SANS}' font-size="8.5" font-weight="700" fill="#222">${esc(colourName(c).toUpperCase().slice(0,16))}</text><text x="${x+8}" y="${y+142}" font-family='${SANS}' font-size="8" fill="#555">${c.toUpperCase()}</text></g>`}).join('')}`}});
def('stamp',{name:'Postage stamp',w:170,h:210,L:150,role:'pin',tags:['stamp','paper','vintage','travel','memory'],draw:(sp,U,r,p)=>{
  let holes='';for(let x=8;x<=162;x+=11)holes+=`<circle cx="${x}" cy="6" r="4.4"/><circle cx="${x}" cy="204" r="4.4"/>`;for(let y=17;y<=193;y+=11)holes+=`<circle cx="6" cy="${y}" r="4.4"/><circle cx="164" cy="${y}" r="4.4"/>`;
  const m=sp.motif||'sun',mot=m==='leaf'?`<path d="M85 150C55 120 60 82 85 62C110 82 115 120 85 150Z" fill="${p.light}" opacity=".85"/><path d="M85 150V70" stroke="${p.c1}" stroke-width="1.6"/>`:m==='ball'?`<circle cx="85" cy="108" r="34" fill="none" stroke="${p.light}" stroke-width="3"/><path d="M51 108H119M85 74V142M60 84C76 100 76 116 60 132M110 84C94 100 94 116 110 132" stroke="${p.light}" stroke-width="2" fill="none"/>`:m==='house'?`<path d="M50 140V102L85 74L120 102V140Z" fill="none" stroke="${p.light}" stroke-width="3"/><rect x="76" y="114" width="18" height="26" fill="${p.light}" opacity=".8"/>`:`<circle cx="85" cy="112" r="24" fill="${p.light}" opacity=".85"/><path d="M30 150H140" stroke="${p.light}" stroke-width="2.5"/>`;
  let wav='';for(let i=0;i<4;i++)wav+=`<path d="M${70+i*0} ${150+i*9}c12-7 24 7 36 0s24 7 36 0s24 7 36 0" stroke="${p.ink}" stroke-width="2" fill="none" opacity=".55"/>`;
  return`<defs>${shadow(U,1,1.3,.22)}<mask id="${U}m"><rect width="170" height="210" fill="#fff"/><g fill="#000">${holes}</g></mask><linearGradient id="${U}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.c2}"/><stop offset="1" stop-color="${p.c1}"/></linearGradient></defs>
  <g filter="url(#${U}sh)"><rect x="1" y="1" width="168" height="208" fill="#FBF8F2" mask="url(#${U}m)"/><rect x="18" y="18" width="134" height="160" fill="url(#${U}g)"/>${mot}<text x="26" y="40" font-family='${SERIF}' font-size="18" fill="${p.light}">${esc(words(sp,'stamp','1st'))}</text><text x="85" y="196" text-anchor="middle" font-family='${SANS}' font-size="8" letter-spacing="1.5" fill="${p.ink}" opacity=".7">${esc(words(sp,'country','POSTAGE'))}</text></g><g transform="translate(-70 -20)">${wav}</g>`}});
def('rubber',{name:'Ink stamp',w:200,h:200,L:150,role:'free',tags:['stamp','ink','vintage','official','memory'],draw:(sp,U,r,p)=>{
  const t=words(sp,'rubber','MOOD · BOARD · 2026 · '),ink=lightOf(p.c1)<.45?p.c1:'#7A2E2A';
  return`<defs><filter id="${U}d"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="2" seed="${sp.seed%77+2}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.4 1.7" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in"/></filter><path id="${U}p" d="M100 100m-66 0a66 66 0 1 1 132 0a66 66 0 1 1 -132 0"/></defs>
  <g filter="url(#${U}d)" opacity=".78" transform="rotate(${f((r()-.5)*24)} 100 100)"><circle cx="100" cy="100" r="88" fill="none" stroke="${ink}" stroke-width="5"/><circle cx="100" cy="100" r="50" fill="none" stroke="${ink}" stroke-width="2.4"/><text font-family='${SANS}' font-size="17" font-weight="700" letter-spacing="3" fill="${ink}"><textPath href="#${U}p">${esc(t)}</textPath></text><text x="100" y="108" text-anchor="middle" font-family='${SERIF}' font-size="24" fill="${ink}">${esc(words(sp,'rubberc','★'))}</text></g>`}});
def('filmframe',{name:'Film strip',w:360,h:130,L:280,role:'free',tags:['film','photo','memory','vintage','editorial'],draw:(sp,U,r,p)=>{
  let h='';for(let x=8;x<352;x+=17)h+=`<rect x="${x}" y="8" width="9" height="11" rx="2"/><rect x="${x}" y="111" width="9" height="11" rx="2"/>`;
  const fr=[p.c1,p.c2,p.c3].map((c,i)=>`<rect x="${14+i*114}" y="28" width="104" height="74" fill="${c}"/><rect x="${14+i*114}" y="28" width="104" height="74" fill="url(#${U}v)"/>`).join('');
  return`<defs>${shadow(U,1,1.4,.25)}<radialGradient id="${U}v"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient><mask id="${U}m"><rect width="360" height="130" fill="#fff"/><g fill="#000">${h}</g></mask></defs>
  <g filter="url(#${U}sh)"><rect x="2" y="2" width="356" height="126" fill="#1E1B18" mask="url(#${U}m)"/>${fr}<text x="18" y="25" font-family='${MONO}' font-size="7" fill="#E7A64A" opacity=".85">${esc(words(sp,'film','400   12A   ▸ 13'))}</text></g>`}});
def('photocorner',{name:'Photo corner',w:90,h:90,L:56,role:'corner',tags:['photo','album','memory','vintage','minimal'],draw:(sp,U,r,p)=>
  `<defs>${shadow(U,.8,.8,.3)}<linearGradient id="${U}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a3632"/><stop offset="1" stop-color="#141210"/></linearGradient></defs><g filter="url(#${U}sh)"><path d="M4 4H86L4 86Z" fill="url(#${U}g)"/><path d="M4 4H86" stroke="#fff" stroke-opacity=".12" stroke-width="1.2"/></g>`});
def('stitch',{name:'Running stitch',w:380,h:90,L:300,role:'free',tags:['stitch','thread','sewing','textiles','handmade'],draw:(sp,U,r,p)=>{
  const a=8+r()*10,ph=r()*6,pt=t=>[20+t*340,45+a*Math.sin(t*Math.PI*1.4+ph)];let s='',h='';
  for(let i=0;i<20;i++){const t0=i/20,t1=(i+.62)/20,[x0,y0]=pt(t0),[x1,y1]=pt(t1);s+=`<path d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`;h+=`<circle cx="${f(x0)}" cy="${f(y0)}" r="1.1"/><circle cx="${f(x1)}" cy="${f(y1)}" r="1.1"/>`}
  const c=lightOf(p.c1)>.8?p.c2:p.c1;
  return`<defs>${shadow(U,.7,.6,.25)}</defs><g fill="#000" opacity=".25">${h}</g><g filter="url(#${U}sh)" stroke-linecap="round"><g stroke="${adj(c,0,0,-.18)}" stroke-width="4.6">${s}</g><g stroke="${c}" stroke-width="3.2">${s}</g><g stroke="#fff" stroke-width="1" stroke-opacity=".35" stroke-dasharray="1.6 2.2">${s}</g></g>`}});
def('pin',{name:'Dressmaker pin',w:230,h:44,L:150,role:'pin',tags:['pin','sewing','textiles','fashion','minimal'],draw:(sp,U,r,p)=>
  `<defs>${shadow(U,1.6,1,.28)}<linearGradient id="${U}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f5f6"/><stop offset=".5" stop-color="#9da3a8"/><stop offset="1" stop-color="#5e6368"/></linearGradient><radialGradient id="${U}h" cx=".35" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="${p.c1}"/><stop offset="1" stop-color="${adj(p.c1,0,0,-.35)}"/></radialGradient></defs>
  <g filter="url(#${U}sh)"><path d="M30 20.5L224 22L30 23.5Z" fill="url(#${U}s)"/><circle cx="24" cy="22" r="13" fill="url(#${U}h)"/></g>`});
def('safetypin',{name:'Safety pin',w:270,h:72,L:170,role:'pin',tags:['pin','metal','sewing','punk','industrial'],draw:(sp,U,r,p)=>{
  const gold=sp.metal==='gold',m1=gold?'#f7e7b0':'#f4f5f6',m2=gold?'#b8923f':'#9aa1a7',m3=gold?'#6e5420':'#545a5f';
  const G=(id,y0,y1)=>`<linearGradient id="${U}${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"><stop offset="0" stop-color="${m1}"/><stop offset=".5" stop-color="${m2}"/><stop offset="1" stop-color="${m3}"/></linearGradient>`;
  return`<defs>${shadow(U,1.4,1,.3)}${G('a',21,27)}${G('b',45,51)}${G('c',14,58)}</defs>
  <g filter="url(#${U}sh)" fill="none" stroke-linecap="round"><path d="M44 48C18 48 16 24 44 24" stroke="url(#${U}c)" stroke-width="3.6"/><circle cx="34" cy="36" r="9.5" stroke="url(#${U}c)" stroke-width="3"/><path d="M44 24H230" stroke="url(#${U}a)" stroke-width="3.6"/><path d="M44 48H214" stroke="url(#${U}b)" stroke-width="3.6"/>
  <path d="M212 16H246Q258 16 258 28V44Q258 56 246 56H212Z" fill="url(#${U}c)" stroke="none"/><path d="M216 22H246" stroke="#fff" stroke-opacity=".55" stroke-width="1.4"/><path d="M216 50H246" stroke="#000" stroke-opacity=".15" stroke-width="1.4"/></g>`}});
def('paperclip',{name:'Paper clip',w:70,h:220,L:150,role:'pin',tags:['clip','metal','office','minimal','editorial'],draw:(sp,U,r,p)=>
  `<defs>${shadow(U,1.4,1,.3)}<linearGradient id="${U}m" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6c7277"/><stop offset=".4" stop-color="#eef0f2"/><stop offset=".7" stop-color="#a3a9ae"/><stop offset="1" stop-color="#5a6065"/></linearGradient></defs>
  <path filter="url(#${U}sh)" d="M46 64V176C46 196 24 196 24 176V38C24 8 58 8 58 38V182C58 214 12 214 12 182V64" fill="none" stroke="url(#${U}m)" stroke-width="5.5" stroke-linecap="round"/>`});
def('staple',{name:'Staples',w:150,h:60,L:90,role:'pin',only:['industrial','memory','street'],tags:['staple','metal','industrial','office','raw'],draw:(sp,U,r,p)=>
  `<defs>${shadow(U,1,.6,.35)}<linearGradient id="${U}m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3f4f5"/><stop offset=".6" stop-color="#9aa0a5"/><stop offset="1" stop-color="#60666b"/></linearGradient></defs>
  <g filter="url(#${U}sh)" fill="url(#${U}m)"><rect x="10" y="14" width="56" height="5" rx="1"/><rect x="10" y="14" width="3" height="9"/><rect x="63" y="14" width="3" height="9"/><rect x="82" y="38" width="56" height="5" rx="1" transform="rotate(-6 110 40)"/></g>`});
def('ink',{name:'Ink mark',w:260,h:200,L:200,role:'free',tags:['ink','doodle','sketchbook','handwritten','editorial'],draw:(sp,U,r,p)=>{
  const v=sp.variant!=null?sp.variant:Math.floor(r()*3),ink=lightOf(p.dark)<.3?p.dark:'#24211E';let d;
  if(v===0){d='';let a0=r()*6;for(let i=0;i<=46;i++){const a=a0+i/46*Math.PI*2.15,rx=108+(r()-.5)*5,ry=78+(r()-.5)*5;d+=(i?'L':'M')+f(130+rx*Math.cos(a))+' '+f(100+ry*Math.sin(a))}}
  else if(v===1)d=`M24 150C70 140 120 110 170 70M170 70L142 74M170 70L160 96`;
  else d=`M20 120C60 108 110 112 150 104C180 98 210 100 240 96M30 138C80 130 150 134 230 124`;
  return`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${v===1?5:4}" stroke-linecap="round" stroke-linejoin="round" opacity=".86"/>`}});
def('stencil',{name:'Stencil number',w:240,h:150,L:190,role:'free',only:['sport','street','industrial'],tags:['stencil','number','spray','street','industrial'],draw:(sp,U,r,p)=>{
  const n=words(sp,'number','23'),c=lightOf(p.c1)<.6?p.c1:p.dark;
  return`<defs><filter id="${U}s" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2" seed="${sp.seed%61+5}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.6" result="m"/><feComposite in="SourceGraphic" in2="m" operator="in" result="sp"/><feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="sp"/></feMerge></filter>
  <mask id="${U}m"><rect width="240" height="150" fill="#fff"/><rect x="0" y="70" width="240" height="7" fill="#000"/></mask></defs>
  <g filter="url(#${U}s)" opacity=".88"><text x="120" y="128" text-anchor="middle" font-family='"Stencil Std","Stencil",Impact,"Arial Black",sans-serif' font-size="128" font-weight="900" fill="${c}" mask="url(#${U}m)">${esc(n)}</text></g>`}});
def('patch',{name:'Chenille patch',w:180,h:200,L:150,role:'pin',only:['sport','street','y2k'],tags:['patch','varsity','sport','embroidery','retro'],draw:(sp,U,r,p)=>{
  const t=words(sp,'patch','23');
  return`<defs>${shadow(U,1.4,1.4,.28)}<filter id="${U}f"><feTurbulence type="fractalNoise" baseFrequency="1.8" numOctaves="2" seed="${sp.seed%53+1}"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/><feComposite in2="SourceGraphic" operator="in"/></filter><pattern id="${U}st" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="2" height="4" fill="#fff" opacity=".25"/></pattern></defs>
  <g filter="url(#${U}sh)"><path d="M90 8L168 34V112C168 154 132 182 90 194C48 182 12 154 12 112V34Z" fill="${p.c2}"/><path d="M90 8L168 34V112C168 154 132 182 90 194C48 182 12 154 12 112V34Z" fill="url(#${U}st)"/><path d="M90 20L156 42V112C156 146 126 170 90 181C54 170 24 146 24 112V42Z" fill="${p.c1}"/><path d="M90 20L156 42V112C156 146 126 170 90 181C54 170 24 146 24 112V42Z" fill="#fff" filter="url(#${U}f)"/>
  <text x="90" y="128" text-anchor="middle" font-family='"Rockwell","Clarendon","Georgia",serif' font-size="78" font-weight="900" fill="${p.light}" stroke="${p.c2}" stroke-width="3">${esc(t)}</text></g>`}});
def('pressedleaf',{name:'Pressed leaf',w:170,h:260,L:200,role:'free',only:['nature','coastal','memory','home'],tags:['leaf','botanical','nature','pressed','delicate'],draw:(sp,U,r,p)=>{
  const g=lightOf(p.c1)>.25&&lightOf(p.c1)<.75?p.c1:'#7E8F5B';let v='';for(let i=1;i<8;i++){const y=50+i*24;v+=`<path d="M85 ${y}Q${f(85-34+i*1.5)} ${y-14} ${f(85-48+i*3)} ${y-24}M85 ${y}Q${f(85+34-i*1.5)} ${y-14} ${f(85+48-i*3)} ${y-24}" stroke="${adj(g,0,0,.25)}" stroke-width="1.1" fill="none" opacity=".7"/>`}
  return`<defs>${shadow(U,.8,1,.2)}${grain(U,sp.seed,.3)}</defs><g filter="url(#${U}sh)" opacity=".92"><path d="M85 12C140 60 150 160 85 228C20 160 30 60 85 12Z" fill="${g}"/><path d="M85 12C140 60 150 160 85 228C20 160 30 60 85 12Z" fill="#3b2f1c" filter="url(#${U}gr)" opacity=".45"/>${v}<path d="M85 20V252" stroke="${adj(g,0,0,-.15)}" stroke-width="2.2"/></g>`}});
def('twine',{name:'Twine',w:320,h:110,L:240,role:'free',only:['nature','coastal','memory','home'],tags:['twine','string','natural','handmade','rustic'],draw:(sp,U,r,p)=>{
  const d=`M12 70C70 20 110 100 160 60S250 30 308 64`;
  return`<defs>${shadow(U,.8,.7,.25)}</defs><g filter="url(#${U}sh)" fill="none" stroke-linecap="round"><path d="${d}" stroke="#A88A5E" stroke-width="6"/><path d="${d}" stroke="#D8C29A" stroke-width="6" stroke-dasharray="3 3"/><path d="${d}" stroke="#7d6440" stroke-width="1" stroke-dasharray="1 5" opacity=".7"/></g>`}});
def('rhinestones',{name:'Rhinestones',w:220,h:150,L:150,role:'pin',only:['y2k'],tags:['rhinestone','sparkle','y2k','glam','pop'],draw:(sp,U,r,p)=>{
  let g='';for(let i=0;i<8;i++){const x=30+r()*160,y=24+r()*100,s=7+r()*11;g+=`<g transform="translate(${f(x)} ${f(y)})"><circle r="${f(s)}" fill="url(#${U}r)"/><path d="M${-s*.7} 0L0 ${-s*.7}L${s*.7} 0L0 ${s*.7}Z" fill="#fff" opacity=".35"/><circle cx="${f(-s*.3)}" cy="${f(-s*.35)}" r="${f(s*.22)}" fill="#fff" opacity=".9"/></g>`}
  return`<defs>${shadow(U,1,1,.25)}<radialGradient id="${U}r" cx=".4" cy=".35" r=".7"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${p.light}"/><stop offset=".8" stop-color="${p.c1}"/><stop offset="1" stop-color="${adj(p.c1,0,0,-.3)}"/></radialGradient></defs><g filter="url(#${U}sh)">${g}</g>`}});
def('chromestar',{name:'Chrome star',w:170,h:170,L:120,role:'pin',only:['y2k'],tags:['star','chrome','y2k','metallic','futuristic'],draw:(sp,U,r,p)=>
  `<defs>${shadow(U,1.4,1.4,.28)}<linearGradient id="${U}c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#9aa1aa"/><stop offset=".5" stop-color="#eef1f5"/><stop offset=".7" stop-color="#6f7782"/><stop offset="1" stop-color="#dfe3e8"/></linearGradient></defs>
  <g filter="url(#${U}sh)"><path d="M85 6C92 62 108 78 164 85C108 92 92 108 85 164C78 108 62 92 6 85C62 78 78 62 85 6Z" fill="url(#${U}c)"/><path d="M85 6C92 62 108 78 164 85L85 85Z" fill="#fff" opacity=".25"/></g>`});
def('ticket',{name:'Ticket stub',w:300,h:120,L:220,role:'free',tags:['ticket','paper','event','memory','vintage'],draw:(sp,U,r,p)=>{
  const t=String(words(sp,'ticket','ADMIT ONE|No. 0412')).split('|'),bg=lightOf(p.c3)>.7?p.c3:p.paper;
  return`<defs>${shadow(U,1,1.3,.22)}${grain(U,sp.seed,.22)}<mask id="${U}m"><rect width="300" height="120" fill="#fff"/><circle cx="6" cy="60" r="11" fill="#000"/><circle cx="294" cy="60" r="11" fill="#000"/></mask></defs>
  <g filter="url(#${U}sh)"><rect x="6" y="10" width="288" height="100" fill="${bg}" mask="url(#${U}m)"/><rect x="6" y="10" width="288" height="100" fill="#6b5a40" filter="url(#${U}gr)" opacity=".3" mask="url(#${U}m)"/><rect x="18" y="20" width="12" height="80" fill="${p.c1}"/><path d="M226 14V106" stroke="${p.ink}" stroke-width="1.2" stroke-dasharray="3 4" opacity=".5"/>
  <text x="42" y="58" font-family='${MONO}' font-size="${t[0].length>14?15:20}" font-weight="700" letter-spacing="2" fill="${p.ink}">${esc(t[0])}</text><text x="42" y="84" font-family='${MONO}' font-size="11" letter-spacing="1.5" fill="${p.ink}" opacity=".75">${esc(t[1]||'')}</text><text x="260" y="64" text-anchor="middle" font-family='${MONO}' font-size="12" fill="${p.ink}" transform="rotate(-90 260 60)" opacity=".7">No. ${100+Math.floor(r()*899)}</text></g>`}});
def('butterfly',{name:'Butterfly clip',w:220,h:170,L:140,role:'pin',only:['y2k'],tags:['butterfly','clip','y2k','glitter','playful'],draw:(sp,U,r,p)=>{
  let g='';for(let i=0;i<140;i++){const x=20+r()*180,y=20+r()*130;g+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(.6+r()*1.2)}" fill="#fff" opacity="${f(.3+r()*.6)}"/>`}
  const W=`M110 85C70 20 20 25 28 70C34 100 80 96 110 85ZM110 85C150 20 200 25 192 70C186 100 140 96 110 85ZM110 88C80 100 52 130 66 150C80 160 102 120 110 92ZM110 88C140 100 168 130 154 150C140 160 118 120 110 92Z`;
  return`<defs>${shadow(U,1.2,1.4,.25)}<clipPath id="${U}c"><path d="${W}"/></clipPath><linearGradient id="${U}w" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${p.light}"/><stop offset="1" stop-color="${p.c1}"/></linearGradient></defs>
  <g filter="url(#${U}sh)"><path d="${W}" fill="url(#${U}w)" opacity=".78"/><g clip-path="url(#${U}c)">${g}</g><path d="${W}" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.4"/><rect x="104" y="40" width="12" height="96" rx="6" fill="${adj(p.c1,0,0,-.2)}"/></g>`}});

/* ---------- what each theme writes on its labels, tickets and notes ---------- */
const TEXT={
 sport:{label:'ATHLETIC DEPT.',ticket:'GAME DAY|SEC 4 · ROW 12',number:'23',patch:'23',rubber:'OFFICIAL · TEAM · 2026 · ',note:'game day',tag:'SS26|TEAM KIT',stamp:'1st',motif:'ball',film:'400   GAME 3   ▸ 14'},
 y2k:{label:'BABY · 2002',ticket:'VIP|2003 WORLD TOUR',note:'so 2000s',tag:'Y2K|BABY TEE',rubber:'2000 · 2001 · 2002 · 2003 · ',patch:'Y2K',stamp:'2003'},
 memory:{label:'ARCHIVE No. 07',ticket:'ADMIT ONE|SUMMER 1998',note:'remember this',rubber:'REMEMBERED · 1998 · ',tag:'KEEPSAKE|No. 07',stamp:'1st',motif:'house',film:'400   12A   ▸ 13'},
 industrial:{label:'LOT 46 · STEEL',ticket:'SHIFT B|GATE 7',number:'07',rubber:'INSPECTED · LOT 46 · ',note:'oxidised',tag:'RAW|LOT 46',stamp:'46'},
 nature:{label:'100% LINEN',ticket:'GARDEN PASS|MAY 2026',note:'pressed in May',rubber:'GROWN · FIELD · MEADOW · ',tag:'BOTANICAL|No. 12',stamp:'1st',motif:'leaf'},
 coastal:{label:'SEA SALT · COTTON',ticket:'FERRY|DECK 2 · SEAT 9',note:'salt & sun',rubber:'HARBOUR · NORTH · ',tag:'RESORT|SS26',stamp:'1st'},
 street:{label:'STREET · 86',ticket:'ALL AGES|DOOR 9',number:'86',rubber:'FRESH · LIMITED · ',note:'on the block',tag:'DROP 03|LIMITED',patch:'86'},
 home:{label:'HOME · 2012',ticket:'OPEN HOUSE|No. 12',note:'first house',rubber:'HOME · SWEET · 2012 · ',tag:'INTERIOR|No. 12',stamp:'1st',motif:'house'}
};
const themeText=themes=>{const o={};(themes||[]).slice().reverse().forEach(t=>Object.assign(o,TEXT[t]||{}));return o};

/* ---------- the API the rest of Muse uses ---------- */
window.DETAIL_KINDS=Object.values(K);
window.detailDims=kind=>{const k=K[kind]||K.tape;return{w:k.w,h:k.h,ar:k.w/k.h,L:k.L,role:k.role}};
window.detailText=themeText;
window.detailSVG=function(spec,size){
  const k=K[spec.detail]||K.tape,U='dt'+uid(),r=rnd(spec.seed||1),p=pal(spec),sp=Object.assign({},spec,{text:Object.assign({},themeText(spec.themes),spec.text||{})});
  if(sp.text.motif&&!sp.motif)sp.motif=sp.text.motif;
  const W=size?size[0]:k.w,H=size?size[1]:k.h;
  return`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${k.w} ${k.h}" ${size?`width="${W}" height="${H}"`:''}>${k.draw(sp,U,r,p)}</svg>`;
};
})();
