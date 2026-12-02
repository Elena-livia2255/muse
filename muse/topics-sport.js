/* =====================================================================
   SPORT topic pack: patterns, backdrops, fabrics and palettes (the cut-out objects live in photos.js).
   Loaded after engine.js and before app.js. It only ADDS to the catalogs and the EXTRA registry defined in engine.js.
   ===================================================================== */
(function(){
'use strict';
const f1=n=>(Math.round(n*100)/100).toString();
const GR=bg=>`<rect width="40" height="40" fill="${bg}" shape-rendering="crispEdges"/>`; /* the tile's ground, drawn without edge smoothing so tiles never show hairline seams */
const starPath=(cx,cy,R,r,rot,pts)=>{pts=pts||5;rot=rot||0;let d='';for(let i=0;i<pts*2;i++){const a=rot+Math.PI*i/pts-Math.PI/2,rr=i%2?r:R;d+=(i?'L':'M')+f1(cx+rr*Math.cos(a))+' '+f1(cy+rr*Math.sin(a))}return d+'Z'};

/* ---------- patterns: the content of one 40 x 40 tile; bg is the ground, c1 the main colour, c2 the accent ---------- */
const PAT={
 /* basketball-jersey eyelet mesh: staggered perforations (a darker shade of the ground, with a lighter rim) over a faint diagonal knit */
 mesh:(s,o)=>{const{bg,c1}=o,hole=rgb2hex(...mixRGB(hex2rgb(bg),[0,0,0],lightOf(bg)>.55?.4:.58)),rim=rgb2hex(...mixRGB(hex2rgb(bg),[255,255,255],lightOf(bg)>.55?.55:.4));let k='',h='',r='';
  for(let x=-40;x<=40;x+=5)k+=`M${x} 0L${x+40} 40M${x+40} 0L${x} 40`;
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){const x0=(j&1?3.75:1.25)+i*5,y0=2.5+j*5;
   for(const ox of[0,-40,40])for(const oy of[0,-40,40]){const x=x0+ox,y=y0+oy;if(x<-3||x>43||y<-3||y>43)continue; /* a copy wherever an eyelet crosses the tile edge, so the tiles join up */
    h+=`<circle cx="${x}" cy="${y}" r="1.5"/>`;r+=`<circle cx="${x}" cy="${y}" r="2.2"/>`}}
  return`${GR(bg)}<path d="${k}" stroke="${c1}" stroke-opacity=".17" stroke-width=".7" fill="none"/><g fill="none" stroke="${rim}" stroke-opacity=".6" stroke-width=".6">${r}</g><g fill="${hole}">${h}</g>`},
 /* track-jacket trim: a wide band, a narrow band and a hairline, then a gap */
 athstripe:(s,o)=>{const{bg,c1,c2}=o;
  return`${GR(bg)}<rect x="6" width="9.5" height="40" fill="${c1}"/><rect x="6" width="1.1" height="40" fill="#fff" opacity=".24"/><rect x="14.4" width="1.1" height="40" fill="#000" opacity=".16"/><rect x="18.5" width="2.8" height="40" fill="${c2}"/><rect x="24.3" width="1.1" height="40" fill="${c1}"/>`},
 /* varsity chevrons: one thick V, a middle V and a hairline V */
 chevron:(s,o)=>{const{bg,c1,c2}=o,v=(y,t)=>`M0 ${y}L20 ${y+12}L40 ${y}V${y+t}L20 ${y+12+t}L0 ${y+t}Z`;
  return`${GR(bg)}<path d="${v(2,7)}" fill="${c1}"/><path d="${v(12,3.2)}" fill="${c2}"/><path d="${v(18.6,1.4)}" fill="${c1}"/><path d="${v(-38,7)} ${v(-28,3.2)} ${v(-21.4,1.4)}" fill="${c1}" opacity="0"/>`},
 /* a court diagram that repeats: key, free-throw circle (solid above, dashed below), hoop, three-point arc */
 courtlines:(s,o)=>{const{bg,c1,c2}=o;
  return`${GR(bg)}<g fill="none" stroke="${c1}" stroke-width="1.15"><rect x="12" y="-1" width="16" height="21"/><path d="M12 20A8 8 0 0 1 28 20"/><path d="M12 20A8 8 0 0 0 28 20" stroke-dasharray="1.8 1.6" stroke="${c2}"/><path d="M3 -2V13A19 19 0 0 0 37 13V-2" stroke="${c2}"/></g><circle cx="20" cy="4.6" r="1.7" fill="none" stroke="${c1}" stroke-width="1"/><path d="M17 1.6H23" stroke="${c1}" stroke-width="1.2"/><path d="M0 40H40" stroke="${c1}" stroke-width="1.15"/><g fill="${c1}" opacity=".9"><rect x="12" y="8" width="1.1" height="1.8"/><rect x="26.9" y="8" width="1.1" height="1.8"/><rect x="12" y="13" width="1.1" height="1.8"/><rect x="26.9" y="13" width="1.1" height="1.8"/></g><g stroke="${c1}" stroke-width="1.15"><path d="M1 38.5V40M39 38.5V40"/></g>`},
 /* LED scoreboard: a 15 x 15 grid of dots with a lit basketball, its seams in the accent colour */
 dotmatrix:(s,o)=>{const{bg,c1,c2}=o,p=40/15;let off='',on1='',on2='';
  for(let j=0;j<15;j++)for(let i=0;i<15;i++){const x=f1(p*(i+.5)),y=f1(p*(j+.5)),dx=i-7,dy=j-7,d=Math.hypot(dx,dy),ball=d<=6.45,
    seam=ball&&(i===7||j===7||Math.abs(Math.hypot(i-7+9.4,dy)-8.6)<.62||Math.abs(Math.hypot(i-7-9.4,dy)-8.6)<.62);
   if(seam)on2+=`<circle cx="${x}" cy="${y}" r="1.02"/>`;else if(ball)on1+=`<circle cx="${x}" cy="${y}" r="1.06"/>`;else off+=`<circle cx="${x}" cy="${y}" r=".78"/>`}
  return`${GR(bg)}<g fill="${c1}" opacity=".17">${off}</g><g fill="${c1}">${on1}</g><g fill="${c2}">${on2}</g>`},
 /* two sizes of stars, scattered */
 stars:(s,o)=>{const{bg,c1,c2}=o;
  return`${GR(bg)}<path d="${starPath(12,13,8.2,3.5,.2)}" fill="${c1}"/><path d="${starPath(31,10,3.6,1.55,-.3)}" fill="${c2}"/><path d="${starPath(30,31,6,2.6,.5)}" fill="${c1}" opacity=".9"/><path d="${starPath(7,33,3,1.3,.1)}" fill="${c2}"/><path d="${starPath(20,26,1.9,.85,0)}" fill="${c2}" opacity=".8"/>`},
 /* repeating jersey numerals */
 numbers:(s,o)=>{const{bg,c1,c2}=o,F=`font-family="Impact,'Arial Black','Haettenschweiler',sans-serif" font-weight="900" font-size="17"`,t=(x,y,n,c)=>`<text x="${x}" y="${y}" ${F} fill="${c}">${n}</text>`;
  return`${GR(bg)}${t(1,17,'23',c1)}${t(21,17,'07',c2)}${t(11,37,'07',c2)}${t(31,37,'23',c1)}${t(-9,37,'23',c1)}`},
 /* racing chequerboard with a little cloth sheen */
 checkers:(s,o)=>{const{bg,c1}=o;let q='';
  for(let j=0;j<4;j++)for(let i=0;i<4;i++)if((i+j)&1)q+=`<rect x="${i*10}" y="${j*10}" width="10" height="10"/>`;
  return`${GR(bg)}<g fill="${c1}">${q}</g><path d="M-4 44L44 -4" stroke="#fff" stroke-opacity=".08" stroke-width="16"/><path d="M-4 24L24 -4" stroke="#000" stroke-opacity=".06" stroke-width="8"/>`}
};
Object.assign(EXTRA.pattern,PAT);
PATTERNS.push(
 {id:'mesh',name:'Athletic mesh',tags:['sport','mesh','knit','energetic','urban','modern']},
 {id:'athstripe',name:'Track-jacket bands',tags:['sport','stripes','retro','bold','energetic','urban']},
 {id:'chevron',name:'Varsity chevrons',tags:['sport','chevron','retro','bold','preppy','pop']},
 {id:'courtlines',name:'Court markings',tags:['sport','geometric','modern','bold','urban','editorial']},
 {id:'dotmatrix',name:'Scoreboard dots',tags:['sport','dots','modern','energetic','bold','urban']},
 {id:'stars',name:'Team stars',tags:['sport','stars','pop','playful','retro','bold']},
 {id:'numbers',name:'Jersey numbers',tags:['sport','numbers','bold','retro','pop','urban']},
 {id:'checkers',name:'Racing check',tags:['sport','checker','bold','retro','pop','energetic']}
);


/* ---------- backdrops: the inner SVG of a 1200 x 800 canvas; colours come from EXTRA.bgColors (picked from the board) ---------- */
const vig=(U,W,H,a)=>`<defs><radialGradient id="${U}v" cx=".5" cy=".5" r=".78"><stop offset=".52" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${a}"/></radialGradient></defs><rect width="${W}" height="${H}" fill="url(#${U}v)"/>`;
const blurF=(U,id,n)=>`<filter id="${U}${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const BG={
 /* hardwood court seen from above: boards with butt joints, the key painted in a team colour, free-throw circle, three-point line, gloss */
 court:(s,o)=>{const{U,c,W,H}=o,wood=c[0],paint=c[1],line=c[2],dk=rgb2hex(...mixRGB(hex2rgb(wood),[38,18,6],.5)),r=mulberry(11);let pl='';
  for(let px=0;px<W;px+=24){let y=-r()*220;while(y<H){const len=150+r()*250,t=(r()-.5)*.15;pl+=`<rect x="${px}" y="${f1(y)}" width="24" height="${f1(len)}" fill="${adj(wood,(r()-.5)*5,(r()-.5)*.05,t)}"/><rect x="${px}" y="${f1(y)}" width="24" height="1.8" fill="${dk}" opacity=".5"/>`;y+=len}
   pl+=`<rect x="${px}" width="1.3" height="${H}" fill="${dk}" opacity=".42"/>`}
  const L=`fill="none" stroke="${line}" stroke-width="7"`,blocks=[648,578,508,438].map(y=>`<rect x="418" y="${y}" width="17" height="9"/><rect x="765" y="${y}" width="17" height="9"/>`).join('');
  return`<defs>${noiseF(U,'g','.55 .012',3,.9,3)}${noiseF(U,'w','.03 .5',2,.9,8,'1 1 1')}<linearGradient id="${U}s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".30"/><stop offset=".45" stop-color="#fff" stop-opacity=".04"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><radialGradient id="${U}r" cx=".3" cy=".18" r=".42"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="${wood}"/>${pl}<rect width="${W}" height="${H}" filter="url(#${U}g)" opacity=".22"/><rect width="${W}" height="${H}" filter="url(#${U}w)" opacity=".06"/>
<path d="M0 0H${W}V${H}H0Z M135 -10H1065V752H135Z" fill="#000" fill-rule="evenodd" opacity=".13"/>
<rect x="435" y="312" width="330" height="440" fill="${paint}" opacity=".86"/>
<g ${L} opacity=".95"><path d="M135 -10V752H1065V-10"/><rect x="435" y="312" width="330" height="440"/><path d="M475 312A125 125 0 0 1 725 312"/><path d="M475 312A125 125 0 0 0 725 312" stroke-dasharray="20 15"/><path d="M191 752V574A418 418 0 0 1 1009 574V752"/><path d="M524 653A76 76 0 0 1 676 653"/><path d="M552 686H648M600 686V667"/><circle cx="600" cy="653" r="15"/></g>
<g fill="${line}" opacity=".95">${blocks}</g>
<rect width="${W}" height="${H}" filter="url(#${U}g)" opacity=".12"/><rect width="${W}" height="${H}" fill="url(#${U}s)"/><rect width="${W}" height="${H}" fill="url(#${U}r)"/>${vig(U,W,H,.4)}`},
 /* street concrete: mottled slab with expansion joints, hairline cracks, stains and a faded painted line */
 concrete:(s,o)=>{const{U,c,W,H}=o,base=c[0],dk=c[1],acc=c[2],r=mulberry(5);let cr='';
  const crack=(x,y,a,n,w)=>{let d=`M${f1(x)} ${f1(y)}`;for(let i=0;i<n;i++){a+=(r()-.5)*.95;const l=12+r()*26;x+=Math.cos(a)*l;y+=Math.sin(a)*l;d+=`L${f1(x)} ${f1(y)}`;if(r()<.17&&w>.8){const br=crack(x,y,a+(r()<.5?.75:-.75),Math.floor(n*.45),w*.6);cr+=br}}return`<path d="${d}" fill="none" stroke="${dk}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`};
  const c1=crack(210,-10,1.35,34,2.3);cr+=c1;const c2=crack(960,820,-1.7,26,1.9);cr+=c2;
  return`<defs>${noiseF(U,'m','.006',3,1,7)}${noiseF(U,'n','.04',3,.9,3)}${noiseF(U,'q','.05',3,.9,9,'1 1 1')}${noiseF(U,'s','.9',1,1,5)}${noiseF(U,'t','.8',1,1,2,'1 1 1')}${blurF(U,'b',22)}<filter id="${U}k" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".05" numOctaves="3" seed="4"/><feDisplacementMap in="SourceGraphic" scale="9"/></filter></defs>
<rect width="${W}" height="${H}" fill="${base}"/><rect width="${W}" height="${H}" filter="url(#${U}m)" opacity=".42"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".2"/><rect width="${W}" height="${H}" filter="url(#${U}q)" opacity=".16"/>
<g filter="url(#${U}b)" fill="${dk}" opacity=".3"><ellipse cx="300" cy="640" rx="170" ry="70"/><ellipse cx="880" cy="250" rx="130" ry="90"/><ellipse cx="1010" cy="620" rx="90" ry="50"/></g>
<path d="M-30 585L1230 520" stroke="${acc}" stroke-width="15" opacity=".5" filter="url(#${U}k)"/><path d="M-30 598L1230 533" stroke="#fff" stroke-width="2" opacity=".08"/>
<g stroke="${dk}" stroke-width="5" opacity=".55"><path d="M0 410H1200"/><path d="M380 0V410"/><path d="M830 410V800"/></g><g stroke="#fff" stroke-width="1.6" opacity=".16"><path d="M0 414H1200"/><path d="M384 0V410"/><path d="M834 410V800"/></g>${cr}
<rect width="${W}" height="${H}" filter="url(#${U}s)" opacity=".24"/><rect width="${W}" height="${H}" filter="url(#${U}t)" opacity=".14"/>${vig(U,W,H,.3)}`},
 /* floodlit stadium at night: dark gradient, four banks of floodlights with halos and beams, a stand full of camera flashes */
 stadium:(s,o)=>{const{U,c,W,H}=o,top=c[0],glow=c[1],lite=c[2],r=mulberry(9),banks=[[230,150],[520,100],[820,100],[1100,155]];
  const beam=(x,y)=>`<polygon points="${x-18},${y+10} ${x+18},${y+10} ${x+300},${H} ${x-260},${H}" fill="url(#${U}l)" opacity=".5"/>`,
   lamps=(x,y)=>{let b='';for(let j=0;j<3;j++)for(let i=0;i<4;i++)b+=`<circle cx="${f1(x+(i-1.5)*32)}" cy="${f1(y+(j-1)*28)}" r="12.5" fill="${lite}"/>`;return b};
  let dots='',bok='',i;for(i=0;i<190;i++){const x=r()*W,y=560+r()*190,k=r();dots+=`<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(.9+r()*1.9)}" fill="${k<.55?lite:glow}" opacity="${f1(.25+r()*.65)}"/>`}
  for(i=0;i<16;i++)bok+=`<circle cx="${f1(r()*W)}" cy="${f1(220+r()*300)}" r="${f1(8+r()*26)}" fill="${r()<.6?lite:glow}" opacity="${f1(.05+r()*.12)}"/>`;
  return`<defs><linearGradient id="${U}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".6" stop-color="${rgb2hex(...mixRGB(hex2rgb(top),hex2rgb(glow),.22))}"/><stop offset="1" stop-color="${top}"/></linearGradient><linearGradient id="${U}l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lite}" stop-opacity=".42"/><stop offset="1" stop-color="${lite}" stop-opacity="0"/></linearGradient><radialGradient id="${U}h" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="${lite}" stop-opacity=".7"/><stop offset=".35" stop-color="${glow}" stop-opacity=".25"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></radialGradient><linearGradient id="${U}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${glow}" stop-opacity="0"/><stop offset="1" stop-color="${glow}" stop-opacity=".5"/></linearGradient>${blurF(U,'b4',4)}${blurF(U,'b10',10)}${blurF(U,'b1',1.4)}${noiseF(U,'n','.8',2,1,2,'1 1 1')}</defs>
<rect width="${W}" height="${H}" fill="url(#${U}a)"/>
<g filter="url(#${U}b10)">${banks.map(b=>beam(b[0],b[1])).join('')}</g>
<g>${banks.map(b=>`<circle cx="${b[0]}" cy="${b[1]}" r="150" fill="url(#${U}h)"/>`).join('')}</g>
<g filter="url(#${U}b1)">${banks.map(b=>lamps(b[0],b[1])).join('')}</g>
<g filter="url(#${U}b4)">${bok}</g>
<path d="M0 540L0 ${H}H${W}V540L1080 548 940 536 800 552 640 538 500 550 330 536 170 550Z" fill="#05070c" opacity=".92"/>
<g filter="url(#${U}b1)">${dots}</g><rect y="680" width="${W}" height="120" fill="url(#${U}p)"/>
<rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".05"/>${vig(U,W,H,.5)}`},
 /* chain-link fence in front of a hazy sky, with a second out-of-focus fence behind it */
 fence:(s,o)=>{const{U,c,W,H}=o,top=c[0],bot=c[1],wire=c[2],hi=c[3];
  const lat=(id,n,sw,col)=>`<pattern id="${U}${id}" width="${n}" height="${n}" patternUnits="userSpaceOnUse"><path d="M0 ${n/2}L${n/2} 0L${n} ${n/2}L${n/2} ${n}Z" fill="none" stroke="${col}" stroke-width="${sw}" stroke-linejoin="round"/></pattern>`;
  return`<defs><linearGradient id="${U}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient><radialGradient id="${U}r" cx=".74" cy=".8" r=".55"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><linearGradient id="${U}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset=".35" stop-color="${wire}"/><stop offset="1" stop-color="${adj(wire,0,0,-.12)}"/></linearGradient>${blurF(U,'b3',3)}${blurF(U,'b30',28)}${lat('f',34,2.6,wire)}${lat('h',34,.9,hi)}${lat('g',70,3.2,wire)}${noiseF(U,'n','.8',2,1,2,'1 1 1')}</defs>
<rect width="${W}" height="${H}" fill="url(#${U}a)"/><rect width="${W}" height="${H}" fill="url(#${U}r)"/>
<g filter="url(#${U}b30)" fill="#fff" opacity=".34"><ellipse cx="260" cy="190" rx="230" ry="46"/><ellipse cx="860" cy="120" rx="260" ry="40"/><ellipse cx="1040" cy="380" rx="200" ry="34"/></g>
<g filter="url(#${U}b3)" opacity=".42" transform="translate(20 14) rotate(-3 600 400)"><rect x="-80" y="-80" width="1360" height="960" fill="url(#${U}g)"/></g>
<rect width="${W}" height="${H}" fill="url(#${U}f)" transform="translate(2 3)" opacity=".28"/><rect width="${W}" height="${H}" fill="url(#${U}f)"/><rect width="${W}" height="${H}" fill="url(#${U}h)" transform="translate(-1 -1.4)" opacity=".7"/>
<rect x="-10" y="-8" width="${W+20}" height="64" fill="url(#${U}t)"/><rect x="-10" y="50" width="${W+20}" height="8" fill="#000" opacity=".25"/><rect x="-10" y="10" width="${W+20}" height="3" fill="#fff" opacity=".35"/>
<rect x="40" y="40" width="30" height="${H}" fill="url(#${U}t)" opacity=".92"/><rect x="${W-80}" y="40" width="30" height="${H}" fill="url(#${U}t)" opacity=".92"/>
<rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".05"/>${vig(U,W,H,.28)}`},
 /* urban brick wall in running bond, every brick a little different, with weathering streaks */
 brick:(s,o)=>{const{U,c,W,H}=o,brick=c[0],mortar=c[1],stain=c[2],r=mulberry(21),bw=78,bh=28,m=4;let b='',tp='',bt='';
  for(let row=0,y=0;y<H+bh;row++,y+=bh+m){const off=(row&1)?-(bw+m)/2:0;for(let x=off;x<W;x+=bw+m){const dl=(r()-.5)*.13+(r()<.07?-.1:0),dh=(r()-.5)*11,ds=(r()-.5)*.1;
    b+=`<rect x="${f1(x)}" y="${y}" width="${bw}" height="${bh}" rx="2" fill="${adj(brick,dh,ds,dl)}"/>`;tp+=`M${f1(x+2)} ${y+1}h${bw-4}`;bt+=`M${f1(x+2)} ${y+bh-1}h${bw-4}`;
    if(r()<.12)b+=`<path d="M${f1(x+r()*bw*.7)} ${y+bh} l${f1(10+r()*14)} 0 l-4 -${f1(4+r()*7)}z" fill="${mortar}" opacity=".5"/>`}}
  return`<defs>${noiseF(U,'n','.5 .9',3,1,4)}${noiseF(U,'q','.02 .06',3,.9,6,'1 1 1')}${noiseF(U,'s','.9',1,1,3)}${blurF(U,'b',7)}<linearGradient id="${U}d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${stain}" stop-opacity=".5"/><stop offset="1" stop-color="${stain}" stop-opacity="0"/></linearGradient></defs>
<rect width="${W}" height="${H}" fill="${mortar}"/>${b}<path d="${tp}" stroke="#fff" stroke-opacity=".14" stroke-width="1.6" fill="none"/><path d="${bt}" stroke="#000" stroke-opacity=".2" stroke-width="2" fill="none"/>
<rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".26"/><rect width="${W}" height="${H}" filter="url(#${U}q)" opacity=".12"/>
<g filter="url(#${U}b)"><rect x="170" width="48" height="520" fill="url(#${U}d)"/><rect x="560" width="64" height="360" fill="url(#${U}d)"/><rect x="960" width="40" height="640" fill="url(#${U}d)"/></g>
<rect width="${W}" height="${H}" filter="url(#${U}s)" opacity=".18"/>${vig(U,W,H,.36)}`},
 /* a pitch with mown stripes, white chalk lines (a penalty box and its arc) and a spotlight vignette */
 turf:(s,o)=>{const{U,c,W,H}=o,dk=c[0],lt=c[1],line=c[2];let st='';
  for(let x=0;x<W;x+=100)st+=`<rect x="${x}" width="100" height="${H}" fill="${(x/100)&1?lt:dk}"/>`+(((x/100)&1)?'':`<rect x="${x}" width="100" height="${H}" fill="url(#${U}e)"/>`);
  return`<defs>${noiseF(U,'g','.9 .85',2,1,3)}${noiseF(U,'h','.05 .4',3,.9,6,'1 1 1')}${noiseF(U,'m','.012',3,.9,2)}<linearGradient id="${U}e" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".07"/><stop offset=".5" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".07"/></linearGradient><filter id="${U}k" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence baseFrequency=".11" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4"/><feGaussianBlur stdDeviation=".6"/></filter><radialGradient id="${U}s" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="${dk}"/>${st}<rect width="${W}" height="${H}" filter="url(#${U}m)" opacity=".2"/>
<g fill="none" stroke="${line}" stroke-width="9" opacity=".92" filter="url(#${U}k)"><path d="M118 -20V${H+20}"/><path d="M118 230H420V570H118"/><path d="M118 340H228V460H118"/><path d="M420 316A112 112 0 0 1 420 484"/></g><circle cx="338" cy="400" r="9" fill="${line}" opacity=".9" filter="url(#${U}k)"/>
<rect width="${W}" height="${H}" filter="url(#${U}g)" opacity=".34"/><rect width="${W}" height="${H}" filter="url(#${U}h)" opacity=".1"/><rect width="${W}" height="${H}" fill="url(#${U}s)"/>${vig(U,W,H,.42)}`}
};
Object.assign(EXTRA.bg,BG);
const satSort=mid=>mid.slice().sort((a,b)=>toHSL(b)[1]-toHSL(a)[1]);
const teamHue=(mid,r)=>{const sc=satSort(mid)[0];return toHSL(sc)[1]>.22?sc:hsl(pick([6,215,28],r),.62,.4)};
Object.assign(EXTRA.bgColors,{
 court:(prof,r,o)=>{const wood=rgb2hex(...mixRGB(hex2rgb('#C48B4E'),hex2rgb(pick(o.mid,r)),.14)),t=teamHue(o.mid,r);return[wood,adj(t,0,.04,clamp(.4-lightOf(t),-.14,.12)),lightOf(o.light)>.78?adj(o.light,0,-.1,.04):'#F4EFE4']},
 concrete:(prof,r,o)=>{const base=rgb2hex(...mixRGB([156,156,152],hex2rgb(pick(o.mid,r)),.12)),t=teamHue(o.mid,r);return[base,adj(base,0,0,-.22),lightOf(t)>.7?'#EDEBE4':t]},
 stadium:(prof,r,o)=>{const t=teamHue(o.mid,r),h=toHSL(t)[0];return[hsl(h,.35,.07),hsl(h,.62,.5),'#FFF3DA']},
 fence:(prof,r,o)=>{const t=teamHue(o.mid,r),wire=adj(o.dark,0,-.08,clamp(.3-lightOf(o.dark),-.1,.18));return[adj(t,0,-.12,clamp(.6-lightOf(t),-.05,.3)),adj(o.light,0,-.12,.05),wire,adj(wire,0,-.05,.4)]},
 brick:(prof,r,o)=>[rgb2hex(...mixRGB([160,80,60],hex2rgb(pick(o.mid,r)),.2)),rgb2hex(...mixRGB([198,193,184],hex2rgb(o.light),.15)),'#3a2a24'],
 turf:(prof,r,o)=>{const g=rgb2hex(...mixRGB([44,122,58],hex2rgb(pick(o.mid,r)),.1));return[g,adj(g,0,.02,.055),'#F6F6F0']}
});
BG_KINDS.push(
 {id:'court',name:'Hardwood court',tags:['sport','wood','warm','bold','energetic','urban']},
 {id:'concrete',name:'Street concrete',tags:['sport','urban','industrial','modern','bold','moody']},
 {id:'stadium',name:'Floodlit stadium',tags:['sport','moody','bold','energetic','urban','luxurious']},
 {id:'fence',name:'Chain-link sky',tags:['sport','urban','industrial','fresh','summer','modern']},
 {id:'brick',name:'Urban brick wall',tags:['sport','urban','industrial','retro','rustic','warm']},
 {id:'turf',name:'Mown pitch',tags:['sport','nature','fresh','energetic','summer','bold']}
);


/* ---------- fabrics: same recipe as engine.js (fill the height map hgt, the colours R G B and the sheen mask Sp; the engine lights it) ---------- */
const hexNear=(x,y,px)=>{const py=px*.8660254,j0=Math.floor(y/py);let best=1e9,bi=0,bj=0;
 for(let j=j0-1;j<=j0+2;j++){const off=(j&1)?px/2:0,i=Math.round((x-off)/px),d=Math.hypot(x-(i*px+off),y-j*py);if(d<best){best=d;bi=i;bj=j}}
 return[best,bi,bj]};
const sstep=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
Object.assign(FABGEN,{
 /* basketball-jersey mesh: a fine two-way knit pierced by a staggered lattice of eyelets, each with a raised rim */
 athmesh:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,px=8.6*s,under=mixRGB(c.d,[0,0,0],.62);
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,h=hexNear(x,y,px),d=h[0]/px,hole=1-sstep(.2,.27,d),rim=sstep(.2,.3,d)*(1-sstep(.3,.42,d)),
    tw=Math.sin((x+y)/(1.7*s)*Math.PI)*Math.sin((x-y)/(1.7*s)*Math.PI),thr=.9+.07*tw+.06*(n(x*.8,y*.8)-.5),
    base=mixRGB(c.b,c.l,.18+.16*rim+.1*tw),col=mixRGB(base,under,hole);
   hgt[k]=(1-hole)*(1.4*s+rim*1.7*s+tw*.35*s)-hole*1.2*s;const t=thr*(1-.12*hole);R[k]=col[0]*t;G[k]=col[1]*t;B[k]=col[2]*t;Sp[k]=hole>.5?0:.07}},
 /* nylon tricot: tight vertical wales of V stitches, very glossy, drifting into long satin folds */
 tricot:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,pw=3.3*s,ph=2.8*s;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x+(n(y/(60*s),2.1)-.5)*1.2*s)/pw,fu=u-Math.floor(u),v=y/ph+Math.abs(fu-.5)*1.15,tri=1-Math.abs(2*(v-Math.floor(v))-1),ridge=Math.pow(Math.sin(Math.PI*fu),.55),k=y*W+x,
    fold=fbm(n,(x*.35+y*.15)/(70*s)+4,(y*.9-x*.1)/(130*s)+2,3),t=.8+.2*tri*ridge+(n(x*.7,y*.7)-.5)*.06,col=mixRGB(c.b,c.l,.16*tri);hgt[k]=(tri*.7+.3)*ridge*2.2*s+fold*40*s;R[k]=col[0]*t;G[k]=col[1]*t;B[k]=col[2]*t;Sp[k]=.85+.15*ridge}},
 /* fleece: dense soft pile, clumped, with fine fibres catching the light */
 fleece:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,f=fbm(n,x/(1.3*s)+3,y/(1.3*s)+8,3),cl=fbm(n,x/(10*s)+1,y/(10*s)+5,3),al=.88+.24*f+.1*(cl-.5);hgt[k]=(f-.5)*1.6*s+(cl-.5)*1.3*s;const col=mixRGB(c.b,c.l,.2+.2*cl);R[k]=col[0]*al;G[k]=col[1]*al;B[k]=col[2]*al;Sp[k]=.02}
  for(let q=0,N=W*H/(7*s*s);q<N;q++){const x0=r()*W,y0=r()*H,a=r()*6.283,len=(1.6+r()*3.4)*s,ca=Math.cos(a),sa=Math.sin(a),lt=r()<.55?1.1:.92;
   for(let t=0;t<len;t++){const xx=Math.round(x0+ca*t),yy=Math.round(y0+sa*t);if(xx>=0&&xx<W&&yy>=0&&yy<H){const k=yy*W+xx;hgt[k]+=.3*s;R[k]*=lt;G[k]*=lt;B[k]*=lt}}}},
 /* piqué: a honeycomb of small raised cells knitted in fine thread, as on a polo shirt */
 pique:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,px=7.4*s;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,h=hexNear(x,y,px),d=h[0]/px,dome=1-sstep(.12,.55,d),thr=.5+.5*Math.sin(x/(1.15*s)*Math.PI)*Math.sin(y/(1.15*s)*Math.PI),
    t=.76+.24*dome+.07*thr+(n(x*.8,y*.8)-.5)*.08;hgt[k]=dome*2.2*s+thr*.5*s;const col=mixRGB(c.b,c.l,.14*dome);R[k]=col[0]*t;G[k]=col[1]*t;B[k]=col[2]*t;Sp[k]=.05}}
});
Object.assign(FABSTYLE,{
 athmesh:{rel:1.25,spec:.06,shin:8,ao:.9,fold:.6},
 tricot:{rel:.9,spec:.72,shin:10,ao:.2,fold:.25},
 fleece:{rel:.6,spec:.02,shin:6,ao:1,fold:.6,rim:.55},
 pique:{rel:.95,spec:.02,shin:8,ao:.7,fold:.6}
});
FABRICS.push(
 {id:'athmesh',name:'athletic mesh',tags:['sport','mesh','knit','energetic','urban','modern']},
 {id:'tricot',name:'tricot track fabric',tags:['sport','nylon','shiny','retro','bold','urban']},
 {id:'fleece',name:'fleece',tags:['sport','fleece','cosy','warm','knit','urban']},
 {id:'pique',name:'piqué knit',tags:['sport','cotton','preppy','modern','fresh','summer']}
);

/* ---------- palettes: fixed team-style colour sets (they ignore the board) ---------- */
PAL_RECIPES.push(
 {id:'team-redblue',name:'Team red & blue',tags:['sport','bold','energetic','pop','retro'],f:()=>['#C8102E','#0A2A66','#FFFFFF','#E5E7EA']},
 {id:'varsity',name:'Varsity',tags:['sport','preppy','retro','bold','vintage'],f:()=>['#7B1E2B','#F2B705','#F4EBD0','#14213D']},
 {id:'streetball',name:'Streetball',tags:['sport','urban','bold','energetic','modern'],f:()=>['#F26B21','#151515','#8D9196','#F2F2F0']},
 {id:'retro-sport',name:'Retro sport',tags:['sport','retro','pop','playful','energetic'],f:()=>['#1B998B','#F7567C','#FFC857','#1B263B']},
 {id:'black-gold',name:'Black & gold',tags:['sport','luxurious','bold','moody','modern'],f:()=>['#0B0B0B','#D4AF37','#F5F0E6','#B3202A']}
);

TOPICS.sport={label:'Sport',tag:'sport',blurb:'Jerseys, balls, trainers, trophies, badges, court and stadium backdrops, mesh and stripes.',
  /* words that suggest the page is about sport: a * word counts double; three points switch the topic on. Matched at the start of a word, so "jersey" finds "jerseys". */
  words:['*sport','*athlet','*basketball','*football','*soccer','*baseball','*hockey','*tennis','*rugby','*boxing','*jersey','*nba','*nfl','*nhl','*mlb','*fifa','*olympic','*stadium','*varsity','*letterman','*hoops','*workout','*tracksuit','*sportswear','*activewear','*athleisure','*champion','*trophy','*all.?star',
         'team','court','trainer','sneaker','kicks','gym','fitness','runner','running','marathon','coach','league','dunk','fan\\b'],
  copy:{object:{title:'Sport objects',sub:'Jerseys, balls, trainers, trophies and badges to layer over your images.'},fabric:{title:'Sportswear fabrics',sub:'Mesh, tricot, fleece and piqué swatches in your colours.'},pattern:{title:'Sport prints',sub:'Stripes, chevrons, numbers, court lines and stars.'},backdrop:{title:'Courts & terraces',sub:'Backdrops for a sporting page: court, stadium, fence, brick and turf.'},palette:{title:'Team colours',sub:'Kit and court palettes, mixed with colours drawn from your images.'}},
  fabrics:['athmesh','tricot','fleece','pique'],patterns:['mesh','athstripe','chevron','courtlines','dotmatrix','stars','numbers','checkers'],backdrops:['court','concrete','stadium','fence','brick','turf'],palettes:['team-redblue','varsity','streetball','retro-sport','black-gold'],objects:[]};
/* the Sport objects are illustrations stored in photos.js (their obj ids start with sp-): register them as families and list them, most useful first */
(function(){
  const have=(typeof PHOTOS!=='undefined'&&PHOTOS.objects||[]).filter(p=>/^sp-/.test(p.obj));
  have.forEach(p=>{if(!OBJECTS.some(o=>o.id===p.obj))OBJECTS.push({id:p.obj,name:p.name,tags:p.tags||['sport']})});
  const first=['sp-jersey-vest','sp-basketball','sp-sneaker-high','sp-cap','sp-trophy','sp-jersey-mesh','sp-shorts','sp-letterman','sp-badge-round','sp-sneaker-low','sp-medal','sp-hoop','sp-badge-shield','sp-pennant','sp-numeral-23','sp-football-shirt','sp-stopwatch','sp-whistle','sp-football','sp-boxing-glove','sp-tennis-racket'];
  const ids=have.map(p=>p.obj);TOPICS.sport.objects=first.filter(i=>ids.includes(i)).concat(ids.filter(i=>!first.includes(i)));
})();
})();
