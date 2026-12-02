'use strict';
/* =====================================================================
   MUSE APP — host simulation, board, history, analysis, suggestions, UI
   ===================================================================== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const KEY='muse.proto.v1';

/* ---------- constants ---------- */
const HOSTS={
 indesign:{name:'Adobe InDesign',badge:'Id',menu:['File','Edit','Layout','Type','Object','View','Window','Plugins'],doc:'Untitled-1 · Spread 1 · A4 landscape',ext:'Runs as a UXP plugin panel'},
 canva:{name:'Canva',badge:'Cv',menu:['File','Resize','Edit','Share','Apps'],doc:'Untitled design · Presentation (16:9)',ext:'Runs as a Canva Apps SDK app'},
 powerpoint:{name:'PowerPoint',badge:'Pp',menu:['File','Home','Insert','Design','Transitions','View','Add-ins'],doc:'Presentation1 · Slide 1 of 1',ext:'Runs as an Office Add-in task pane'},
 figma:{name:'Figma',badge:'Fg',menu:['File','Edit','View','Object','Vector','Text','Plugins'],doc:'Moodboard · Page 1',ext:'Runs as a Figma plugin (UI iframe)'},
 web:{name:'Any web tool',badge:'◎',menu:['File','Edit','View','Insert','Extensions'],doc:'Browser tab · web design tool',ext:'Runs as a browser extension side panel'}
};
const TABS=[{id:'insights',g:'✦',l:'Insights'},{id:'fabric',g:'✂',l:'Fabrics'},{id:'palette',g:'◍',l:'Colours'},{id:'object',g:'❖',l:'Objects'},{id:'detail',g:'✿',l:'Details'},{id:'picture',g:'▣',l:'Pictures'},{id:'pattern',g:'❃',l:'Patterns'},{id:'backdrop',g:'▤',l:'Backdrops'},{id:'layouts',g:'⊞',l:'Layouts'},{id:'export',g:'↧',l:'Export'},{id:'refs',g:'❝',l:'References'},{id:'me',g:'☺',l:'Me'}];
const KINDS=['fabric','palette','object','detail','picture','pattern','backdrop'];
const KIND_META={
 fabric:{title:'Fabrics',noun:'fabric',sub:'Pinked-edge swatches matched to your references.'},
 palette:{title:'Colours',noun:'palette',sub:'Strips of 3–4 colours drawn from your references. Click any colour to edit it.'},
 object:{title:'Objects',noun:'object',sub:'Cut-out props with no background — layer them over your images.'},
 detail:{title:'Details',noun:'detail',sub:'Finishing touches drawn in your page’s colours and theme: tape, torn paper, labels, stamps, stitching, pins and clips.'},
 picture:{title:'Pictures',noun:'picture',sub:'Free-to-use photos related to what is on your board, credited in References.'},
 pattern:{title:'Patterns',noun:'pattern',sub:'Motifs and repeats generated from your board’s own components.'},
 backdrop:{title:'Backdrops',noun:'backdrop',sub:'Page backgrounds that sit behind everything. Applies to the page only.'}
};
const WT={image:3,picture:2,fabric:1,pattern:1,palette:1,object:.7};
const SAMPLE_SETS=[
 {id:'coastal',name:'Coastal calm',sub:'Interior design · 4 images',pal:['#E9DFC9','#8FB3C2','#2F4A5A','#C98B6B','#F7F3EA'],photos:['window-1','dunes-2','sea-1','studio-1'],imgs:[['window',1],['dunes',2],['textile',3],['studio',4]]},
 {id:'autumn',name:'Autumn tailoring',sub:'Fashion · 4 images',pal:['#F1E6D0','#D4A03C','#B4572B','#6B6B3A','#4A2A3A'],photos:['wardrobe-1','fashion-1','forest-1','fashion-3'],imgs:[['wardrobe',5],['forest',6],['city',7],['textile',8]]},
 {id:'botanical',name:'Botanical label',sub:'Fashion branding · 4 images',pal:['#F7F1E3','#F2C6C0','#9DB38F','#2F5D46','#2B2B2B'],photos:['floral-1','forest-3','studio-4','textile-1'],imgs:[['floral',9],['forest',10],['studio',11],['abstract',12]]},
 {id:'weave',name:'Woven colourways',sub:'Textiles · 4 images',pal:['#F2EAD8','#C8A24A','#B4472B','#2B3F6B','#6B7B4A'],photos:['weave-1','weave-2','weave-3','textile-1'],imgs:[['weave',16],['weave',17],['floral',18],['forest',19]]},
 {id:'pop',name:'Pop campaign',sub:'Communication design · 3 images',pal:['#FFF4E0','#FFD23F','#FF5A4E','#2E5BFF','#14142B'],photos:['abstract-1','poster-1','city-3','abstract-3'],imgs:[['abstract',13],['city',14],['studio',15]]}
];

/* ---------- state ---------- */
const newProject=name=>({id:uid(),name,elements:[],bg:null,vibe:'',industry:'auto',ref:'originals',topics:{on:[],off:[]},prefs:{learn:true,tags:{},hidden:[]}});
const LEGACY_IND={branding:'fbranding',packaging:'fbranding',promo:'comms',graphic:'comms',art:'comms',events:'fashion'};
function loadState(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.projects&&s.projects.length){s.projects.forEach(p=>{const d=INDUSTRIES[p.industry];if(p.industry!=='auto'&&!(d&&!d.hidden))p.industry=LEGACY_IND[p.industry]||'auto';if(!p.topics)p.topics={on:[],off:[]}});return s}}catch(e){}return null}
function defaultState(){const a=newProject('Coastal living — interiors'),b=newProject('Spring capsule — fashion');return{projects:[a,b],cur:a.id,host:'indesign',panel:true,seeded:false}}
let S=loadState()||defaultState();
let sel=new Set(),sugg={},stale=false,tab='insights',pending=null,preview=null,lastShuffle=null,flashId=null,lastSig='',scale=1,animT=0,curInd='general';
const hist={},layoutSeeds={},nodes=new Map();
const cur=()=>S.projects.find(p=>p.id===S.cur);
const byId=id=>cur().elements.find(e=>e.id===id);
let saveT,storageWarned=false;function save(){clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){if(!storageWarned){storageWarned=true;toast('Your browser is blocking or has filled its storage, so changes won’t be remembered after you leave.')}}},250)}

/* ---------- small UI helpers ---------- */
function toast(msg){const box=$('#toasts');while(box.children.length>=2)box.firstChild.remove();const t=document.createElement('div');t.className='toast';t.textContent=msg;$('#toasts').append(t);setTimeout(()=>t.remove(),3200)}
function modal({title,body='',buttons}){
  $('#mTitle').textContent=title;$('#mBody').innerHTML=body;const bx=$('#modal .mbtns');bx.innerHTML='';
  const close=()=>$('#modal').hidden=true;
  buttons.forEach(b=>{const el=document.createElement('button');el.textContent=b.label;el.className=b.cls||'';if(b.disabled)el.disabled=true;el.onclick=()=>{if(!b.fn||b.fn($('#mBody'))!==false)close()};bx.append(el)});
  $('#modal').hidden=false;const i=$('#mBody input');if(i){i.focus();i.select()}
}
const confirmBox=(title,msg,label,fn)=>modal({title,body:`<p>${msg}</p>`,buttons:[{label:'Cancel'},{label,cls:'dng',fn}]});

/* ---------- history ---------- */
const snap=()=>{const P=cur();return JSON.stringify({e:P.elements,bg:P.bg})};
const H=()=>hist[S.cur]||(hist[S.cur]={u:[],r:[]});
function restore(str){const P=cur(),o=JSON.parse(str);P.elements=o.e;P.bg=o.bg;sel=new Set([...sel].filter(id=>P.elements.some(e=>e.id===id)))}
function pushUndo(before){const h=H();h.u.push(before);if(h.u.length>80)h.u.shift();h.r=[]}
function mutate(fn){const before=snap();fn();if(snap()!==before)pushUndo(before);afterChange()}
function undo(){const h=H();if(preview){cancelPreview();return}if(!h.u.length)return;h.r.push(snap());restore(h.u.pop());afterChange()}
function redo(){const h=H();if(!h.r.length)return;h.u.push(snap());restore(h.r.pop());afterChange()}
function afterChange(){rcDockSync();renderBoard();renderSelBar();updateButtons();maybeRefresh();save();if(tab==='export'||tab==='refs')renderTab(true)}

/* ---------- colour / image analysis  >>> MODEL SEAM (vision) ---------- */
function kmeans(px,k=5,it=8){
  const cs=[];const step=Math.max(1,Math.floor(px.length/k));for(let i=0;i<k;i++)cs.push(px[Math.min(px.length-1,i*step)].slice());
  const asg=new Array(px.length).fill(0);
  for(let n=0;n<it;n++){
    px.forEach((p,i)=>{let b=0,bd=1e12;cs.forEach((c,j)=>{const d=(p[0]-c[0])**2+(p[1]-c[1])**2+(p[2]-c[2])**2;if(d<bd){bd=d;b=j}});asg[i]=b});
    const sum=cs.map(()=>[0,0,0,0]);px.forEach((p,i)=>{const s=sum[asg[i]];s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];s[3]++});
    sum.forEach((s,j)=>{if(s[3])cs[j]=[s[0]/s[3],s[1]/s[3],s[2]/s[3]]});
  }
  const cnt=new Array(k).fill(0);asg.forEach(a=>cnt[a]++);
  return cs.map((c,j)=>({rgb:c,n:cnt[j]})).filter(c=>c.n>0).sort((a,b)=>b.n-a.n);
}
function analyseCanvas(cv,name){
  const c=document.createElement('canvas');c.width=c.height=40;const x=c.getContext('2d');x.drawImage(cv,0,0,40,40);
  const d=x.getImageData(0,0,40,40).data,px=[];let sL=0,sS=0,sr=0,sb=0,sL2=0;const hb=new Array(12).fill(0);
  for(let i=0;i<d.length;i+=4){px.push([d[i],d[i+1],d[i+2]]);const[h,s,l]=rgb2hsl(d[i],d[i+1],d[i+2]);sL+=l;sL2+=l*l;sS+=s;sr+=d[i];sb+=d[i+2];if(s>.15)hb[Math.floor(h/30)%12]+=s}
  const n=px.length,L=sL/n,Sat=sS/n,warm=(sr-sb)/n/255,contrast=Math.sqrt(Math.max(0,sL2/n-L*L));
  const hi=hb.indexOf(Math.max(...hb)),hue=hb[hi]>0?hi*30+15:-1;
  let cl=kmeans(px,6),tot=cl.reduce((a,c)=>a+c.n,0),kept=[];
  cl.forEach(c=>{if(!kept.some(k=>(k.rgb[0]-c.rgb[0])**2+(k.rgb[1]-c.rgb[1])**2+(k.rgb[2]-c.rgb[2])**2<1500))kept.push(c)});
  const palette=kept.slice(0,5).map(c=>({hex:rgb2hex(...c.rgb),pct:Math.round(c.n/tot*100)}));
  return{palette,...inferAnalysis({L,S:Sat,warm,contrast,hue},name)};
}
function inferAnalysis(st,name){
  const a={mood:[],style:[],themes:[],materials:[],objects:[],patterns:[]};const add=(g,...t)=>t.forEach(x=>{if(!a[g].includes(x))a[g].push(x)});
  const{L,S:Sa,warm,contrast,hue}=st;
  if(L>.68&&Sa<.3){add('mood','calm','serene');add('style','minimalist','scandinavian');add('materials','linen','ceramic');add('objects','vase','candle');add('patterns','stripes')}
  if(L<.33){add('mood','moody','luxurious');add('style','art-deco');add('materials','velvet','leather');add('objects','perfume','lamp')}
  if(Sa>.5){add('mood','bold','energetic','playful');add('style','pop','maximalist');add('patterns','geometric','dots')}
  if(warm>.08&&Sa>.2&&L>.25&&L<.78){add('mood','cosy','earthy','warm');add('themes','autumn');add('materials','wool','tweed');add('objects','mug','book')}
  if(warm<-.06){add('mood','fresh','serene');add('themes','ocean');add('style','coastal');add('materials','cotton','denim');add('objects','shell');add('patterns','waves')}
  if(hue>=75&&hue<=165&&Sa>.12){add('themes','nature','botanical');add('objects','plant','branch');add('patterns','leaf')}
  if((hue>=300||(hue>=0&&hue<30))&&L>.5&&Sa>.15){add('mood','romantic','delicate');add('materials','silk','lace');add('patterns','floral');add('objects','ribbon')}
  if(contrast>.22)add('style','editorial');
  const n=' '+name.toLowerCase().replace(/[^a-z0-9\-]/g,' ')+' ';
  Object.keys(GROUP_OF).forEach(k=>{if(n.includes(' '+k+' ')||n.includes(k))add(GROUP_OF[k],k)});
  Object.keys(VIBE_DICT).forEach(k=>{if(n.includes(' '+k+' '))VIBE_DICT[k].forEach(t=>GROUP_OF[t]&&add(GROUP_OF[t],t))});
  if(!a.mood.length)add('mood','calm');if(!a.style.length)add('style','modern');if(!a.themes.length)add('themes','studio');
  GROUPS.forEach(g=>a[g]=a[g].slice(0,5));
  return a;
}
function readImage(file){return new Promise((res,rej)=>{const fr=new FileReader();fr.onload=()=>{const im=new Image();im.onload=()=>{const m=900,k=Math.min(1,m/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);c.getContext('2d').drawImage(im,0,0,c.width,c.height);res({src:c.toDataURL('image/jpeg',.86),w:c.width,h:c.height,cv:c})};im.onerror=rej;im.src=fr.result};fr.onerror=rej;fr.readAsDataURL(file)})}
async function handleFiles(files){
  for(const f of files){
    if(!f.type.startsWith('image/'))continue;
    try{
      const img=await readImage(f),ar=img.w/img.h,id=uid();
      mutate(()=>placeOriginal({id,src:img.src,name:f.name,ar,analysis:null,source:{platform:'auto',publisher:'',creator:'',title:'',url:'',year:'',accessed:''}}));
      toast(`Analysing ${f.name}…`);
      await new Promise(r=>setTimeout(r,500));
      const an=analyseCanvas(img.cv,f.name),el=byId(id);
      if(el){el.analysis=an;refreshAll();save();toast(`Analysed ${f.name} — see Insights`)}
    }catch(e){toast('Could not read '+f.name)}
  }
}
function placeOriginal({id,src,name,ar,analysis,source,photo}){
  const P=cur(),w=ar>1.1?300:ar<.9?220:260,h=w/ar,sp=freeSpot(w,h);
  P.elements.push({id:id||uid(),type:'image',x:sp.x,y:sp.y,w,h,r:(Math.random()-.5)*4,locked:false,origin:'original',data:{src,name,...(source?{source}:{}),...(photo?{photo}:{})},analysis,tags:[],label:name});
}
const HAS_PICS=()=>typeof PHOTOS!=='undefined'&&PHOTOS.pictures.length>0;
const HAS_OBJS=()=>typeof PHOTOS!=='undefined'&&PHOTOS.objects.length>0;
/* recoloured photos: the picture is re-made from the library photo (never stored) from spec.tint = {c, k, m} */
const RC_KINDS=['fabric','pattern','object','picture','backdrop'];
const _tintCache=new Map(),_tintImg=new Map();let tintRev=0;
const photoImgReady=id=>{const im=_tintImg.get(id);return im&&im.complete&&im.naturalWidth?im:null};
function ensurePhotoImg(id){return new Promise(res=>{const have=photoImgReady(id);if(have)return res(have);const p=photoById(id);if(!p)return res(null);let im=_tintImg.get(id);if(!im){im=new Image();im.src=p.src;_tintImg.set(id,im)}if(im.complete&&im.naturalWidth)return res(im);im.addEventListener('load',()=>res(im),{once:true});im.addEventListener('error',()=>res(null),{once:true})})}
const tintKey=(id,t)=>id+'|'+t.c+'|'+Math.round((t.k==null?1:t.k)*100)+'|'+(t.m||'auto')+'|'+(t.from||0);
function tintedNow(id,t){const key=tintKey(id,t),hit=_tintCache.get(key);if(hit)return hit;const im=photoImgReady(id);if(!im)return null;const p=photoById(id),url=recolorImage(im,t,/^data:image\/jpe?g/.test(p.src)?'image/jpeg':'image/png',id);_tintCache.set(key,url);if(_tintCache.size>40)_tintCache.delete(_tintCache.keys().next().value);return url}
function photoSrc(spec){const p=photoById(spec.photo);if(!p)return'';if(!spec.tint)return p.src;const u=tintedNow(spec.photo,spec.tint);if(u)return u;ensurePhotoImg(spec.photo).then(im=>{if(im&&tintedNow(spec.photo,spec.tint)){tintRev++;afterTint()}});return p.src}
async function photoSrcAsync(spec){if(spec.tint){await ensurePhotoImg(spec.photo);const u=tintedNow(spec.photo,spec.tint);if(u)return u}return photoById(spec.photo).src}
function afterTint(){renderBoard();document.querySelectorAll('#tabBody .card').forEach(n=>{const c=findCard(n.dataset.kind,n.dataset.cid);if(c&&c.spec&&c.spec.tint){const p=n.querySelector('.prev');if(p)p.outerHTML=prevHTML(c)}});if(tab==='layouts')renderTab(true);if(rcOpen||rcDock){const t=rcOpen?rcTargetOf('card:'+rcOpen.cid):rcTargetOf('el:'+rcDock.id);if(t)rcSyncBox(t)}}
function photoById(id){return(typeof PHOTOS!=='undefined')?[...PHOTOS.pictures,...PHOTOS.objects].find(p=>p.id===id):null}
function placeLibraryOriginal(pid){
  const p=photoById(pid);if(!p)return;const meta=SCENES[p.scene];
  placeOriginal({src:p.src,name:p.credit.title,ar:p.w/p.h,analysis:{palette:p.palette,...Object.fromEntries(GROUPS.map(g=>[g,[...meta[g]]]))},source:{platform:'library',...p.credit},photo:p.id});
}
function placeSet(set){
  if(HAS_PICS())set.photos.forEach(placeLibraryOriginal);
  else set.imgs.forEach(([scene,seed])=>{ /* fallback: drawn scenes, if the photo library is missing */
    const spec={scene,pal:set.pal,seed},meta=SCENES[scene],ar=sceneAR(spec),dom=[set.pal[1],set.pal[2],set.pal[3],set.pal[0],set.pal[4]];
    placeOriginal({src:svgURI(sceneSVG(spec)),name:`${scene}-${seed}.jpg`,ar,analysis:{palette:dom.map((hex,i)=>({hex,pct:[32,26,20,14,8][i]})),...Object.fromEntries(GROUPS.map(g=>[g,[...meta[g]]]))}});
  });
}
function addSampleSet(id){
  const set=SAMPLE_SETS.find(s=>s.id===id),first=!cur().elements.length;
  mutate(()=>{placeSet(set);if(first)applyArrangement('collage',3,{},true)});
  refreshAll();toast(`Placed ${set.photos.length} photos from the free library — credited in References`);
}

/* ---------- profile (what the reference "means") ---------- */
function refElements(){const P=cur();let l;
  if(P.ref==='selected'&&sel.size)l=P.elements.filter(e=>sel.has(e.id));
  else if(P.ref==='board')l=P.elements;
  else l=P.elements.filter(e=>e.origin==='original');
  return l.filter(e=>!(e.data&&e.data.deco))} /* a piece of tape or a star says nothing about what the page is about */
const refSig=()=>cur().ref+'|'+activeTopics().join()+'|'+refElements().map(e=>e.id+(e.analysis?JSON.stringify(e.analysis):'')+(e.type==='image'?'':JSON.stringify(e.data))).join('|');
function elTags(e){if(e.origin==='original'&&e.analysis)return GROUPS.flatMap(g=>e.analysis[g]||[]);return e.tags||[]}
function elColors(e){const d=e.data||{};
  if(e.type==='image')return(e.analysis?e.analysis.palette:[]).map(p=>[p.hex,p.pct/100*1.4]);
  if(e.type==='palette')return d.colors.map(c=>[c,.5]);
  if(e.type==='fabric')return[[d.spec.color,.5]];
  if(e.type==='object')return d.spec.photo?(d.spec.tint?[[d.spec.tint.c,.4]]:[]):(d.spec.detail||d.spec.drawn)?[]:[[d.spec.a,.4]];
  if(e.type==='picture')return d.spec.photo?(photoById(d.spec.photo)?.palette||[]).slice(0,3).map(p=>[d.spec.tint?tintHex(p.hex,d.spec.tint):p.hex,.35]):d.spec.pal.slice(1,4).map(c=>[c,.3]);
  if(e.type==='pattern')return[[d.spec.bg,.2],[d.spec.c1,.4],[d.spec.c2,.3]];
  return[]}
function profile(){
  const P=cur(),tags={},cw=new Map(),bump=(t,w)=>tags[t]=(tags[t]||0)+w;
  refElements().forEach(e=>{const w=e.origin==='original'?1:.7;elTags(e).forEach(t=>bump(t,w));elColors(e).forEach(([h,wt])=>cw.set(h,(cw.get(h)||0)+wt*w))});
  const vibe=parseVibe(P.vibe||''),ptxt=pageWords();Object.entries(vibe.tags).forEach(([t,n])=>bump(t,2.2*n));
  activeTopics().forEach(id=>{bump(topicTag(id),3);topicTags(id).forEach(t=>{if(t!==topicTag(id)&&t.length>3&&new RegExp('(^|[^a-z])'+reEsc(t),'i').test(ptxt))bump(t,1.6)})});
  Object.entries(P.prefs.tags).forEach(([t,w])=>bump(t,w*.8));
  let colors=[];[...cw.entries()].sort((a,b)=>b[1]-a[1]).forEach(([h])=>{const[r,g,b]=hex2rgb(h);if(!colors.some(c=>{const[x,y,z]=hex2rgb(c);return(x-r)**2+(y-g)**2+(z-b)**2<1800}))colors.push(h)});
  colors=colors.slice(0,6);
  const fallback=['#E8DCC4','#7FA6B5','#2F4A5A','#C98B6B'];let i=0;while(colors.length<4)colors.push(colors.length?adj(colors[0],45*(colors.length),-.05,.06):fallback[i++]);
  return{tags,colors,vibe,empty:!Object.keys(tags).length&&!cw.size};
}
function detectIndustry(prof){
  const rank=Object.entries(INDUSTRIES).filter(([,v])=>!v.hidden).map(([k,v])=>({k,s:Object.entries(v.aff).reduce((a,[t,w])=>a+Math.min(2.5,Math.max(0,prof.tags[t]||0))*w,0)})).sort((a,b)=>b.s-a.s);
  const tot=rank.reduce((a,x)=>a+x.s,0),best=rank[0];
  return{key:best.s>=1.5?best.k:'general',conf:tot?best.s/tot:0,rank,second:rank[1]};
}
const effInd=prof=>{const k=cur().industry;if(k==='auto')return detectIndustry(prof).key;return INDUSTRIES[k]&&!INDUSTRIES[k].hidden?k:'general'};

/* ---------- suggestion engine  >>> MODEL SEAM (generative / retrieval) ---------- */
function scoreTags(tags,prof,ind){const bias=INDUSTRIES[ind].aff;let s=0;const why=[];for(const t of tags){const w=prof.tags[t]||0;s+=w+(bias[t]||0)*2.2;if(w>.8)why.push([t,w])}why.sort((a,b)=>b[1]-a[1]);return{s,why:why.slice(0,2).map(x=>x[0])}}
const whyText=(why,ind)=>why.length?'Matches '+why.join(' · '):ind!=='general'?'Suited to '+INDUSTRIES[ind].label.toLowerCase():'A fresh direction';
function vibeMod(prof){const t=prof.vibe.tags;let dl=0,ds=0;if(t.delicate||t.dreamy){dl+=.07;ds-=.06}if(t.moody||(t.luxurious&&!t.minimalist))dl-=.07;if(t.bold||t.energetic||t.pop)ds+=.12;if(t.calm)ds-=.04;return{dl,ds}}
const rint=r=>Math.floor(r()*1e6)+1;
const CARDS=10;
const cardCount=(k,ind)=>{ /* ten per tab: procedural and drawn items fill up with variations; photographs show as many as suit, up to ten */
  if(k!=='object'&&k!=='picture')return CARDS;
  const n=candidates(k).filter(c=>suits(k,c,ind)).length;return Math.min(CARDS,Math.max(n,0))};
function kindMeta(k){const tc=activeTopics().map(id=>((TOPICS[id]||{}).copy||{})[k]).find(Boolean);return{...KIND_META[k],...(((INDUSTRIES[curInd]||{}).copy||{})[k]||{}),...(tc||{})}} /* an active topic names the tab after itself */
function colorPick(prof,r,i){const base=prof.colors[(i!=null?i:Math.floor(r()*prof.colors.length))%prof.colors.length],m=vibeMod(prof);return adj(base,0,m.ds*.5,(r()-.35)*.1+m.dl*.5)}
function onBoardPhotos(){const s=new Set();cur().elements.forEach(e=>{const id=(e.data&&e.data.spec&&e.data.spec.photo)||(e.data&&e.data.photo);if(id)s.add(id)});return s}
function colorAffinity(pal,colors){ /* 0..2.2: how close a photo's colours are to the board's colours */
  if(!pal||!pal.length||!colors.length)return 0;let tot=0,w=0;
  for(const p of pal.slice(0,4)){const pr=hex2rgb(p.hex);let best=1e9;for(const c of colors){const q=hex2rgb(c);best=Math.min(best,Math.hypot(pr[0]-q[0],pr[1]-q[1],pr[2]-q[2]))}tot+=Math.max(0,1-best/170)*p.pct;w+=p.pct}
  return 2.2*tot/(w||1)}
const shortCredit=(c,kind)=>kind==='object'?`${c.provider.split(' (')[0].replace('The ','')} · ${c.license}`:`Photo: ${c.author} · ${c.license}`;
function motifCands(){const seen=new Set(),out=[];cur().elements.filter(e=>e.type==='object'&&!(e.data&&e.data.deco)&&e.data&&e.data.spec&&!e.data.spec.drawn&&!e.data.spec.detail).forEach(e=>{const o=e.data.spec; /* motifs come from photographed and classic objects only */if(o.photo){const p=photoById(o.photo);if(!p||seen.has(p.obj)||isDetail(p))return;seen.add(p.obj);const def=OBJECTS.find(x=>x.id===p.obj)||{name:p.obj,tags:[p.obj]};out.push({id:'motif:'+p.id,name:def.name+' motif',tags:[...def.tags,'playful'],boost:2.5,motif:{photo:p.id}});return}if(seen.has(o.obj))return;seen.add(o.obj);const def=OBJECTS.find(x=>x.id===o.obj);out.push({id:'motif:'+o.obj,name:def.name+' motif',tags:[...def.tags,'playful'],boost:2.5,motif:{obj:o.obj,a:o.a,b:o.b}})});return out}
/* the little designs (tape, stars, thread, buttons) are illustrations in photos.js whose obj ids start with dt-; they have their own tab and are never offered as Objects */
const isDetail=p=>/^dt-/.test((p&&p.obj)||'');
function candidates(kind){switch(kind){
  case'fabric':return FABRICS;case'pattern':return PATTERNS.concat(motifCands());
  case'object':if(HAS_OBJS()){const on=onBoardPhotos();return PHOTOS.objects.filter(p=>!on.has(p.id)&&!isDetail(p)).map(p=>({id:p.id,tags:(OBJECTS.find(o=>o.id===p.obj)||{tags:p.tags||[p.obj]}).tags,photo:p})).concat(typeof DRAWN_OBJECTS!=='undefined'?DRAWN_OBJECTS.map(d=>({id:d.id,tags:d.tags,drawn:d})):[])}return OBJECTS; /* photographs, then objects Muse draws for each discipline */
  case'detail':{const on=activeTopics();return DETAIL_KINDS.filter(k=>!k.only||k.only.some(t=>on.includes(t))).map(k=>({id:k.id,name:k.name,tags:k.tags,kind:k}))} /* details.js; theme-only kinds appear when their theme is on */
  case'picture':if(HAS_PICS()){const on=onBoardPhotos();return PHOTOS.pictures.filter(p=>!on.has(p.id)).map(p=>({id:p.id,tags:SCENES.__tags(p.scene),photo:p}))}return Object.keys(SC).map(id=>({id,tags:SCENES.__tags(id)}));case'backdrop':return BG_KINDS;case'palette':return PAL_RECIPES}}
const BUILD={
 fabric:(c,prof,r,ind,why)=>{const pc=colorPick(prof,r);let base=c.fixed,nm=null;if(c.metals){const m=pick(c.metals,r);base=m[1];nm=m[0]+' '+c.name.replace('metallic ','')}
   const color=base?rgb2hex(...mixRGB(hex2rgb(base),hex2rgb(pc),c.metals?.08:.12)):pc; /* paper, board and foil keep their own tone, nudged toward the board */
   return{kind:'fabric',spec:{fab:c.id,color,seed:rint(r)},title:nm||`${colourName(color)} ${c.name}`,tags:c.tags,why:whyText(why,ind)}},
 object:(c,prof,r,ind,why)=>{if(c.drawn)return{kind:'object',spec:{drawn:c.id,colors:shuffled(prof.colors.slice(0,5),r),seed:rint(r),themes:activeTopics()},title:c.drawn.name,tags:c.tags,why:activeTopics().length?`Drawn in your colours · ${activeTopics().map(id=>TOPICS[id].label.toLowerCase()).join(' and ')}`:'Drawn by Muse in your colours'};if(c.photo){const def=OBJECTS.find(o=>o.id===c.photo.obj)||{name:c.photo.name||c.photo.obj};return{kind:'object',spec:{photo:c.photo.id},title:c.photo.name||def.name,tags:c.tags,why:whyText(why,ind),credit:shortCredit(c.photo.credit,'object')}}let a=colorPick(prof,r),b=colorPick(prof,r);if(lightOf(a)>.82)a=adj(a,0,.05,-.25);if(lightOf(b)>.9)b=adj(b,0,0,-.2);return{kind:'object',spec:{obj:c.id,a,b},title:c.name,tags:c.tags,why:whyText(why,ind)}},
 detail:(c,prof,r,ind,why)=>{const cols=shuffled(prof.colors.slice(0,5),r),th=activeTopics(),tl=th.map(id=>TOPICS[id].label.toLowerCase());
   return{kind:'detail',spec:{detail:c.id,colors:cols,seed:rint(r),themes:th},title:c.name,tags:c.tags,why:tl.length?`In your colours · for ${tl.join(' and ')}`:'In your page’s colours'}},
 picture:(c,prof,r,ind,why)=>{if(c.photo)return{kind:'picture',spec:{photo:c.photo.id},title:c.photo.credit.title,tags:c.tags,why:whyText(why,ind),credit:shortCredit(c.photo.credit,'photo')};let cols=prof.colors.slice();while(cols.length<5)cols.push(adj(cols[0],30*cols.length,-.05,.12));cols=shuffled(cols,r).slice(0,5).map(x=>adj(x,(r()-.5)*14,0,(r()-.5)*.06)).sort((a,b)=>lightOf(b)-lightOf(a));const o=r()>.55?pick(['l','p','s'],r):SCENES[c.id].o;
   return{kind:'picture',spec:{scene:c.id,pal:cols,seed:rint(r),o},title:SCENES[c.id].t,tags:SCENES.__tags(c.id),why:whyText(why,ind)}},
 pattern:(c,prof,r,ind,why)=>{const cols=shuffled(prof.colors,r),light=prof.colors.slice().sort((a,b)=>lightOf(b)-lightOf(a))[0];let bg=r()>.35?adj(light,0,-.05,.05):cols[0],c1=cols[1%cols.length],c2=cols[2%cols.length];
   if(Math.abs(lightOf(bg)-lightOf(c1))<.18)c1=adj(c1,0,.05,lightOf(bg)>.5?-.3:.3);if(Math.abs(lightOf(bg)-lightOf(c2))<.12)c2=adj(c2,0,.05,lightOf(bg)>.5?-.2:.2);
   const motif=c.motif;return{kind:'pattern',spec:{kind:motif?'motif':c.id,bg,c1,c2,scale:pick([.8,1,1.25],r),seed:rint(r),motif},title:c.name||c.id,tags:c.tags,why:motif?'Repeats an object from your board':whyText(why,ind)}},
 palette:(c,prof,r,ind,why,jitter)=>{let base=prof.colors.slice();while(base.length<4)base.push(adj(base[0],40*base.length,0,.1));let cols=c.f(base);const m=vibeMod(prof);cols=cols.map(x=>adj(x,0,m.ds,m.dl));
   if(jitter)cols=cols.map(x=>adj(x,(r()-.5)*40,(r()-.5)*.2,(r()-.5)*.14));if(r()>.72&&['src','soft','deep','ana','comp','tri','mono','neu'].includes(c.id))cols.splice(1,1);
   return{kind:'palette',spec:{colors:cols},title:jitter?c.name+' · variation':c.name,tags:c.tags,why:cols.map(colourName).join(' · ')}},
 backdrop:(c,prof,r,ind,why)=>{const sorted=prof.colors.slice().sort((a,b)=>lightOf(b)-lightOf(a)),light=sorted[0],dark=sorted[sorted.length-1],mid=prof.colors;let colors;
   switch(c.id){case'paper':colors=[adj(light,0,-.1,.07)];break;case'linen':colors=[adj(light,0,-.05,.05)];break;
    case'wash':colors=[adj(light,0,-.1,.08),...shuffled(mid,r).slice(0,3).map(x=>adj(x,0,-.05,.18))];break;
    case'gradient':colors=[adj(light,0,-.05,.06),adj(pick(mid,r),0,-.05,.2)];break;case'solid':colors=[adj(light,0,-.08,.04)];break;
    case'grid':colors=[adj(light,0,-.12,.06),adj(dark,0,0,.1)];break;case'dots':colors=[adj(light,0,-.08,.05),pick(mid,r)];break;
    case'plaster':colors=[adj(light,0,-.08,.02),adj(light,0,-.05,-.08)];break;
    case'kraft':colors=[rgb2hex(...mixRGB(hex2rgb('#B58B5E'),hex2rgb(pick(mid,r)),.16))];break;
    case'halftone':colors=[adj(light,0,-.1,.06),adj(pick(mid,r),0,0,-.05)];break;
    case'weave':colors=[adj(light,0,-.06,.04),adj(dark,0,0,.1)];break;
    case'sweep':colors=[adj(light,0,-.1,.08),adj(light,0,-.08,-.1)];break;
    default:colors=EXTRA.bgColors[c.id]?EXTRA.bgColors[c.id](prof,r,{light,dark,mid}):[adj(dark,0,0,-.12),adj(dark,12,0,.1)]}
   return{kind:'backdrop',spec:{kind:c.id,colors,name:c.name},title:c.name,tags:c.tags,why:whyText(why,ind)}}
};
/* ---------- topics: what the page is about, so suggestions follow the subject as well as the discipline ----------
   A topic pack (topics-*.js) registers TOPICS[id]={label, tag, blurb, words, fabrics, patterns, backdrops, palettes, objects, pictures}. Muse reads the
   words it can see (your vibe, the images' names and, in InDesign, the text on the page) and switches a topic on when enough of them match. You can
   switch any topic on or off. The items of an active topic come first, then the discipline's own (every fourth card is always the discipline's). */
const TOPIC_SLOT={fabric:'fabrics',pattern:'patterns',backdrop:'backdrops',palette:'palettes',object:'objects',detail:'details',picture:'pictures'};
function pageTexts(){return[]} /* the InDesign panel supplies the text frames on the spread */
function textBoxes(){return[]} /* where the text on the page is, in board units (the InDesign panel supplies it): nothing Muse adds is put on it */
function pageWords(){
  const P=cur(),bits=[P.vibe||'',P.name||''];
  P.elements.forEach(e=>{if(e.origin==='original')bits.push(String(e.data&&e.data.name||''),String(e.label||''))});
  pageTexts().forEach(t=>bits.push(t));
  return bits.join(' ').toLowerCase().replace(/[_.\-–—/]+/g,' ');
}
const reEsc=t=>String(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function topicScore(id,txt){
  const T=TOPICS[id];if(!T||!T.words)return 0;let sc=0;
  T.words.forEach(w=>{const strong=w.charAt(0)==='*',stem=strong?w.slice(1):w;if(new RegExp('(^|[^a-z])'+stem,'i').test(txt))sc+=strong?2:1});
  return sc;
}
let _topicMemo={k:'',v:null};
function topicState(){
  const P=cur(),ov=P.topics||(P.topics={on:[],off:[]}),txt=pageWords(),k=P.id+'|'+txt+'|'+ov.on.join()+'|'+ov.off.join();
  if(_topicMemo.k===k)return _topicMemo.v;
  const scores={},detected=[];
  const vtxt=String(P.vibe||'').toLowerCase().replace(/[_.\-–—/]+/g,' ');
  Object.keys(TOPICS).forEach(id=>{scores[id]=topicScore(id,txt);if(scores[id]>=3||topicScore(id,vtxt)>=2)detected.push(id)}); /* what you type in the vibe box is explicit, so one strong word is enough */
  detected.sort((a,b)=>scores[b]-scores[a]);const top=detected.length?scores[detected[0]]:0;
  detected.splice(0,detected.length,...detected.filter((id,i)=>i<2&&(scores[id]>=top*.5||topicScore(id,vtxt)>=2))); /* the page's main subject, and a second one only if it is nearly as strong */
  const active=Object.keys(TOPICS).filter(id=>ov.on.includes(id)||(detected.includes(id)&&!ov.off.includes(id)));
  return(_topicMemo={k,v:{detected,active,scores}}).v;
}
const activeTopics=()=>topicState().active;
const topicTag=id=>(TOPICS[id]&&TOPICS[id].tag)||id;
function topicFocus(kind,ind){const out=[],slot=TOPIC_SLOT[kind],d=ind||curInd;activeTopics().forEach(id=>{const T=TOPICS[id]||{};[(((T.disc||{})[d])||{})[slot]||[],T[slot]||[]].forEach(l=>l.forEach(f=>{if(!out.includes(f))out.push(f)}))});return out} /* the active themes' picks for this tab: their picks for this discipline first */
function topicDiscFocus(kind,ind){const out=[],slot=TOPIC_SLOT[kind];activeTopics().forEach(id=>((((TOPICS[id]||{}).disc||{})[ind]||{})[slot]||[]).forEach(f=>{if(!out.includes(f))out.push(f)}));return out}
const discFocus=(kind,ind)=>kind==='detail'?((window.DISC_DETAILS||{})[ind]||null):(((INDUSTRIES[ind]||{}).focus||{})[kind]||null);
const UNIVERSAL={palette:1,backdrop:1,pattern:1,detail:1,picture:1}; /* a theme's colours, backdrops, prints, details and photos suit any discipline; its fabrics and objects must suit the discipline too */
const themeEcho=c=>{const ts=activeTopics();if(!ts.length)return 0;const tags=new Set(c.tags||[]);let n=0;ts.forEach(id=>{const T=TOPICS[id]||{};if(tags.has(T.tag||id))n+=2;(T.echo||[]).forEach(t=>{if(tags.has(t))n++})});return Math.min(n,4)};
function suits(kind,c,ind){ /* may this item be shown for this discipline (and the page's theme)? */
  const fam=famOf(kind,c),foc=discFocus(kind,ind);
  if(c.drawn)return ind==='general'||c.drawn.disc.includes(ind);            /* drawn for a discipline: shown for that discipline */
  if(!activeTopics().length)return !foc||kind==='detail'||foc.includes(fam);
  if(topicDiscFocus(kind,ind).includes(fam))return true;                  /* picked for this theme in this discipline */
  if(!foc||foc.includes(fam))return true;                                  /* the discipline's own */
  return !!UNIVERSAL[kind]&&topicFocus(kind,ind).includes(fam);
}
function topicTags(id){ /* every tag the pack's own items carry, so words on the page that match one lift those items */
  const T=TOPICS[id],cat={objects:OBJECTS,fabrics:FABRICS,patterns:PATTERNS,backdrops:BG_KINDS,palettes:PAL_RECIPES},set=new Set();
  Object.keys(cat).forEach(k=>(T[k]||[]).forEach(i=>{const f=cat[k].find(x=>x.id===i);if(f)(f.tags||[]).forEach(t=>set.add(t))}));return[...set];
}
const famOf=(kind,c)=>(kind==='object'||kind==='detail')?(c.photo?c.photo.obj:c.id):kind==='picture'?(c.photo?c.photo.scene:c.id):kind==='pattern'?(c.motif?'motif':c.id):c.id;
function poolBonus(kind,c,ind){
  const fam=famOf(kind,c),wide=(kind==='palette'||kind==='backdrop'),td=topicDiscFocus(kind,ind),tg=topicFocus(kind,ind),foc=discFocus(kind,ind)||[];
  const i1=td.indexOf(fam),i2=tg.indexOf(fam),i3=foc.indexOf(fam);let b=0;
  if(i1>=0)b=100-3*i1;                                            /* chosen for this theme in this discipline, in that order */
  else if(i2>=0)b=(i3>=0?84:70)-2*i2;                    /* the theme's own (higher when the discipline has it too) */
  else if(i3>=0)b=40-(wide?3:.15)*i3+themeEcho(c)*6;              /* the discipline's own: the more it echoes the theme, the higher */
  if(c.drawn)b=Math.max(b,(ind==='general'||c.drawn.disc.includes(ind)?(activeTopics().length?82:39):0)+themeEcho(c)*4); /* drawn for this discipline, in the theme's version: mixed in after the theme's first photographed picks (and among the discipline's own when no theme is on) */
  return b;
}
function famName(kind,id){
  const f=kind==='fabric'?FABRICS:kind==='object'?OBJECTS:kind==='pattern'?PATTERNS:kind==='palette'?PAL_RECIPES:BG_KINDS;
  return kind==='picture'?(SCENES[id]||{}).t:(f.find(x=>x.id===id)||{}).name;
}
const tailorNames=(kind,ind,n=6)=>(((INDUSTRIES[ind]||{}).focus||{})[kind]||[]).slice(0,n).map(id=>famName(kind,id)).filter(Boolean);
function tailorLine(kind){const D=INDUSTRIES[curInd]||{},nm=tailorNames(kind,curInd),tp=activeTopics().map(id=>TOPICS[id].label.toLowerCase());if(!nm.length&&!tp.length)return'';return`<div class="tailor">${tp.length?`<b>Your page is about ${esc(tp.join(' and '))}</b>, so those lead. `:''}${nm.length?`<b>Tailored for ${esc(D.label)}:</b> ${nm.map(esc).join(' · ')}${D.focus[kind].length>6?' …':''}`:''}</div>`}
const MOTIF_SLOTS=[2,5]; /* the board's own motifs may fill the 3rd and 6th Patterns card (when the board has objects); every other card is one of the discipline's prints */
function makeCard(kind,prof,ind,r,used,P,explore,slot){
  const hidden=new Set(P.prefs.hidden);let cs=candidates(kind).filter(c=>!hidden.has(kind+':'+c.id));
  cs=cs.filter(c=>suits(kind,c,ind)||(kind==='pattern'&&c.motif)); /* right for this discipline, and for the page's theme */
  if(kind==='pattern'){const mo=cs.filter(c=>c.motif&&!used.has(c.id)),nMo=[...used].filter(k=>String(k).startsWith('motif:')).length;
    cs=(MOTIF_SLOTS.includes(slot)&&mo.length&&nMo<2)?mo:cs.filter(c=>!c.motif)}
  if(!cs.length)return null;
  let jitter=false,free=cs.filter(c=>!used.has(c.id));
  if(!free.length){ /* everything relevant is already showing: procedural and drawn items come back as a new variation (colour, seed); a photograph can't repeat */
    free=cs.filter(c=>!c.photo);if(!free.length)return null;jitter=true}
  const sc=free.map(c=>({c,...scoreTags(c.tags||[],prof,ind),v:0}));sc.forEach(o=>o.v=o.s+(o.c.boost||0)+poolBonus(kind,o.c,ind)+(o.c.photo&&o.c.photo.palette?colorAffinity(o.c.photo.palette,prof.colors):0)+r()*.9);sc.sort((a,b)=>b.v-a.v);
  const o=explore?sc[Math.floor(r()*Math.min(8,sc.length))]:sc[0]; /* Regenerate and "All" look further down the list each time */
  const card=BUILD[kind](o.c,prof,r,ind,o.why,jitter);card.cid=uid();card.key=o.c.id+(jitter?'~'+card.cid:'');card.use=((USE[kind]||{})[famOf(kind,o.c)]||{})[DISC_KEY[ind]]||'';return card;
}
function refreshAll(){
  const P=cur(),prof=profile(),ind=effInd(prof),r=mulberry((Math.random()*1e9)|0),out={};
  KINDS.forEach(k=>{const used=new Set(),arr=[];for(let i=0;i<cardCount(k,ind);i++){const c=makeCard(k,prof,ind,r,used,P,false,i);if(!c)break;used.add(c.key);arr.push(c)}out[k]=arr});
  sugg[P.id]=out;lastSig=refSig();stale=false;curInd=ind;renderCtx();renderRail();renderTab();renderStale();
}
function maybeRefresh(){const sig=refSig();if(sig===lastSig){renderCtxSoft();return}
  if(cur().ref==='originals')refreshAll();else{stale=true;renderStale()}renderCtxSoft()}
function regenCard(kind,cid,dropIfNone){
  const P=cur(),arr=sugg[P.id][kind],i=arr.findIndex(c=>c.cid===cid);if(i<0)return;
  const ind=effInd(profile()),used=new Set(arr.map(c=>c.key)),c=makeCard(kind,profile(),ind,mulberry((Math.random()*1e9)|0),used,P,true,i);
  if(c)arr[i]=c;
  else if(dropIfNone){arr.splice(i,1)}
  else toast(`No other ${kindMeta(kind).title.toLowerCase()} for ${INDUSTRIES[ind].label} right now — every relevant one is already showing`);
  renderTab(true);
}
function learn(tags,d){const P=cur();if(!P.prefs.learn)return;tags.forEach(t=>P.prefs.tags[t]=clamp((P.prefs.tags[t]||0)+d,-3,3));save()}

/* ---------- elements: creation, add / replace ---------- */
const cp=o=>JSON.parse(JSON.stringify(o));
function cardToElem(c){switch(c.kind){
  case'fabric':return{type:'fabric',data:{spec:cp(c.spec)},w:170,h:148,ar:170/148};
  case'object':{if(c.spec.drawn&&typeof drawnDims==='function'){const d=drawnDims(c.spec.drawn),L=d.L||200;return{type:'object',data:{spec:cp(c.spec)},w:d.ar>=1?L:Math.round(L*d.ar),h:d.ar>=1?Math.round(L/d.ar):L,ar:d.ar}}
    const p=c.spec.photo&&photoById(c.spec.photo),ar=p?p.w/p.h:1,m=p?170:132;return{type:'object',data:{spec:cp(c.spec)},w:ar>=1?m:Math.round(m*ar),h:ar>=1?Math.round(m/ar):m,ar}}
  case'detail':{const d=detailDims(c.spec.detail),L=d.L;return{type:'object',data:{spec:cp(c.spec),deco:1},w:d.ar>=1?L:Math.round(L*d.ar),h:d.ar>=1?Math.round(L/d.ar):L,ar:d.ar}} /* an object on the board, flagged as decoration, drawn by details.js */
  case'palette':return{type:'palette',data:{colors:[...c.spec.colors]},w:300,h:86,ar:300/86};
  case'picture':{const pp=c.spec.photo&&photoById(c.spec.photo),ar=pp?pp.w/pp.h:sceneAR(c.spec);return{type:'picture',data:{spec:cp(c.spec)},w:ar>1.1?260:ar<.9?190:220,h:(ar>1.1?260:ar<.9?190:220)/ar,ar}}
  case'pattern':return{type:'pattern',data:{spec:cp(c.spec)},w:170,h:170,ar:1}}}
function freeSpot(w,h){ /* a free place for something new: overlapping a picture is a small cost, covering text a huge one (text is never covered if there is any other room) */
  const P=cur(),obs=layoutScope().obstacles,tx=textBoxes(),ovl=(x,y,e,pad)=>{const ox=Math.max(0,Math.min(x+w,e.x+e.w+pad)-Math.max(x,e.x-pad)),oy=Math.max(0,Math.min(y+h,e.y+e.h+pad)-Math.max(y,e.y-pad));return ox*oy};
  let best=null;for(let i=0;i<160;i++){const x=AREA.x+Math.random()*Math.max(1,AREA.w-w),y=AREA.y+Math.random()*Math.max(1,AREA.h-h);let ov=0;
    for(const e of P.elements.concat(obs))ov+=ovl(x,y,e,0);for(const t of tx)ov+=40*ovl(x,y,t,8);
    if(!best||ov<best.ov)best={x,y,ov}}return best}
function findCard(kind,cid){return((sugg[S.cur]||{})[kind]||[]).find(c=>c.cid===cid)}
function addCard(c){
  if(c.kind==='backdrop'){applyBackdrop(c);return}
  mutate(()=>{const P=cur(),ne=cardToElem(c),sp=freeSpot(ne.w,ne.h),el={id:uid(),type:ne.type,x:sp.x,y:sp.y,w:ne.w,h:ne.h,r:(Math.random()-.5)*8,locked:false,origin:'added',data:ne.data,tags:c.tags,label:c.title};P.elements.push(el);sel=new Set([el.id]);flashId=el.id});
  learn(c.tags,.4);toast(`Added “${c.title}” — drag, resize or rotate it. Press Shuffle any time.`);
}
function applyBackdrop(c,isReplace){mutate(()=>{cur().bg={kind:c.spec.kind,colors:[...c.spec.colors],name:c.spec.name}});learn(c.tags,.4);toast(`Backdrop ${isReplace?'replaced':'applied'}: ${c.title}`)}
function replaceEl(el,c){
  mutate(()=>{const ne=cardToElem(c),cx=el.x+el.w/2,cy=el.y+el.h/2;el.type=ne.type;el.data=ne.data;el.tags=c.tags;el.label=c.title;if(ne.type!=='palette')el.h=el.w/ne.ar;el.x=cx-el.w/2;el.y=cy-el.h/2;flashId=el.id;sel=new Set([el.id])});
  learn(c.tags,.4);toast(`Replaced with “${c.title}”`);
}
function startReplace(c){
  const P=cur();
  if(c.kind==='backdrop'){if(!P.bg){toast('No backdrop yet — use Add first');return}applyBackdrop(c,true);return}
  const s=[...sel].map(byId).filter(e=>e&&e.type===c.kind&&e.origin==='added');
  if(s.length===1){replaceEl(s[0],c);return}
  if(!P.elements.some(e=>e.type===c.kind&&e.origin==='added')){toast(`No added ${KIND_META[c.kind].noun} on the board yet — use Add`);return}
  pending={card:c};renderBanner();toast(`Click the ${KIND_META[c.kind].noun} on your board you want to replace`);
}
function tryPending(el){if(!pending)return false;const c=pending.card;if(el.type===c.kind&&el.origin==='added'){pending=null;replaceEl(el,c);renderBanner();return true}toast(`That isn’t an added ${KIND_META[c.kind].noun} — original images can never be replaced`);return false}

/* ---------- board rendering ---------- */
const board=$('#board'),elsEl=$('#els'),selBox=$('#selBox');
function elHTML(e){const d=e.data;switch(e.type){
  case'image':return`<img draggable="false" alt="" src="${d.src}">`;
  case'picture':return`<img draggable="false" alt="" src="${d.spec.photo?photoSrc(d.spec):svgURI(sceneSVG(d.spec))}">`;
  case'fabric':return fabricSVG(d.spec,e.w,e.h);
  case'object':return d.spec.photo?`<img draggable="false" alt="" src="${photoSrc(d.spec)}">`:objectSVG(d.spec);
  case'pattern':return patternSVG(d.spec,e.w,e.h);
  case'palette':return`<div class="pal">${d.colors.map((c,i)=>`<div class="sw" data-i="${i}" style="background:${c};color:${ink(c)}">${c.toUpperCase()}</div>`).join('')}</div>`}return''}
let bgSig='';
function renderBoard(){
  const P=cur(),ids=new Set(P.elements.map(e=>e.id));
  for(const[id,n]of nodes)if(!ids.has(id)){n.remove();nodes.delete(id)}
  P.elements.forEach((e,i)=>{
    let n=nodes.get(e.id);if(!n){n=document.createElement('div');n.dataset.id=e.id;elsEl.appendChild(n);nodes.set(e.id,n)}
    const sig=e.type+JSON.stringify(e.data)+((e.type==='fabric'||e.type==='pattern')?Math.round(e.w)+'x'+Math.round(e.h):'')+((e.type==='object'||e.type==='picture')?tintRev:'');
    if(n._sig!==sig){n.innerHTML=elHTML(e);n._sig=sig}
    n.style.cssText=`left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;transform:rotate(${e.r}deg);z-index:${i+1}`;
    n.className='el t-'+e.type+(sel.has(e.id)?' sel':'')+(e.locked?' locked':'')+(e.origin==='original'?' orig':'')+(e.origin==='original'&&!e.analysis?' analysing':'')+(flashId===e.id?' flash':'');
  });
  flashId=null;
  const bs=P.bg?JSON.stringify(P.bg):'';if(bs!==bgSig){$('#bgLayer').innerHTML=P.bg?bgSVG(P.bg):'';bgSig=bs}
  $('#emptyHint').style.display=P.elements.length?'none':'grid';$('#btnRmBg').hidden=!P.bg;
  renderSelBox();updateStatus();
}
function renderSelBox(){
  const els=[...sel].map(byId).filter(Boolean);
  if(els.length!==1){selBox.style.display='none';return}
  const e=els[0];selBox.style.cssText=`display:block;left:${e.x}px;top:${e.y}px;width:${e.w}px;height:${e.h}px;transform:rotate(${e.r}deg);z-index:9999`;selBox.classList.toggle('lk',!!e.locked);
}
function fitBoard(){
  const w=$('#canvasWrap'),aw=w.clientWidth-40,ah=w.clientHeight-58-24;scale=Math.max(.2,Math.min(aw/BW,ah/BH));
  const h=$('#boardHolder');h.style.width=BW*scale+'px';h.style.height=BH*scale+'px';board.style.transform=`scale(${scale})`;document.documentElement.style.setProperty('--hs',12/scale);updateStatus();
}
function updateStatus(){const P=cur();$('#stLeft').textContent='Muse prototype · '+HOSTS[S.host].ext;$('#stRight').textContent=`${P.elements.length} elements · ${P.elements.filter(e=>e.origin==='original').length} of your images · ${Math.round(scale*100)}%`;$('#stRight').title='Muse never removes or alters your images on its own — you can remove them yourself, and Undo brings them back.'}
function updateButtons(){const h=H();$('#btnUndo').disabled=!h.u.length&&!preview;$('#btnRedo').disabled=!h.r.length}
function renderSelBar(){
  const bar=$('#selBar'),els=[...sel].map(byId).filter(Boolean);
  if(!els.length){bar.hidden=true;return}
  bar.hidden=false;const one=els.length===1?els[0]:null,lk=els.every(e=>e.locked),canRc=!!(one&&one.origin==='added'&&RC_KINDS.includes(one.type)&&one.data&&one.data.spec&&!one.data.deco&&!one.data.spec.drawn);
  bar.innerHTML=`<span class="nm">${one?esc(one.label||one.type)+(one.origin==='original'?' · your image':''):els.length+' selected'}</span><button data-s="lock" title="Locked elements are skipped by Shuffle and layouts">${lk?'🔓 Unlock':'🔒 Lock'}</button><button data-s="fwd">Forward</button><button data-s="back">Back</button><button data-s="del" title="Remove from the page (Delete key). Undo brings it back.">Remove</button>${canRc?'<button data-s="recolour" title="Recolour this suggestion to suit your page">◐ Recolour</button>':''}<button data-s="export" title="Save this for InDesign">Export…</button>`;
}
function renderBanner(){
  const b=$('#banner');
  if(preview){const L=LAYOUTS.find(l=>l.k===preview.k);b.hidden=false;b.innerHTML=`<span>Previewing <b>${L.name}</b> — same elements, new arrangement</span><button class="pri" data-b="keep">Keep</button><button data-b="cancel">Cancel</button>`}
  else if(pending){b.hidden=false;b.innerHTML=`<span>Replace: click the ${KIND_META[pending.card.kind].noun} on your board to swap in “${esc(pending.card.title)}”</span><button data-b="cancelrep">Cancel</button>`}
  else b.hidden=true;
}

/* ---------- board interaction ---------- */
const bpt=e=>{const r=board.getBoundingClientRect();return{x:(e.clientX-r.left)/scale,y:(e.clientY-r.top)/scale}};
function selChanged(){rcDockSync();renderBoard();renderSelBar();if(cur().ref==='selected')maybeRefresh();else renderCtxSoft();if(tab==='export'||tab==='refs')renderTab(true)}
board.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  const h=e.target.closest('[data-h]'),n=e.target.closest('.el'),pt=bpt(e);board.classList.remove('anim');
  if(h){startHandle(h.dataset.h,e,pt);return}
  if(n){
    const el=byId(n.dataset.id);if(!el)return;
    if(pending&&tryPending(el))return;
    if(e.shiftKey){sel.has(el.id)?sel.delete(el.id):sel.add(el.id)}else if(!sel.has(el.id))sel=new Set([el.id]);
    selChanged();startDrag(e,pt);
  }else if(!e.shiftKey&&sel.size){sel.clear();selChanged()}
});
function startDrag(e,pt){
  const els=[...sel].map(byId).filter(x=>x&&!x.locked);if(!els.length)return;
  const before=snap(),st=els.map(x=>({x,ox:x.x,oy:x.y}));let moved=false;
  const mv=ev=>{const p=bpt(ev),dx=p.x-pt.x,dy=p.y-pt.y;if(!moved&&Math.hypot(dx,dy)*scale<3)return;moved=true;st.forEach(s=>{s.x.x=clamp(s.ox+dx,-s.x.w*.6,BW-s.x.w*.4);s.x.y=clamp(s.oy+dy,-s.x.h*.6,BH-s.x.h*.4)});renderBoard()};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(moved){pushUndo(before);afterChange()}};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);
}
function startHandle(kind,e,pt){
  const el=byId([...sel][0]);if(!el||el.locked)return;
  const before=snap(),cx=el.x+el.w/2,cy=el.y+el.h/2,d0=Math.hypot(pt.x-cx,pt.y-cy)||1,w0=el.w,h0=el.h;let moved=false;
  const mv=ev=>{const p=bpt(ev);moved=true;
    if(kind==='rot'){let a=Math.atan2(p.y-cy,p.x-cx)*180/Math.PI+90;if(a>180)a-=360;if(ev.shiftKey)a=Math.round(a/15)*15;else if(Math.abs(a%90)<3)a=Math.round(a/90)*90;el.r=a}
    else{const s=Math.hypot(p.x-cx,p.y-cy)/d0,w=clamp(w0*s,40,1500);el.w=w;el.h=w*h0/w0;el.x=cx-el.w/2;el.y=cy-el.h/2}
    renderBoard()};
  const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);if(moved){pushUndo(before);afterChange()}};
  addEventListener('pointermove',mv);addEventListener('pointerup',up);
}
board.addEventListener('dblclick',e=>{
  const sw=e.target.closest('.sw');if(!sw)return;const n=sw.closest('.el'),el=byId(n.dataset.id),i=+sw.dataset.i;if(!el||el.type!=='palette')return;
  const inp=document.createElement('input');inp.type='color';inp.value=el.data.colors[i];inp.style.cssText='position:fixed;opacity:0;left:50%;top:40%';document.body.append(inp);
  const before=snap();inp.oninput=()=>{el.data.colors[i]=inp.value;renderBoard()};inp.onchange=()=>{if(snap()!==before)pushUndo(before);afterChange();inp.remove()};inp.click();
});
$('#selBar').addEventListener('click',e=>{
  const b=e.target.closest('[data-s]');if(!b)return;const els=[...sel].map(byId).filter(Boolean),P=cur();
  if(b.dataset.s==='lock'){const to=!els.every(x=>x.locked);mutate(()=>els.forEach(x=>x.locked=to))}
  if(b.dataset.s==='fwd')mutate(()=>{els.forEach(x=>{const i=P.elements.indexOf(x);if(i<P.elements.length-1){P.elements.splice(i,1);P.elements.splice(i+1,0,x)}})});
  if(b.dataset.s==='back')mutate(()=>{els.slice().reverse().forEach(x=>{const i=P.elements.indexOf(x);if(i>0){P.elements.splice(i,1);P.elements.splice(i-1,0,x)}})});
  if(b.dataset.s==='del')removeSelected();if(b.dataset.s==='export')openExport();if(b.dataset.s==='recolour'&&els.length===1)rcOpenDock(els[0]);
});
function removeSelected(){ /* manual only: Muse itself never removes, replaces or crops an image the user placed */
  const els=[...sel].map(byId).filter(Boolean);if(!els.length)return;
  const mine=els.some(e=>e.origin==='original'),name=els.length===1?`“${els[0].label||(els[0].data&&els[0].data.name)||els[0].type}”`:`${els.length} items`,undoKey=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘Z':'Ctrl+Z';
  mutate(()=>{const ids=new Set(els.map(e=>e.id));cur().elements=cur().elements.filter(e=>!ids.has(e.id));sel.clear()});
  toast(`Removed ${name} from the page${mine?' — your file is untouched':''}. Undo: ${undoKey}`);
}
$('#btnRmBg').addEventListener('click',()=>{if(cur().bg)mutate(()=>{cur().bg=null});toast('Backdrop removed')});
$('#banner').addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b)return;
  if(b.dataset.b==='keep')keepPreview();if(b.dataset.b==='cancel')cancelPreview();if(b.dataset.b==='cancelrep'){pending=null;renderBanner()}});
addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!$('#modal').hidden)return;
  const mod=e.metaKey||e.ctrlKey;
  if(mod&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?redo():undo();return}
  if(mod&&e.key.toLowerCase()==='a'){e.preventDefault();sel=new Set(cur().elements.map(x=>x.id));selChanged();return}
  if(e.key==='Escape'){if(rcOpen||rcDock){rcClose();return}if(preview)cancelPreview();else if(pending){pending=null;renderBanner()}else{sel.clear();selChanged()}return}
  if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();removeSelected();return}
  if(e.key.toLowerCase()==='s'&&!mod){doShuffle();return}
  if(e.key.startsWith('Arrow')&&sel.size){e.preventDefault();const d=e.shiftKey?10:2,els=[...sel].map(byId).filter(x=>x&&!x.locked);
    mutate(()=>els.forEach(x=>{if(e.key==='ArrowLeft')x.x-=d;if(e.key==='ArrowRight')x.x+=d;if(e.key==='ArrowUp')x.y-=d;if(e.key==='ArrowDown')x.y+=d}))}
});
const cw=$('#canvasWrap');
['dragenter','dragover'].forEach(t=>cw.addEventListener(t,e=>{e.preventDefault();cw.classList.add('drag')}));
['dragleave','drop'].forEach(t=>cw.addEventListener(t,e=>{e.preventDefault();cw.classList.remove('drag')}));
cw.addEventListener('drop',e=>handleFiles(e.dataTransfer.files));

/* ---------- layouts & shuffle (positions / size / rotation only) ---------- */
/* What a layout may move and what it has to go around. On this board every unlocked element moves and locked ones stay; the InDesign panel
   replaces layoutScope() with one that also keeps text, shapes, tiny decoration and the margins in mind.
   movable: elements; obstacles: rectangles to avoid; area: where things may go; draw: extra grey boxes for the little previews */
function layoutScope(){const P=cur();return{movable:P.elements.filter(e=>!e.locked),obstacles:P.elements.filter(e=>e.locked).map(e=>({x:e.x,y:e.y,w:e.w,h:e.h})),area:AREA,draw:[]}}
const layoutItems=els=>els.map(e=>({id:e.id,ar:e.w/e.h,wt:WT[e.type]||1,w:e.w,h:e.h,x:e.x,y:e.y,cutout:e.cutout!==undefined?!!e.cutout:e.type==='object',rigid:!!e.rigid,prot:e.prot||[]}));
function layoutPlan(kind,seed,o,quick){const sc=layoutScope();return{sc,res:arrange(kind,layoutItems(sc.movable),seed,{...o,area:sc.area,obstacles:sc.obstacles,quick:!!quick,allowTilt:!window.MUSE_PLUGIN})}}
function applyArrangement(kind,seed,o,silent){
  const P=cur(),{res}=layoutPlan(kind,seed,o),m=new Map(res.map(p=>[p.id,p]));
  if(!silent){board.classList.add('anim');clearTimeout(animT);animT=setTimeout(()=>board.classList.remove('anim'),750)}
  P.elements.forEach(e=>{const p=m.get(e.id);if(p){e.x=p.x;e.y=p.y;e.w=p.w;e.h=p.h;e.r=p.r}});
  /* layering only (not content): big photos sit underneath, small swatches/objects on top so nothing is buried */
  const rank=e=>-(WT[e.type]||1);P.elements=P.elements.map((e,i)=>[e,i]).sort((a,b)=>(rank(a[0])-rank(b[0]))||(a[1]-b[1])).map(x=>x[0]);
  if(!silent)renderBoard();
}
function previewLayout(k){if(!cur().elements.length)return;if(!preview)preview={before:snap(),k};preview.k=k;applyArrangement(k,layoutSeeds[k]||1,{});renderBanner();updateButtons();renderTab(true)}
function keepPreview(){if(!preview)return;pushUndo(preview.before);preview=null;renderBanner();afterChange();renderTab(true);toast('Layout kept — edit freely, or Undo to go back')}
function cancelPreview(){if(!preview)return;restore(preview.before);preview=null;renderBanner();afterChange();renderTab(true)}
function doShuffle(){
  const P=cur();if(P.elements.filter(e=>!e.locked).length<2){toast('Place at least two unlocked elements to shuffle');return}
  if(preview)keepPreview();
  const ks=LAYOUTS.map(l=>l.k).filter(k=>k!==lastShuffle),k=ks[Math.floor(Math.random()*ks.length)];lastShuffle=k;
  const before=snap(),ids=P.elements.map(e=>e.id).join(),types=P.elements.map(e=>JSON.stringify(e.data)).join();
  applyArrangement(k,(Math.random()*1e6)|0,{shuffle:true,mirror:Math.random()>.5,tilt:Math.random()>.5});
  /* invariant: shuffle may only move/scale/rotate — never add, remove, replace or crop */
  console.assert(ids===P.elements.map(e=>e.id).join()&&types===P.elements.map(e=>JSON.stringify(e.data)).join(),'shuffle changed content!');
  pushUndo(before);afterChange();renderTab(true);
  const b=$('#btnShuffle');b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin');
}

/* ---------- panel: context ---------- */
function renderCtx(){
  const P=cur(),prof=profile(),det=detectIndustry(prof);
  $$('#refSeg button').forEach(b=>b.classList.toggle('on',b.dataset.ref===P.ref));
  const n=refElements().length,orig=P.elements.filter(e=>e.origin==='original').length;
  $('#refNote').textContent=P.ref==='originals'?`${orig} original image${orig===1?'':'s'} · added suggestions don’t influence new ones`:P.ref==='board'?`${P.elements.length} elements on the board, originals and additions`:sel.size?`${sel.size} selected element${sel.size>1?'s':''} (shift-click to add more)`:'Select elements on the board — until then, originals are used';
  curInd=effInd(prof);
  $('#disc').innerHTML=[['auto','✦ Auto']].concat(DISCIPLINES.map(k=>[k,INDUSTRIES[k].label])).map(([k,l])=>`<button type="button" class="dchip${P.industry===k?' on':''}" role="radio" aria-checked="${P.industry===k}" data-d="${k}">${l}</button>`).join('');
  {const ts=topicState(),ids=Object.keys(TOPICS),ov=P.topics||{on:[],off:[]},shown=ids.filter(id=>ts.active.includes(id)||ts.detected.includes(id)||ov.on.includes(id)),rest=ids.filter(id=>!shown.includes(id));
   const chip=id=>{const on=ts.active.includes(id),auto=on&&ts.detected.includes(id)&&!ov.on.includes(id);return`<button type="button" class="dchip${on?' on':''}" data-tp="${id}" title="${esc(TOPICS[id].blurb||'')}">${esc(TOPICS[id].label)}${auto?' · from your page':''}</button>`};
   $('#topicBar').hidden=!ids.length; /* only the themes your page is about; the others wait behind "+ Theme" */
   $('#topics').innerHTML=shown.map(chip).join('')+(rest.length?(topicMore?rest.map(chip).join('')+'<button type="button" class="dchip more" data-tpmore="0">Fewer</button>':`<button type="button" class="dchip more" data-tpmore="1" title="Pick a theme yourself">+ Theme</button>`):'');
   $('#topicNote').textContent=ts.active.length?`Every tab follows ${ts.active.map(id=>TOPICS[id].label.toLowerCase()).join(' and ')} together with your discipline. Switch it off any time.`:shown.length?'Switched off. Click to bring it back.':'Muse reads your vibe, file names and the text on your page for its theme. No clear theme yet: press + Theme to pick one.'}
  $('#discNote').textContent=P.industry==='auto'?(det.key==='general'?'Not enough to go on yet, so suggestions are balanced. Pick a discipline any time.':`Recognised ${INDUSTRIES[det.key].label} (${Math.round(det.conf*100)}% of the signals${det.second&&det.second.s>0?`; next closest ${INDUSTRIES[det.second.k].label}`:''}). ${INDUSTRIES[det.key].blurb}`):INDUSTRIES[P.industry].blurb;
  if($('#vibe')!==document.activeElement)$('#vibe').value=P.vibe||'';
  renderVibeChips(prof);
  const ind=effInd(prof);$('#ctxSum').textContent=`${{originals:'Originals',board:'Whole board',selected:'Selection'}[P.ref]} · ${INDUSTRIES[ind].label}${P.vibe?' · “'+P.vibe.slice(0,28)+(P.vibe.length>28?'…':'')+'”':''}`;
}
function renderCtxSoft(){const P=cur();const n=refElements().length;$$('#refSeg button').forEach(b=>b.classList.toggle('on',b.dataset.ref===P.ref));
  $('#refNote').textContent=P.ref==='originals'?`${P.elements.filter(e=>e.origin==='original').length} original images · added suggestions don’t influence new ones`:P.ref==='board'?`${P.elements.length} elements on the board, originals and additions`:sel.size?`${sel.size} selected element${sel.size>1?'s':''} (shift-click to add more)`:'Select elements on the board — until then, originals are used'}
function renderVibeChips(prof){
  const v=prof.vibe;$('#vibeChips').innerHTML=v.hits.map(h=>`<span class="chip vb">${esc(h)}<button data-vx="${esc(h)}" title="Remove from vibe">×</button></span>`).join('')+v.miss.map(m=>`<span class="chip miss" title="Not in Muse’s vocabulary yet — kept in your text, but doesn’t steer suggestions">${esc(m)}?</span>`).join('');
}
function renderStale(){$('#staleChip').hidden=!stale}
let vibeT;
$('#vibe').addEventListener('input',e=>{const P=cur();P.vibe=e.target.value;save();clearTimeout(vibeT);vibeT=setTimeout(()=>{refreshAll();const h=parseVibe(P.vibe).hits.length;if(P.vibe.trim())toast(h?`Suggestions tuned to your vibe (${h} cue${h>1?'s':''} understood)`:'Vibe saved — try words like “cosy”, “coastal”, “quiet luxury”')},700)});
$('#vibeChips').addEventListener('click',e=>{const b=e.target.closest('[data-vx]');if(!b)return;const P=cur();P.vibe=P.vibe.replace(new RegExp(b.dataset.vx.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i'),'').replace(/\s+,|,\s*,/g,',').replace(/\s{2,}/g,' ').replace(/^[\s,]+|[\s,]+$/g,'');save();refreshAll()});
$('#refSeg').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cur().ref=b.dataset.ref;save();refreshAll()});
let topicMore=false;
$('#topics').addEventListener('click',e=>{const m=e.target.closest('[data-tpmore]');if(m){topicMore=m.dataset.tpmore==='1';renderCtx();return}const b=e.target.closest('[data-tp]');if(!b)return;topicMore=false;const P=cur(),id=b.dataset.tp,ts=topicState(),ov=P.topics||(P.topics={on:[],off:[]}),on=ts.active.includes(id);
  if(on){ov.on=ov.on.filter(x=>x!==id);if(ts.detected.includes(id)&&!ov.off.includes(id))ov.off.push(id)}else{ov.off=ov.off.filter(x=>x!==id);if(!ov.on.includes(id))ov.on.push(id)}
  save();refreshAll();toast(on?`${TOPICS[id].label} switched off`:`Suggestions now lead with ${TOPICS[id].label.toLowerCase()}`)});
$('#disc').addEventListener('click',e=>{const b=e.target.closest('[data-d]');if(!b)return;const P=cur(),d=b.dataset.d;if(P.industry===d)return;P.industry=d;save();refreshAll();toast(d==='auto'?'Discipline set to Auto. Muse will recognise it from your board.':`${INDUSTRIES[d].label}: now suggesting ${INDUSTRIES[d].copy.fabric.title.toLowerCase()}, ${INDUSTRIES[d].copy.object.title.toLowerCase()} and ${INDUSTRIES[d].copy.pattern.title.toLowerCase()}.`)});
$('#btnRefresh').addEventListener('click',()=>refreshAll());

/* ---------- panel: tabs ---------- */
function renderRail(){const lead=(INDUSTRIES[curInd]||{}).lead||[];$('#rail').innerHTML=TABS.map(t=>{const l=lead.includes(t.id);const miss=t.id==='refs'?refItems().filter(x=>!refDone(x.src)).length:0;return`<button data-t="${t.id}" class="${t.id===tab?'on':''}${l?' lead':''}"${l?` title="A lead tab for ${INDUSTRIES[curInd].label}"`:''}><span class="g">${t.g}</span>${t.l}${miss?`<span class="cnt warn" title="${miss} image${miss>1?'s':''} need details">${miss}</span>`:''}</button>`}).join('')}
$('#rail').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;tab=b.dataset.t;rcOpen=null;renderRail();renderTab()});
function renderTab(keepScroll){
  const body=$('#tabBody'),st=keepScroll?body.scrollTop:0;
  body.innerHTML=tab==='insights'?insightsHTML():tab==='layouts'?layoutsHTML():tab==='export'?exportHTML():tab==='refs'?refsHTML():tab==='me'?meHTML():suggestHTML(tab);
  body.scrollTop=st;if(tab==='layouts')fitThumbs();
}
const basedOn=()=>{const P=cur(),prof=profile(),ind=effInd(prof);return`Based on <b>${{originals:'original images',board:'the entire board',selected:'selected elements'}[P.ref]}</b> · <b>${INDUSTRIES[ind].label}</b>${P.vibe?` · vibe: <b>${esc(P.vibe.slice(0,40))}</b>`:''}`};
function prevHTML(c){switch(c.kind){
   case'fabric':return`<div class="prev fab">${fabricSVG(c.spec,170,128,360)}</div>`;
   case'object':case'detail':return`<div class="prev obj chk">${c.spec.photo?`<img alt="" src="${photoSrc(c.spec)}">`:objectSVG(c.spec)}</div>`; /* a detail's spec has no photo: objectSVG hands it to detailSVG */
   case'picture':return`<div class="prev"><img alt="" src="${c.spec.photo?photoSrc(c.spec):svgURI(sceneSVG(c.spec))}"></div>`;
   case'pattern':return`<div class="prev">${patternSVG(c.spec,170,128)}</div>`;
   case'backdrop':return`<div class="prev bgp">${bgSVG(c.spec)}</div>`;
   case'palette':return`<div class="strip">${c.spec.colors.map((x,i)=>`<label style="background:${x};color:${ink(x)}">${x.toUpperCase()}<input type="color" id="pc-${c.cid}-${i}" aria-label="Edit colour ${i+1}" value="${x}" data-i="${i}"></label>`).join('')}</div>`}return''}
function cardHTML(c){
  const P=cur(),noRep=c.kind==='backdrop'&&!P.bg,canRc=RC_KINDS.includes(c.kind)&&!(c.spec&&c.spec.drawn),rcOn=!!(rcOpen&&rcOpen.cid===c.cid);
  return`<div class="card${rcOn?' rc-on':''}" data-cid="${c.cid}" data-kind="${c.kind}"><div class="cx"><button data-act="like" title="More like this">♥</button><button data-act="hide" title="Not my style — hide it and learn">✕</button></div>${prevHTML(c)}<div class="ctitle">${esc(c.title)}</div>${c.use?`<div class="cuse">${esc(c.use)}</div>`:''}${c.credit?`<div class="ccredit">${esc(c.credit)}</div>`:''}<div class="cwhy">${esc(c.why)}</div>${canRc?`<div class="crc"><button type="button" data-act="recolour" class="${rcOn?'on':''}" aria-expanded="${rcOn}" title="Recolour this suggestion to suit your page">◐ ${c.spec.rc0?'Recoloured':'Recolour'}</button></div>`:''}<div class="cbtns"><button class="add" data-act="add">Add</button>${c.kind==='detail'?'':`<button class="sm" data-act="replace" ${noRep?'disabled title="No backdrop to replace yet"':''}>Replace</button>`}<button class="sm" data-act="regen">↻ Regenerate</button></div></div>`;
}
function suggestHTML(kind){
  const arr=(sugg[S.cur]||{})[kind]||[],m=kindMeta(kind),P=cur();
  if(rcOpen&&(rcOpen.kind!==kind||!arr.some(c=>c.cid===rcOpen.cid)))rcOpen=null;
  const oi=rcOpen?arr.findIndex(c=>c.cid===rcOpen.cid):-1,after=oi<0?-1:(oi%2===0?Math.min(oi+1,arr.length-1):oi); /* the editor sits under the row that holds its card */
  const cards=arr.map((c,i)=>cardHTML(c)+(i===after?rcEditorHTML(rcTargetOf('card:'+rcOpen.cid)):'')).join('');
  const empty=!P.elements.length&&!P.vibe.trim();
  return`<div class="thead"><div><h3>${m.title}</h3><p class="sub">${m.sub}</p></div><button class="mini-btn" data-act="refreshkind" data-kind="${kind}" title="Re-roll every card in this tab">↻ All</button></div>
  ${tailorLine(kind)}
  <div class="note">${basedOn()}. Nothing is placed on your board until you press <b>Add</b>.${RC_KINDS.includes(kind)?' Use <b>◐ Recolour</b> on a card to shift its colours toward your page.':''}${empty?'<br>Your board is empty, so these are general starting points — add images or describe a vibe to tailor them.':''}${kind==='backdrop'&&P.bg?`<br><button class="mini-btn danger" data-act="rmbg" style="margin-top:6px">Remove current backdrop</button>`:''}</div>
  <div class="cards ${kind==='palette'?'one':''}">${cards}</div>`;
}

/* ---------- recolour: bring a suggestion into the page's palette (your own images are never recoloured) ---------- */
let rcOpen=null,rcDock=null,rcRaf=0; /* rcOpen {kind,cid}: editor under a suggestion card · rcDock {id,before}: editor for an added item on the board */
const rcCurrent=t=>{const sp=t.spec;return t.kind==='fabric'?sp.color:t.kind==='pattern'?sp.c1:t.kind==='backdrop'?(sp.colors[1]||sp.colors[0]):(sp.tint?sp.tint.c:'#e8809f')};
function rcTargetOf(ref){const[type,id]=ref.split(':');
  if(type==='card'){const c=RC_KINDS.map(k=>findCard(k,id)).find(Boolean);return c?{ref,kind:c.kind,spec:c.spec,card:c,title:c.title}:null}
  const el=byId(id);return el&&el.data&&el.data.spec?{ref,kind:el.type,spec:el.data.spec,el,title:el.label||el.type}:null}
function rcEditorHTML(t){
  if(!t)return'';
  const sp=t.spec,k=t.kind,page=profile().colors,cur=rcCurrent(t),done=!!sp.rc0;
  const verb={fabric:'Dye the cloth',pattern:'Shades of',object:'Swap its main colour to',picture:'Tint toward',backdrop:'Shades of'}[k];
  const hint={fabric:'Pick a colour and the swatch is re-dyed.',pattern:'Pick one colour and the repeat becomes light, mid and deep shades of it.',object:'Only the item’s main colour changes; its shading and other colours stay.',picture:'A gentle colour wash over the photo. Use Amount to tune it.',backdrop:'Re-colours the page background.'}[k];
  const swatch=(n,h)=>`<button type="button" class="rcs${h.toLowerCase()===String(cur).toLowerCase()?' on':''}" data-rc="sw" data-c="${h}" style="background:${h}" title="${esc(n)} ${h}" aria-label="${esc(n)}"></button>`;
  let h=`<div class="rcbox" data-rc-ref="${t.ref}" role="group" aria-label="Recolour ${esc(t.title)}"><div class="rch"><b>◐ Recolour</b><span>${esc(hint)}</span><button type="button" class="mini-btn" data-rc="done">Done</button></div>
   <div class="rcl">${verb}</div>
   <div class="rcrow"><span class="rcn">Your page</span><div class="rcsw">${page.map(c=>swatch(colourName(c),c)).join('')}</div></div>
   <div class="rcrow"><span class="rcn">Quick</span><div class="rcsw">${RC_PRESETS.map(([n,c])=>swatch(n,c)).join('')}<label class="rcpick" title="Pick any colour"><input type="color" data-rc="pick" value="${cur}" aria-label="Pick any colour"><span>Custom</span></label></div></div>`;
  if(k==='pattern')h+=`<div class="rcl">Fine-tune</div><div class="rcchips">${[['bg','Background'],['c1','Main'],['c2','Accent']].map(([f,n])=>`<label class="rcchip"><i style="background:${sp[f]}"></i><span>${n}</span><input type="color" data-rc="slot" data-f="${f}" value="${sp[f]}" aria-label="${n} colour"></label>`).join('')}</div>`;
  if(k==='backdrop')h+=`<div class="rcl">Fine-tune</div><div class="rcchips">${sp.colors.map((c,i)=>`<label class="rcchip"><i style="background:${c}"></i><span>Colour ${i+1}</span><input type="color" data-rc="slot" data-i="${i}" value="${c}" aria-label="Colour ${i+1}"></label>`).join('')}</div>`;
  if(k==='object'||k==='picture'){const amt=Math.round((sp.tint&&sp.tint.k!=null?sp.tint.k:(k==='picture'?.6:1))*100);h+=`${k==='object'?'<div class="rcrow rcfrom" hidden></div>':''}<div class="rcrow"><span class="rcn">Amount</span><input type="range" min="10" max="100" value="${amt}" data-rc="amt" aria-label="Amount of recolour"><output>${amt}%</output></div>`}
  return h+`<div class="rcrow rcend"><button type="button" class="mini-btn" data-rc="reset" ${done?'':'disabled'}>Reset to original colours</button></div></div>`}
function rcRemember(t){const sp=t.spec;if(sp.rc0)return;sp.rc0=t.kind==='fabric'?{color:sp.color}:t.kind==='pattern'?{bg:sp.bg,c1:sp.c1,c2:sp.c2}:t.kind==='backdrop'?{colors:[...sp.colors]}:{}} /* remembers the original look so Reset can restore it */
function rcSetMain(t,hex){const sp=t.spec;rcRemember(t);
  if(t.kind==='fabric')sp.color=hex;
  else if(t.kind==='pattern')Object.assign(sp,shadesOf(hex));
  else if(t.kind==='backdrop')sp.colors=shadesLadder(hex,sp.colors.length);
  else sp.tint={c:hex,k:sp.tint&&sp.tint.k!=null?sp.tint.k:(t.kind==='picture'?.6:1),...(t.kind==='picture'?{m:'tint'}:{})};
  rcChanged(t)}
function rcSetSlot(t,f,i,hex){const sp=t.spec;rcRemember(t);if(t.kind==='pattern')sp[f]=hex;else if(t.kind==='backdrop')sp.colors[i]=hex;rcChanged(t)}
function rcSetAmount(t,v){const sp=t.spec;if(!sp.tint)return;sp.tint.k=v/100;rcChanged(t)}
function rcSetFrom(t,i){const sp=t.spec;if(!sp.tint)return;rcRemember(t);sp.tint.from=i;rcChanged(t)}
function rcReset(t){const sp=t.spec,o=sp.rc0;if(!o)return;if(t.kind==='object'||t.kind==='picture')delete sp.tint;else Object.assign(sp,cp(o));delete sp.rc0;rcChanged(t)}
function rcChanged(t){
  if(t.kind==='fabric'){const nm=(FABRICS.find(f=>f.id===t.spec.fab)||{name:'cloth'}).name.replace('metallic ',''),ttl=`${colourName(t.spec.color)} ${nm}`;if(t.card)t.card.title=ttl;if(t.el)t.el.label=ttl}
  clearTimeout(rcRaf);rcRaf=setTimeout(()=>rcPaint(t),20);rcPaint(t,true)}
function rcPaint(t,quick){
  if(t.card){const n=document.querySelector(`#tabBody .card[data-cid="${t.card.cid}"]`);if(n&&!quick){const p=n.querySelector('.prev');if(p)p.outerHTML=prevHTML(t.card);const ti=n.querySelector('.ctitle');if(ti)ti.textContent=t.card.title;const b=n.querySelector('[data-act=recolour]');if(b)b.textContent='◐ '+(t.spec.rc0?'Recoloured':'Recolour')}}
  if(t.el&&!quick){renderBoard();renderSelBar();save()}
  rcSyncBox(t)}
function rcSyncBox(t){const box=document.querySelector(`.rcbox[data-rc-ref="${t.ref}"]`);if(!box)return;const cur=String(rcCurrent(t)).toLowerCase();
  box.querySelectorAll('.rcs[data-rc=sw]').forEach(b=>b.classList.toggle('on',b.dataset.c.toLowerCase()===cur));
  box.querySelectorAll('input[data-rc=slot]').forEach(i=>{const v=i.dataset.f?t.spec[i.dataset.f]:t.spec.colors[+i.dataset.i];if(v&&i.value!==v)i.value=v;const sw=i.parentElement.querySelector('i');if(sw)sw.style.background=v});
  const pk=box.querySelector('input[data-rc=pick]');if(pk&&pk!==document.activeElement&&pk.value!==rcCurrent(t))pk.value=rcCurrent(t);
  const rs=box.querySelector('[data-rc=reset]');if(rs)rs.disabled=!t.spec.rc0;
  const fr=box.querySelector('.rcfrom');if(fr){const PP=t.spec.photo&&_rcPrep.get(t.spec.photo),cl=(PP&&PP.clusters)||[],show=t.kind==='object'&&!!t.spec.tint&&t.spec.tint.m!=='tint'&&cl.length>1;fr.hidden=!show;if(show){const cu=t.spec.tint.from||0;fr.innerHTML=`<span class="rcn">Changing</span><div class="rcsw">${cl.map((c,i)=>`<button type="button" class="rcs${i===cu?' on':''}" data-rc="from" data-i="${i}" style="background:${hsl(c.h0,c.s0,c.l0)}" title="Recolour this colour instead" aria-label="Colour ${i+1}"></button>`).join('')}<span class="rcn" style="min-width:0">${cl.length>1?'pick which colour changes':''}</span></div>`}}
  const am=box.querySelector('[data-rc=amt]');if(am&&t.spec.tint){const v=Math.round((t.spec.tint.k==null?1:t.spec.tint.k)*100);if(+am.value!==v)am.value=v;am.nextElementSibling.textContent=v+'%'}}
function rcToggleCard(c){if(rcOpen&&rcOpen.cid===c.cid){rcClose();return}rcCloseDock();rcOpen={kind:c.kind,cid:c.cid};renderTab(true);const n=document.querySelector(`.rcbox[data-rc-ref="card:${c.cid}"]`);if(n&&n.scrollIntoView)n.scrollIntoView({block:'nearest'})}
function rcOpenDock(el){
  if(el.origin!=='added'){toast('Your own images are never recoloured — only suggestions you added can be');return}
  if(!RC_KINDS.includes(el.type)||!el.data||!el.data.spec)return;
  if(rcOpen){rcOpen=null;renderTab(true)}
  rcCloseDock();rcDock={id:el.id,before:snap()};rcRenderDock()}
function rcRenderDock(){const box=$('#rcDock'),el=rcDock&&byId(rcDock.id);if(!el){box.hidden=true;box.innerHTML='';return}box.innerHTML=`<div class="rcdh">Recolouring <b>${esc(el.label||el.type)}</b> on your page</div>`+rcEditorHTML(rcTargetOf('el:'+el.id));box.hidden=false}
function rcCloseDock(){if(!rcDock)return;const d=rcDock;rcDock=null;const box=$('#rcDock');box.hidden=true;box.innerHTML='';if(snap()!==d.before)pushUndo(d.before);afterChange()}
function rcClose(){if(rcOpen){rcOpen=null;renderTab(true)}rcCloseDock()}
function rcDockSync(){if(rcDock&&!(sel.size===1&&sel.has(rcDock.id)&&byId(rcDock.id)))rcCloseDock()}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-rc]');if(!b||b.tagName==='INPUT')return;const box=b.closest('.rcbox');if(!box)return;const t=rcTargetOf(box.dataset.rcRef);if(!t)return;
  const a=b.dataset.rc;if(a==='sw')rcSetMain(t,b.dataset.c);else if(a==='from')rcSetFrom(t,+b.dataset.i);else if(a==='reset')rcReset(t);else if(a==='done')rcClose()});
document.addEventListener('input',e=>{const i=e.target;if(!i.matches||!i.matches('input[data-rc]'))return;const box=i.closest('.rcbox'),t=box&&rcTargetOf(box.dataset.rcRef);if(!t)return;
  if(i.dataset.rc==='pick')rcSetMain(t,i.value);else if(i.dataset.rc==='slot')rcSetSlot(t,i.dataset.f,i.dataset.i==null?null:+i.dataset.i,i.value);else if(i.dataset.rc==='amt')rcSetAmount(t,+i.value)});
function insightsHTML(){
  const P=cur(),prof=profile(),det=detectIndustry(prof),ind=effInd(prof),origs=P.elements.filter(e=>e.origin==='original'),refIds=new Set(refElements().map(e=>e.id));
  let h=`<h3>Insights</h3><p class="sub">What Muse sees in your references. Edit any tag — suggestions follow what <i>you</i> say it is.</p>`;
  if(!origs.length&&prof.empty)return h+`<div class="note"><b>Nothing to analyse yet.</b> Place an image on the page (or load a sample set from <i>Sample images</i> in the toolbar). Muse reads images the moment they appear and never changes them.</div>`;
  h+=`<div class="note">${basedOn()}</div><h4>Palette</h4><div class="bigstrip">${prof.colors.map(c=>`<i style="background:${c}" title="${colourName(c)} ${c}"></i>`).join('')}</div><div class="chips">${prof.colors.map(c=>`<span class="chip">${colourName(c)}</span>`).join('')}</div>`;
  h+=`<h4>Discipline</h4><div class="chips"><span class="chip vb">${INDUSTRIES[ind].label}${P.industry==='auto'&&det.key!=='general'?` · auto ${Math.round(det.conf*100)}%`:''}</span></div><p class="sub" style="margin-top:6px">${INDUSTRIES[ind].blurb}${(INDUSTRIES[ind].lead||[]).length?` Lead tabs: ${INDUSTRIES[ind].lead.map(k=>TABS.find(t=>t.id===k).l).join(' · ')}.`:''}</p>${['fabric','object','pattern','picture','palette'].map(k=>{const nm=tailorNames(k,ind,5);return nm.length?`<div class="group"><div class="gname">${esc(((INDUSTRIES[ind].copy||{})[k]||KIND_META[k]).title)}</div><div class="chips">${nm.map(n=>`<span class="chip">${esc(n)}</span>`).join('')}</div></div>`:''}).join('')}`;
  h+=`<h4>Reading</h4>`;
  GROUPS.forEach(g=>{const l=Object.entries(prof.tags).filter(([t,w])=>GROUP_OF[t]===g&&w>.3).sort((a,b)=>b[1]-a[1]).slice(0,7);if(!l.length)return;const mx=l[0][1];
    h+=`<div class="group"><div class="gname">${GROUP_LABEL[g]}</div><div class="chips">${l.map(([t,w])=>`<span class="chip g-${g}" style="opacity:${.55+.45*w/mx}">${t}</span>`).join('')}</div></div>`});
  if(origs.length){h+=`<h4>Per image · ${origs.length} original${origs.length>1?'s':''} (never modified)</h4>`;
    origs.forEach(e=>{const a=e.analysis;h+=`<div class="imgcard" data-img="${e.id}"><div><img alt="" src="${e.data.src}"></div><div style="min-width:0"><div class="nm">${esc(e.data.name)}${refIds.has(e.id)?'':' <span class="opt">(not in reference)</span>'}</div>`;
      if(!a)h+=`<div class="sub" style="margin:4px 0">Analysing…</div>`;
      else{h+=`<div class="dots">${a.palette.map(p=>`<i style="background:${p.hex};flex:${Math.max(1,p.pct)}" title="${p.hex} · ${p.pct}%"></i>`).join('')}</div><div class="chips">${GROUPS.flatMap(g=>(a[g]||[]).map(t=>`<span class="chip g-${g}">${t}<button data-act="rmtag" data-g="${g}" data-t="${t}" title="Remove tag">×</button></span>`)).join('')}<input class="addtag" id="tag-${e.id}" aria-label="Add a tag" list="vocabList" placeholder="+ tag" data-img="${e.id}"></div>`}
      h+=`</div></div>`})}
  return h;
}
function layoutsHTML(){
  const P=cur(),n=P.elements.length;
  let h=`<h3>Layout directions</h3><p class="sub">Same images, same ideas — only composition, spacing, scale and arrangement change. Click a direction to preview it on your page.</p>
  <button class="shuffle wide" data-act="shuffle"><span class="ico">⤮</span> Shuffle</button>
  <div class="note"><b>Shuffle</b> rearranges what is already on the page — never adds, removes, replaces or crops. Lock (🔒) any element to pin it. Add something from a tab, then Shuffle again whenever you like.</div>`;
  if(n<2)return h+`<div class="note">Place at least two elements to see layout directions.</div>`;
  const sc=layoutScope(),items=layoutItems(sc.movable),still=sc.draw.map(o=>`<div class="obst" style="left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px"></div>`).join('');
  h+=`<div class="lgrid">`+LAYOUTS.map(L=>{
    const seed=layoutSeeds[L.k]||1,m=new Map(arrange(L.k,items,seed,{area:sc.area,obstacles:sc.obstacles,quick:true,allowTilt:!window.MUSE_PLUGIN}).map(p=>[p.id,p]));
    const inner=still+P.elements.map(e=>{const p=m.get(e.id)||e;return`<div class="el t-${e.type}" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;transform:rotate(${p.r||0}deg)">${elHTML({...e,w:p.w,h:p.h})}</div>`}).join('');
    return`<div><button class="lcard ${preview&&preview.k===L.k?'on':''}" data-act="lay" data-k="${L.k}"><div class="lthumb"><div class="mini"><div style="position:absolute;inset:0">${P.bg?bgSVG(P.bg):''}</div>${inner}</div></div><div class="lname">${L.name}</div><div class="ldesc">${L.desc}</div></button><div class="lrow"><button data-act="layvar" data-k="${L.k}" title="Same direction, different arrangement">↻ Vary</button></div></div>`}).join('')+`</div>`;
  return h;
}
function fitThumbs(){$$('.lthumb').forEach(t=>t.firstElementChild.style.transform=`scale(${t.clientWidth/BW})`)}
function meHTML(){
  const P=cur(),pr=P.prefs,list=Object.entries(pr.tags).filter(([,w])=>Math.abs(w)>.05).sort((a,b)=>b[1]-a[1]);
  return`<h3>Me · this project</h3><p class="sub">Muse remembers your taste <b>per project</b> — “${esc(P.name)}” never leaks into your other boards.</p>
  <label class="toggle"><input type="checkbox" id="learnTog" ${pr.learn?'checked':''}> Learn from what I add, like and hide</label>
  <h4>Learned so far</h4>
  ${list.length?`<div class="chips">${list.map(([t,w])=>`<span class="chip ${w>0?'vb':'miss'}" title="${w>0?'Prefers':'Avoids'} ${t}">${t} ${w>0?'+':'−'}${Math.abs(w).toFixed(1)}<button data-act="forget" data-t="${t}" title="Forget">×</button></span>`).join('')}</div><p class="sub" style="margin-top:6px">Applies the next time you regenerate or refresh.</p>`:`<div class="note">Nothing learned yet. Press <b>Add</b>, ♥ or ✕ on suggestions and Muse will adapt.</div>`}
  <h4>Hidden suggestions</h4><div class="row"><span class="sub" style="margin:0;align-self:center">${pr.hidden.length} hidden</span>${pr.hidden.length?`<button class="mini-btn" data-act="unhide">Restore all</button>`:''}</div>
  <h4>Reset</h4><div class="row"><button class="mini-btn danger" data-act="resetprefs">Reset this project’s preferences</button><button class="mini-btn danger" data-act="resetctx">Clear vibe &amp; discipline</button><button class="mini-btn danger" data-act="resetall">Reset all projects’ preferences</button></div>
  <div class="note">Resets never touch your board, originals or backdrop.</div>`;
}
/* panel event delegation */
$('#tabBody').addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const act=b.dataset.act,P=cur(),card=b.closest('.card');if(act.startsWith('exp-')){runExport(act,b);return}if(act==='ref-copy'||act==='ref-dl'||act==='ref-docx'){refAction(act);return}
  if(card){const kind=card.dataset.kind,c=findCard(kind,card.dataset.cid);if(!c)return;
    if(act==='add')addCard(c);if(act==='replace')startReplace(c);if(act==='regen')regenCard(kind,c.cid);if(act==='recolour')rcToggleCard(c);
    if(act==='like'){learn(c.tags,1.2);toast('Noted — more like this on next refresh')}
    if(act==='hide'){learn(c.tags,-1);P.prefs.hidden.push(kind+':'+String(c.key).split('~')[0]);save();regenCard(kind,c.cid,true);toast('Hidden — Muse will avoid it (restore in Me)')}
    return}
  if(act==='refreshkind'){const k=b.dataset.kind,prof=profile(),ind=effInd(prof),r=mulberry((Math.random()*1e9)|0),used=new Set(),arr=[];for(let i=0;i<cardCount(k,ind);i++){const c=makeCard(k,prof,ind,r,used,P,true,i);if(!c)break;used.add(c.key);arr.push(c)}sugg[P.id][k]=arr;renderTab(true)}
  if(act==='rmbg')mutate(()=>{P.bg=null});
  if(act==='shuffle')doShuffle();
  if(act==='lay')previewLayout(b.dataset.k);
  if(act==='layvar'){const k=b.dataset.k;layoutSeeds[k]=(layoutSeeds[k]||1)+1;previewLayout(k)}
  if(act==='rmtag'){const el=byId(b.closest('.imgcard').dataset.img),g=b.dataset.g;mutate(()=>{el.analysis[g]=el.analysis[g].filter(t=>t!==b.dataset.t)});refreshAll()}
  if(act==='forget'){delete P.prefs.tags[b.dataset.t];save();renderTab(true)}
  if(act==='unhide'){P.prefs.hidden=[];save();refreshAll()}
  if(act==='resetprefs')confirmBox('Reset preferences?',`Muse will forget everything it learned for “${esc(P.name)}”, including hidden suggestions.`,'Reset',()=>{P.prefs={learn:P.prefs.learn,tags:{},hidden:[]};save();refreshAll();toast('Project preferences reset')});
  if(act==='resetctx')confirmBox('Clear vibe & discipline?','Your vibe prompt and discipline choice for this project will be cleared.','Clear',()=>{P.vibe='';P.industry='auto';save();refreshAll();toast('Vibe and discipline cleared')});
  if(act==='resetall')confirmBox('Reset all projects?','Preferences and hidden suggestions are cleared in every project. Boards are not touched.','Reset all',()=>{S.projects.forEach(p=>p.prefs={learn:p.prefs.learn,tags:{},hidden:[]});save();refreshAll();toast('All preferences reset')});
});
$('#tabBody').addEventListener('input',e=>{
  const i=e.target;if(i.type==='color'&&i.closest('.card')){const card=i.closest('.card'),c=findCard('palette',card.dataset.cid);if(!c)return;c.spec.colors[+i.dataset.i]=i.value;const l=i.parentElement;l.style.background=i.value;l.style.color=ink(i.value);l.firstChild.nodeValue=i.value.toUpperCase()}
  if(i.id==='learnTog'){cur().prefs.learn=i.checked;save()}
});
$('#tabBody').addEventListener('keydown',e=>{
  if(e.target.classList.contains('addtag')&&e.key==='Enter'){const t=e.target.value.trim().toLowerCase();if(!t)return;const el=byId(e.target.dataset.img),g=GROUP_OF[t]||'themes';mutate(()=>{if(!el.analysis[g].includes(t))el.analysis[g].push(t)});refreshAll();toast(`Tagged “${t}” — suggestions updated`)}
});

/* ---------- projects ---------- */
function renderProjects(){$('#projSel').innerHTML=S.projects.map(p=>`<option value="${p.id}" ${p.id===S.cur?'selected':''}>${esc(p.name)}</option>`).join('')}
function switchProject(id){if(preview)cancelPreview();S.cur=id;sel.clear();pending=null;bgSig='';for(const[,n]of nodes)n.remove();nodes.clear();save();renderAll();refreshAll()}
$('#projSel').addEventListener('change',e=>switchProject(e.target.value));
$('#projNew').addEventListener('click',()=>modal({title:'New project',body:'<p>Each project has its own board and its own remembered preferences.</p><input id="npn" placeholder="e.g. Autumn campaign — promotion">',buttons:[{label:'Cancel'},{label:'Create',cls:'pri',fn:b=>{const n=$('#npn').value.trim()||'Untitled project',p=newProject(n);S.projects.push(p);switchProject(p.id)}}]}));
$('#projMenu').addEventListener('click',()=>{const P=cur();modal({title:'Project',body:`<input id="rpn" value="${esc(P.name)}">`,buttons:[{label:'Delete project',cls:'dng',disabled:S.projects.length<2,fn:()=>{confirmBox('Delete project?',`“${esc(P.name)}” and its board will be removed from this prototype. This can’t be undone.`,'Delete',()=>{S.projects=S.projects.filter(p=>p.id!==P.id);switchProject(S.projects[0].id)})}},{label:'Cancel'},{label:'Save name',cls:'pri',fn:()=>{P.name=$('#rpn').value.trim()||P.name;save();renderProjects()}}]})});

/* ---------- host simulation ---------- */
function applyHost(){
  const h=HOSTS[S.host];$('#app').dataset.host=S.host;$('#hbBadge').textContent=h.badge;$('#hbName').textContent=h.name;
  $('#hbMenu').innerHTML=h.menu.map((m,i)=>`<span class="${i===h.menu.length-1?'on':''}">${m}</span>`).join('');
  $('#docName').textContent=h.doc;$('#extNote').textContent=h.ext;$('#hostSel').value=S.host;
  $('#tools').innerHTML=['↖','▭','T','✎','◯','✋','⌕'].map(x=>`<span>${x}</span>`).join('');updateStatus();setTimeout(fitBoard,0);
}
$('#hostSel').innerHTML=Object.entries(HOSTS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('');
$('#hostSel').addEventListener('change',e=>{S.host=e.target.value;save();applyHost();toast(`Muse is now docked inside ${HOSTS[S.host].name} — same panel, same project`)});
$('#btnInsert').addEventListener('click',()=>$('#fileIn').click());
$('#fileIn').addEventListener('change',e=>{handleFiles(e.target.files);e.target.value=''});
$('#sampleMenu').innerHTML=SAMPLE_SETS.map(s=>`<button data-set="${s.id}">${s.name}<small>${s.sub}</small></button>`).join('');
$('#btnSamples').addEventListener('click',e=>{e.stopPropagation();$('#sampleMenu').hidden=!$('#sampleMenu').hidden});
$('#sampleMenu').addEventListener('click',e=>{const b=e.target.closest('[data-set]');if(b){$('#sampleMenu').hidden=true;addSampleSet(b.dataset.set)}});
addEventListener('click',e=>{if(!e.target.closest('.menuwrap'))$('#sampleMenu').hidden=true});
$('#btnUndo').addEventListener('click',undo);$('#btnRedo').addEventListener('click',redo);
$('#btnShuffle').addEventListener('click',doShuffle);
$('#btnLayouts').addEventListener('click',()=>{S.panel=true;$('#muse').classList.remove('closed');$('#launcher').hidden=true;tab='layouts';renderRail();renderTab()});
$('#mClose').addEventListener('click',()=>{$('#muse').classList.add('closed');$('#launcher').hidden=false;setTimeout(fitBoard,280)});
$('#launcher').addEventListener('click',()=>{$('#muse').classList.remove('closed');$('#launcher').hidden=true;setTimeout(fitBoard,280)});

/* ---------- export: take results into InDesign (swatches, cut-outs, board snapshot, zip) ---------- */
const exp={board:true,images:true,suggested:false,scope:'added',res:1600,svg:true};
const EXP_RES=[[1000,'Draft · 1000 px'],[1600,'Standard · 1600 px'],[2400,'High · 2400 px']];
function aseGroups(){
  const P=cur(),g=[],seen={},uniq=n=>{seen[n]=(seen[n]||0)+1;return seen[n]>1?`${n} ${seen[n]}`:n};
  if(exp.board)P.elements.filter(e=>e.type==='palette').forEach(e=>g.push({name:uniq(`Muse ${e.label||'palette'}`),colors:e.data.colors}));
  if(exp.images)P.elements.filter(e=>e.origin==='original'&&e.analysis).forEach(e=>g.push({name:uniq(`Muse ${e.data.name.replace(/\.[a-z0-9]+$/i,'').slice(0,28)}`),colors:e.analysis.palette.map(p=>p.hex)}));
  if(exp.suggested)((sugg[P.id]||{}).palette||[]).forEach(c=>g.push({name:uniq(`Muse ${c.title}`.slice(0,40)),colors:c.spec.colors}));
  return g.filter(x=>x.colors.length);
}
function exportElements(){
  const P=cur(),selAdded=[...sel].map(byId).filter(e=>e&&e.origin==='added'),added=P.elements.filter(e=>e.origin==='added');
  const scope=exp.scope==='selected'&&selAdded.length?'selected':'added';
  return{scope,list:scope==='selected'?selAdded:added,selN:selAdded.length,addedN:added.length};
}
const loadImg=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error('Could not draw one of the elements'));im.src=src});
const sized=(svg,w,h)=>svg.replace('<svg ',`<svg width="${Math.round(w)}" height="${Math.round(h)}" `);
async function svgCanvas(svg,w,h){const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(await loadImg(svgURI(sized(svg,w,h))),0,0,c.width,c.height);return c}
const canvasBlob=(c,type,q)=>new Promise(r=>c.toBlob(r,type,q));
const blobBytes=async b=>new Uint8Array(await b.arrayBuffer());
const dimsFor=(ar,L)=>ar>=1?[L,Math.round(L/ar)]:[Math.round(L*ar),L];
const dataURLBytes=u=>{const b=atob(u.split(',')[1]);const o=new Uint8Array(b.length);for(let i=0;i<b.length;i++)o[i]=b.charCodeAt(i);return o};
function paletteCanvas(colors,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),n=colors.length,cw=w/n;
  colors.forEach((col,i)=>{x.fillStyle=col;x.fillRect(Math.round(i*cw),0,Math.ceil(cw),h);x.fillStyle=ink(col);x.font=`600 ${Math.round(h*.09)}px ui-monospace,Menlo,monospace`;x.textAlign='center';x.fillText(col.toUpperCase(),i*cw+cw/2,h-h*.08)});return c}
async function elementFiles(el,L,withSvg){
  const base=slug(el.label||el.type),out=[],d=el.data,ar=el.w/el.h,[w,h]=dimsFor(ar,L),png=async c=>blobBytes(await canvasBlob(c,'image/png'));
  if(el.type==='object'&&d.spec.photo){const im=await loadImg(await photoSrcAsync(d.spec)),c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;c.getContext('2d').drawImage(im,0,0);out.push({name:`${base}.png`,data:await png(c)})}
  else if(el.type==='fabric')out.push({name:`${base}.png`,data:await png(await svgCanvas(fabricSVG(d.spec,el.w,el.h,Math.max(w,h)),w,h))});
  else if(el.type==='object'&&d.spec.drawn&&typeof drawnSVG==='function'){const k=drawnDims(d.spec.drawn),sc=Math.max(1,L/Math.max(k.w,k.h)),W=Math.round(k.w*sc),H=Math.round(k.h*sc);out.push({name:`${base}.png`,data:await png(await svgCanvas(drawnSVG(d.spec),W,H))});if(withSvg)out.push({name:`${base}.svg`,data:new TextEncoder().encode(drawnSVG(d.spec,[k.w,k.h]))})} /* an object Muse drew for the discipline */
  else if(el.type==='object'&&d.spec.detail){const k=detailDims(d.spec.detail),sc=Math.max(1,L/Math.max(k.w,k.h)),W=Math.round(k.w*sc),H=Math.round(k.h*sc);out.push({name:`${base}.png`,data:await png(await svgCanvas(detailSVG(d.spec),W,H))});if(withSvg)out.push({name:`${base}.svg`,data:new TextEncoder().encode(detailSVG(d.spec,[k.w,k.h]))})} /* drawn at its own shape, not squeezed into a square */
  else if(el.type==='object'&&!d.spec.photo){out.push({name:`${base}.png`,data:await png(await svgCanvas(objectSVG(d.spec),L,L))});if(withSvg)out.push({name:`${base}.svg`,data:new TextEncoder().encode(sized(objectSVG(d.spec),800,800))})}
  else if(el.type==='pattern'){const k=d.spec.scale||1,T=Math.min(L,1200);out.push({name:`${base}.png`,data:await png(await svgCanvas(patternSVG(d.spec,el.w,el.h),w,h))});out.push({name:`${base}-seamless-tile.png`,data:await png(await svgCanvas(patternSVG(d.spec,40*k,40*k),T,T))})}
  else if(el.type==='picture'){const p=d.spec.photo&&photoById(d.spec.photo);if(p)out.push({name:`${base}.jpg`,data:dataURLBytes(await photoSrcAsync(d.spec))});else out.push({name:`${base}.jpg`,data:await blobBytes(await canvasBlob(await svgCanvas(sceneSVG(d.spec),...dimsFor(sceneAR(d.spec),L)),'image/jpeg',.92))})}
  else if(el.type==='palette')out.push({name:`${base}.png`,data:await png(paletteCanvas(d.colors,L,Math.round(L/ar)))});
  return out;
}
async function boardCanvas(k){ /* whole board, composited the way it looks on screen (k = pixels per board unit) */
  const P=cur(),c=document.createElement('canvas');c.width=BW*k;c.height=BH*k;const x=c.getContext('2d');
  x.fillStyle='#fdfcfa';x.fillRect(0,0,c.width,c.height);
  if(P.bg)x.drawImage(await loadImg(svgURI(sized(bgSVG(P.bg),c.width,c.height))),0,0,c.width,c.height);
  for(const e of P.elements){
    const w=e.w*k,h=e.h*k;x.save();x.translate((e.x+e.w/2)*k,(e.y+e.h/2)*k);x.rotate(e.r*Math.PI/180);
    const shadow=(a,blur,dy)=>{x.shadowColor=`rgba(0,0,0,${a})`;x.shadowBlur=blur*k;x.shadowOffsetY=dy*k},noShadow=()=>{x.shadowColor='transparent';x.shadowBlur=0;x.shadowOffsetY=0};
    if(e.type==='image'||e.type==='picture'){
      const im=await loadImg(e.type==='image'?e.data.src:(e.data.spec.photo?await photoSrcAsync(e.data.spec):svgURI(sceneSVG(e.data.spec))));
      shadow(.22,18,4);x.fillStyle='#fff';x.fillRect(-w/2-6*k,-h/2-6*k,w+12*k,h+12*k);noShadow();x.drawImage(im,-w/2,-h/2,w,h);
    }else if(e.type==='palette'){
      shadow(.2,14,4);x.fillStyle='#fff';x.fillRect(-w/2,-h/2,w,h);noShadow();
      const pad=5*k,n=e.data.colors.length,cw2=(w-2*pad)/n;
      e.data.colors.forEach((col,i)=>{x.fillStyle=col;x.fillRect(-w/2+pad+i*cw2,-h/2+pad,cw2,h-2*pad);x.fillStyle=ink(col);x.font=`600 ${10*k}px ui-monospace,Menlo,monospace`;x.textAlign='center';x.fillText(col.toUpperCase(),-w/2+pad+i*cw2+cw2/2,h/2-pad-6*k)});
    }else{
      const photoObj=e.type==='object'&&e.data.spec.photo,svg=photoObj?null:(e.type==='fabric'?fabricSVG(e.data.spec,e.w,e.h,Math.max(w,h)):e.type==='object'?objectSVG(e.data.spec):patternSVG(e.data.spec,e.w,e.h));
      const im=await loadImg(photoObj?await photoSrcAsync(e.data.spec):svgURI(sized(svg,w,h)));
      if(e.type==='object')shadow(.28,7,6);else if(e.type==='pattern')shadow(.22,14,4);
      x.drawImage(im,-w/2,-h/2,w,h);
    }
    x.restore();
  }
  return c;
}
function readmeText(parts){
  const P=cur(),steps=[];
  if(parts.ase)steps.push('Swatches (swatches.ase)\n   Swatches panel > panel menu > Load Swatches... > choose swatches.ase.\n   They arrive as RGB swatches whose names start with "Muse". For a CMYK print document,\n   double-click a swatch and change Color Mode to CMYK.');
  if(parts.elements)steps.push('Images (elements folder)\n   File > Place... (Cmd+D) and pick files. PNG files keep their transparent areas and cut\n   edges. Objects also come as SVG vector files you can recolour. "seamless-tile" files are\n   single repeats of a pattern.');
  if(parts.board)steps.push('Board snapshot (board.png)\n   Place it on the pasteboard as a visual reference.');
  if(parts.refs)steps.push('Credits (references.txt)\n   The references for the images on your board, in the style you chose in the References tab.\n   Paste them into your bibliography.');
  return`Muse export - ${P.name}\nExported ${new Date().toISOString().slice(0,10)}\n\nUSING THESE FILES IN INDESIGN\n\n${steps.map((t,i)=>`${i+1}. ${t}`).join('\n\n')}\n\nYour original images are never included; they stay in your own files.\n`;
}
let DL=null; /* the shared page's "downloads" capability (the viewer confirms each save); null in the local copy */
if(window.claude&&window.claude.use)window.claude.use('downloads').then(d=>{DL=d;if(tab==='export'||tab==='refs')renderTab(true)}).catch(()=>{});
async function saveBlob(blob,name){
  if(DL){
    let file=name,data=blob;
    if(/\.ase$/i.test(name)){ /* .ase is not an allowed file type on the shared page, so it travels inside a zip */
      data=zipStore([{name,data:new Uint8Array(await blob.arrayBuffer())},{name:'README.txt',data:new TextEncoder().encode('In InDesign: open the Swatches panel menu, choose Load Swatches…, then pick the .ase file from this zip.\n')}]);file=name.replace(/\.ase$/i,'.zip');
    }
    try{await DL.save({filename:file,data});return{ok:true,name:file}}catch(e){return{ok:false,code:e&&e.code,name:file}}
  }
  if(window.claude)return{ok:false,code:'unavailable',name}; /* a page view that cannot save files */
  const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);return{ok:true,name};
}
const afterSave=(r,ok)=>{if(r.ok)toast(ok);else if(r.code==='declined')toast('Not saved. You can try again any time.');else toast('This view can’t save files. Use Copy hex codes or Copy list instead.')};
async function copyText(t){try{await navigator.clipboard.writeText(t)}catch(e){const ta=document.createElement('textarea');ta.value=t;ta.style.cssText='position:fixed;opacity:0';document.body.append(ta);ta.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}ta.remove();if(!ok)throw new Error('Clipboard is blocked here — select the codes and copy them by hand')}}
async function runExport(act,btn){
  const P=cur(),proj=slug(P.name),busy=t=>{btn.disabled=true;btn.textContent=t};
  try{
    if(act==='exp-copy'){await copyText(aseGroups().map(x=>`${x.name}: ${x.colors.map(c=>c.toUpperCase()).join(', ')}`).join('\n'));toast('Hex codes copied');return}
    if(act==='exp-ase'){afterSave(await saveBlob(new Blob([makeASE(aseGroups())],{type:'application/octet-stream'}),`${proj}-swatches.ase`),DL?'Swatches saved in a zip. Unzip it, then in InDesign: Swatches panel menu > Load Swatches…':'Swatches saved. In InDesign: Swatches panel menu > Load Swatches…');return}
    if(act==='exp-board'){busy('Rendering…');afterSave(await saveBlob(await canvasBlob(await boardCanvas(2),'image/png'),`${proj}-board.png`),'Board image saved');return}
    const all=act==='exp-all',files=[],{list}=exportElements(),g=aseGroups();
    if(all){if(g.length)files.push({name:'swatches.ase',data:makeASE(g)});busy('Rendering board…');files.push({name:'board.png',data:await blobBytes(await canvasBlob(await boardCanvas(2),'image/png'))})}
    let i=0;for(const el of list){busy(`Rendering ${++i} of ${list.length}…`);for(const f of await elementFiles(el,exp.res,exp.svg))files.push({name:`elements/${String(i).padStart(2,'0')}-${f.name}`,data:f.data})}
    const refTxt=allRefsHTML(P.refStyle||'harvard').map(refPlain).join('\n\n');if(refTxt)files.push({name:'references.txt',data:new TextEncoder().encode(refTxt+'\n')});
    files.push({name:'README.txt',data:new TextEncoder().encode(readmeText({ase:all&&g.length>0,board:all,elements:list.length>0,refs:!!refTxt}))});
    afterSave(await saveBlob(zipStore(files),`${proj}-${all?'everything':'elements'}.zip`),`Saved ${files.length-1} file${files.length>2?'s':''} in a zip. Unzip, then use Place in InDesign`);
  }catch(err){console.error(err);toast('Export failed: '+(err.message||'see the console'))}
  finally{renderTab(true)}
}
function openExport(){if([...sel].map(byId).some(e=>e&&e.origin==='added'))exp.scope='selected';$('#muse').classList.remove('closed');$('#launcher').hidden=true;tab='export';renderRail();renderTab();setTimeout(fitBoard,280)}
function exportHTML(){
  const P=cur(),g=aseGroups(),{scope,list,selN,addedN}=exportElements();
  const nBoard=P.elements.filter(e=>e.type==='palette').length,nImg=P.elements.filter(e=>e.origin==='original'&&e.analysis).length,nSug=((sugg[P.id]||{}).palette||[]).length;
  const selOrig=[...sel].map(byId).filter(e=>e&&e.origin==='original').length;
  const ck=(k,l)=>`<label class="toggle"><input type="checkbox" id="exp-${k}" data-exp="${k}" ${exp[k]?'checked':''}> ${l}</label>`;
  const ftype=e=>e.type==='object'?(exp.svg?'PNG + SVG':'PNG'):e.type==='picture'?'JPG':e.type==='pattern'?'PNG + tile':'PNG';
  const none=!P.elements.length;
  return`<h3>Export</h3><p class="sub">Take what you’ve chosen into your real InDesign document. Exporting never changes your board or your original images.</p>
  <div class="note"><b>In InDesign:</b> use <i>Load Swatches…</i> in the Swatches panel menu for colours, and <i>File › Place</i> (⌘D) for images. Your originals aren’t exported; they stay in your own files.</div>
  <h4>Colour swatches · .ase</h4>
  ${ck('board',`Palettes on my board (${nBoard})`)}${ck('images',`Colours found in my images (${nImg})`)}${ck('suggested',`Suggested palettes, not added yet (${nSug})`)}
  <div style="margin-top:6px">${g.map(x=>`<div class="egrp"><div class="ename">${esc(x.name)}</div><div class="strip sm">${x.colors.map(c=>`<i style="background:${c}" title="${c.toUpperCase()}"></i>`).join('')}</div></div>`).join('')||'<div class="sub">Tick a source above to include colours.</div>'}</div>
  <div class="row"><button class="mini-btn pri" data-act="exp-ase" ${g.length?'':'disabled'}>Download swatches (.ase)</button><button class="mini-btn" data-act="exp-copy" ${g.length?'':'disabled'}>Copy hex codes</button></div>
  <h4>Elements as images</h4>
  <label class="toggle"><input type="radio" name="exp-scope" id="exp-scope-sel" data-exp="scope" value="selected" ${scope==='selected'?'checked':''} ${selN?'':'disabled'}> Selected on the board (${selN})</label>
  <label class="toggle"><input type="radio" name="exp-scope" id="exp-scope-all" data-exp="scope" value="added" ${scope==='added'?'checked':''}> Everything I’ve added (${addedN})</label>
  ${selOrig?`<div class="sub">${selOrig} selected original${selOrig>1?'s are':' is'} skipped.</div>`:''}
  ${list.length?`<ul class="exlist">${list.map(e=>`<li>${esc(e.label||e.type)} <span class="opt">${ftype(e)}</span></li>`).join('')}</ul>`:`<div class="sub" style="margin:4px 0 8px">Nothing added yet. Use Add on a suggestion first.</div>`}
  <div class="exrow"><label for="exp-res" class="opt">Size</label><select id="exp-res" data-exp="res">${EXP_RES.map(([v,l])=>`<option value="${v}" ${exp.res===v?'selected':''}>${l}</option>`).join('')}</select></div>
  ${ck('svg','Also save objects as vector SVG')}
  <p class="sub">Fabrics, objects and patterns keep transparent edges. Patterns also give a seamless repeat tile.</p>
  <div class="row"><button class="mini-btn pri" data-act="exp-zip" ${list.length?'':'disabled'}>Download images (.zip)</button></div>
  <h4>Board snapshot</h4>
  <div class="row"><button class="mini-btn" data-act="exp-board" ${none?'disabled':''}>Download board (PNG)</button></div>
  <h4>All in one</h4>
  <div class="row"><button class="mini-btn pri" data-act="exp-all" ${none?'disabled':''}>Download everything (.zip)</button></div>
  <div class="note">${DL?'Each download asks you to confirm first. On this shared page the swatches arrive inside a <b>.zip</b>: open it, then load the .ase in InDesign.':window.claude?'This view can’t save files, so use <b>Copy hex codes</b> here and <b>Copy list</b> in References.':'Files are saved straight to your computer.'}</div>`;
}
$('#tabBody').addEventListener('change',e=>{const t=e.target,k=t.dataset&&t.dataset.exp;if(!k)return;if(t.type==='checkbox')exp[k]=t.checked;else if(k==='res')exp.res=+t.value;else if(k==='scope')exp.scope=t.value;renderTab(true)});

/* ---------- references: you fill in each image's details in the format shown (Muse cannot tell where a picture came from), Muse writes the reference
   in Harvard, APA or MLA, and keeps the full list in alphabetical order, ready to copy or download into your project. Photos from Muse's own library are
   credited by Muse. ---------- */
const todayISO=()=>new Date().toISOString().slice(0,10);
const REF_PLATFORMS=[['website','Website or online image'],['pinterest','Pinterest pin'],['photo','Photograph by someone'],['book','Book or magazine'],['own','My own work'],['other','Something else']];
/* the fields in the order they appear in a reference; [field, label, placeholder, required] */
const REF_FIELDS={
 website:[['creator','Author or organisation','e.g. Vogue, or Jane Doe',1],['year','Year','e.g. 2023 (leave empty if not shown)'],['title','Title of the image or page','what it is called',1],['site','Website name','e.g. Vogue Online'],['url','Web address (URL)','https://…',1],['accessed','Date you looked at it','date',1]],
 pinterest:[['publisher','Pinned by (account name)','the Pinterest username',1],['year','Year','e.g. 2023 (leave empty if not shown)'],['title','Title or description of the pin','what the pin is called',1],['creator','Original creator, if shown','photographer or designer'],['url','Pin link','https://www.pinterest.com/pin/…',1],['accessed','Date you looked at it','date',1]],
 photo:[['creator','Photographer','name',1],['year','Year','e.g. 2019'],['title','Title or description','what the photo shows',1],['url','Link, if it is online','https://…'],['accessed','Date you looked at it','date']],
 book:[['creator','Author, artist or editor','name',1],['year','Year published','e.g. 2018',1],['title','Title of the image (or the book)','title',1],['site','Book or magazine title, page','e.g. The Fashion Book, p. 42',1],['publisher','Publisher','e.g. Phaidon']],
 own:[['creator','Your name','your name'],['year','Year','e.g. 2026',1],['title','Title or description','what it is',1]],
 other:[['creator','Creator or organisation','name',1],['year','Year','e.g. 2020'],['title','Title','title',1],['site','Where it comes from','e.g. exhibition, shop, archive'],['url','Link, if any','https://…'],['accessed','Date you looked at it','date']]
};
/* the shape of a finished Harvard reference, shown above the boxes so you can see where each detail goes */
const REF_PATTERN={
 website:'Author (Year) <i>Title</i> [Online image]. Website name. Available at: URL (Accessed: date).',
 pinterest:'Pinned by (Year) <i>Title</i> [Pinterest]. Available at: URL (Accessed: date).',
 photo:'Photographer (Year) <i>Title</i> [Photograph]. Available at: URL (Accessed: date).',
 book:'Author (Year) <i>Title</i> [Image]. In: Book or magazine, page. Publisher.',
 own:'Own work (Year) <i>Title</i>.',
 other:'Creator (Year) <i>Title</i> [Image]. Where it comes from. Available at: URL (Accessed: date).'
};
function photoById(id){return(typeof PHOTOS!=='undefined')?[...PHOTOS.pictures,...PHOTOS.objects].find(p=>p.id===id):null}
/* el.data.source holds only what the person typed; a picture Muse made itself (a screenshot of the page, a drawing) is 'generated' and has nothing to cite */
function ensureSource(el){
  if(!el.data.source)el.data.source=String(el.data.src||'').startsWith('data:image/svg+xml')?{platform:'generated'}:{platform:'website',publisher:'',creator:'',title:'',url:'',year:'',accessed:'',site:''};
  const s=el.data.source;if(s.platform==='auto')s.platform='website'; /* an older document: nothing was typed yet */
  return s;
}
const editSource=ensureSource;
const mergedSource=ensureSource; /* (kept for older callers) the reference is only ever what you typed */
function sourceOf(el){
  if(el.data&&el.data.spec&&el.data.spec.photo){const p=photoById(el.data.spec.photo);if(p&&/generated illustration/i.test((p.credit&&p.credit.provider)||''))return{platform:'generated'}; /* drawn by Muse itself (the sport props): nothing to cite */
    return p?{platform:'library',...p.credit,modified:!!el.data.spec.tint}:null}
  return el.type==='image'?ensureSource(el):null;
}
function refMissing(src){if(!src||src.platform==='library'||src.platform==='generated')return[];
  return(REF_FIELDS[src.platform]||REF_FIELDS.other).filter(([f,,,req])=>req&&!String(src[f]||'').trim()).map(([,l])=>l.replace(/ \(.*\)$/,'').toLowerCase())}
const refDone=src=>src&&(src.platform==='library'||!refMissing(src).length);
function refItems(){return cur().elements.filter(e=>e.type==='image'||(e.data&&e.data.spec&&e.data.spec.photo)).map(el=>({el,src:sourceOf(el)})).filter(x=>x.src&&x.src.platform!=='generated')}
const refThumb=el=>el.type==='image'?el.data.src:photoById(el.data.spec.photo).src;
/* alphabetical, as a reference list should be: by the first word that matters (a leading "The" or "A" is skipped), then by year */
const refKey=t=>refPlain(t).toLowerCase().replace(/^[^a-z0-9]+/,'').replace(/^(the|a|an) /,'');
/* the finished references, A-Z, each with the image it belongs to; ones you took out of the list (P.refOut) are left out, the image stays on the board */
const refOut=()=>{const P=cur();return P.refOut||(P.refOut=[])};
function refList(style,all){const out=new Set(refOut());return refItems().filter(x=>refDone(x.src)&&(all||!out.has(x.el.id))).map(x=>({id:x.el.id,html:formatRef(x.src,style)})).sort((p,q)=>refKey(p.html).localeCompare(refKey(q.html),undefined,{numeric:true}))}
function allRefsHTML(style){return refList(style).map(x=>x.html)}
const refListHTML=style=>{const L=refList(style),n=refList(style,true).length-L.length;
  return(L.map(x=>`<li data-refid="${x.id}">${x.html} <button type="button" class="refx" data-refout="${x.id}" title="Take this reference out of the list (the image stays on your board)" aria-label="Remove from the list">✕</button></li>`).join('')||'<li class="opt">As you fill in your images’ details, their references appear here in alphabetical order.</li>')
   +(n?`<li class="opt refback">${n} taken out of the list · <button type="button" class="linkbtn" data-refback="1">put ${n>1?'them':'it'} back</button></li>`:'')};
const refStatus=src=>src.platform==='library'?['Credited by Muse','ok']:refDone(src)?['In your list','ok']:['Fill in','todo'];
function refRow(el,src,style){
  const lib=src.platform==='library',name=lib?src.title:(el.data.name||el.label||'Image'),[st,cl]=refStatus(src);
  const head=`<summary><img alt="" src="${refThumb(el)}"><span class="rn">${esc(name)}</span><span class="rs ${cl}" id="rs-${el.id}">${st}</span></summary>`;
  if(lib)return`<details class="refrow">${head}<div class="refprev" id="rp-${el.id}">${formatRef(src,style)}</div></details>`;
  const fromFile=el.data.auto&&el.data.auto.from&&el.data.auto.from.length?(el.data.auto.from.find(u=>/pinterest\.[a-z.]+\/pin\//i.test(u))||el.data.auto.from[el.data.auto.from.length-1]):'';
  const inputs=(REF_FIELDS[src.platform]||REF_FIELDS.other).map(([f,l,ph,req])=>`<label class="${req?'req':''}">${l}${req?' <b>*</b>':''}<input id="rf-${el.id}-${f}" data-f="${f}" type="${ph==='date'?'date':f==='url'?'url':'text'}" value="${esc(src[f]||'')}"${ph&&ph!=='date'?` placeholder="${esc(ph)}"`:''}>${f==='accessed'&&!src.accessed?`<button type="button" class="linkbtn" data-reftoday="${el.id}">today</button>`:''}${f==='url'&&fromFile&&src.url!==fromFile?`<button type="button" class="linkbtn" data-reffile="${el.id}" title="${esc(fromFile)}">use the address saved in the file</button>`:''}</label>`).join('');
  const miss=refMissing(src);
  return`<details class="refrow" data-el="${el.id}"${cl==='todo'?' open':''}>${head}<div class="rform"><label>Where is it from?<select id="rf-${el.id}-platform" data-f="platform">${REF_PLATFORMS.map(([k,l])=>`<option value="${k}"${src.platform===k?' selected':''}>${l}</option>`).join('')}</select></label>
  <div class="refpat">Format: ${REF_PATTERN[src.platform]||REF_PATTERN.other}</div>${inputs}</div>
  <div class="refprev" id="rp-${el.id}">${miss.length?`<span class="opt">Still needed: ${esc(miss.join(', '))}</span>`:formatRef(src,style)}</div></details>`;
}
function refSummary(){
  const items=refItems(),n=items.length;if(!n)return'No images on the board yet.';
  const done=items.filter(x=>refDone(x.src)&&!refOut().includes(x.el.id)).length,todo=items.filter(x=>!refDone(x.src)).length;
  return`<b>${n}</b> image${n>1?'s':''} on your board. `+(todo?`<b>${done}</b> ${done===1?'is':'are'} in your list; <b>${todo}</b> still need${todo>1?'':'s'} details: fill in the boxes marked * below.`:'All of them are in your list.')+' Check the finished format against your university’s referencing guide.';
}
function refsHTML(){
  const P=cur(),style=P.refStyle||'harvard',items=refItems(),list=allRefsHTML(style);
  const order=items.slice().sort((a,b)=>(refDone(a.src)?1:0)-(refDone(b.src)?1:0)); /* the ones still to fill in first */
  return`<h3>References</h3><p class="sub">Muse cannot tell where a picture came from, so you fill in each image’s details in the format shown; Muse writes the reference and keeps your full list in alphabetical order, ready to copy or download into your project. Photos from Muse’s own library are credited for you.</p>
  <div class="seg refseg" id="refStyle">${REF_STYLES.map(([k,l])=>`<button data-rstyle="${k}" class="${k===style?'on':''}">${l}</button>`).join('')}</div>
  <div class="note" id="refSummary">${refSummary()}</div>
  <h4>Your reference list (A–Z)</h4>
  <ol class="refall" id="refAll">${refListHTML(style)}</ol>
  <div class="row"><button class="mini-btn pri" data-act="ref-copy"${list.length?'':' disabled'}>Copy list</button><button class="mini-btn" data-act="ref-docx"${list.length?'':' disabled'}>Download Word (.docx)</button><button class="mini-btn" data-act="ref-dl"${list.length?'':' disabled'}>Download .txt</button></div>
  <h4>Details for each image</h4>
  ${order.map(x=>refRow(x.el,x.src,style)).join('')}`;
}
function refreshRefRow(el){
  const P=cur(),style=P.refStyle||'harvard',src=sourceOf(el),[st,cl]=refStatus(src),pv=$('#rp-'+el.id),rs=$('#rs-'+el.id),miss=refMissing(src);
  if(pv)pv.innerHTML=miss.length?`<span class="opt">Still needed: ${esc(miss.join(', '))}</span>`:formatRef(src,style);
  if(rs){rs.className='rs '+cl;rs.textContent=st}
  const all=$('#refAll'),list=allRefsHTML(style);if(all)all.innerHTML=refListHTML(style);
  document.querySelectorAll('[data-act^="ref-"]').forEach(b=>{b.disabled=!list.length});
  const sm=$('#refSummary');if(sm)sm.innerHTML=refSummary();renderRail();
}
/* a Word file: a "Reference list" heading and one paragraph per reference, titles in italics, hanging indent */
function refDocx(list,title){
  const x=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const runs=h=>h.split(/(<i>[\s\S]*?<\/i>)/).filter(Boolean).map(part=>{const it=/^<i>/.test(part),t=refPlain(part.replace(/<\/?i>/g,''));return`<w:r>${it?'<w:rPr><w:i/></w:rPr>':''}<w:t xml:space="preserve">${x(t)}</w:t></w:r>`}).join('');
  const para=h=>`<w:p><w:pPr><w:spacing w:after="160" w:line="360" w:lineRule="auto"/><w:ind w:left="720" w:hanging="720"/></w:pPr>${runs(h)}</w:p>`;
  const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:pPr><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t>${x(title)}</w:t></w:r></w:p>${list.map(para).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ct=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>`;
  const rels=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`;
  const E=t=>new TextEncoder().encode(t);
  return zipStore([{name:'[Content_Types].xml',data:E(ct)},{name:'_rels/.rels',data:E(rels)},{name:'word/document.xml',data:E(doc)}]);
}
async function refAction(act){
  const P=cur(),list=allRefsHTML(P.refStyle||'harvard'),txt=list.map(refPlain).join('\n\n');
  if(!list.length){toast('Fill in at least one image’s details first');return}
  if(act==='ref-copy'){try{await copyText(txt);toast(`Reference list copied (${list.length}, A–Z): paste it into your project`)}catch(err){toast(err.message)}}
  else if(act==='ref-docx'){const b=refDocx(list,'Reference list');afterSave(await saveBlob(new Blob([b],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),`${slug(P.name)}-references.docx`),'Reference list saved as a Word file')}
  else afterSave(await saveBlob(new Blob(['Reference list\n\n'+txt+'\n'],{type:'text/plain'}),`${slug(P.name)}-references.txt`),'References saved')
}
$('#tabBody').addEventListener('click',e=>{const b=e.target.closest('[data-rstyle]');if(!b)return;cur().refStyle=b.dataset.rstyle;save();renderTab(true)});
$('#tabBody').addEventListener('click',e=>{ /* ✕ takes a reference out of the list (the image stays); "put back" restores them */
  const o=e.target.closest('[data-refout],[data-refback]');if(!o)return;const P=cur();
  if(o.dataset.refout){if(!refOut().includes(o.dataset.refout))refOut().push(o.dataset.refout);toast('Taken out of your reference list. The image stays on your board.')}else{P.refOut=[];toast('Put back in your reference list')}
  save();renderTab(true)});
$('#tabBody').addEventListener('click',e=>{ /* "today" for the date, and the web address macOS saved with a downloaded file */
  const t=e.target.closest('[data-reftoday],[data-reffile]');if(!t)return;const el=byId(t.dataset.reftoday||t.dataset.reffile);if(!el)return;const src=ensureSource(el);
  if(t.dataset.reftoday)src.accessed=todayISO();
  else{const a=el.data.auto||{},u=(a.from||[]).find(v=>/pinterest\.[a-z.]+\/pin\//i.test(v))||(a.from||[])[(a.from||[]).length-1];if(u){src.url=normalisePinUrl(u);if(/pinterest\./i.test(u))src.platform='pinterest'}}
  save();renderTab(true)});
$('#tabBody').addEventListener('input',e=>{const f=e.target.dataset&&e.target.dataset.f,row=e.target.closest&&e.target.closest('[data-el]');if(!f||!row||f==='platform')return;const el=byId(row.dataset.el);if(!el)return;ensureSource(el)[f]=e.target.value;save();refreshRefRow(el)});
$('#tabBody').addEventListener('change',e=>{
  const t=e.target,f=t.dataset&&t.dataset.f,row=t.closest&&t.closest('[data-el]');if(!f||!row)return;const el=byId(row.dataset.el),src=ensureSource(el);
  if(f==='platform'){src.platform=t.value;save();renderTab(true);return}
  if(f==='url'){const u=normalisePinUrl(t.value);src.url=u;t.value=u;if(/pinterest\.|pin\.it\//i.test(u)&&src.platform!=='pinterest'){src.platform='pinterest';save();renderTab(true);return}save();refreshRefRow(el)}
});
/* ---------- init ---------- */
function renderAll(){renderProjects();renderCtx();renderRail();renderTab();renderBoard();renderSelBar();renderBanner();renderStale();updateButtons();applyHost()}
$('#vocabList').innerHTML=Object.keys(GROUP_OF).sort().map(t=>`<option value="${t}">`).join('');
new ResizeObserver(fitBoard).observe($('#canvasWrap'));
if(!S.seeded&&!window.MUSE_PLUGIN){S.seeded=true;placeSet(SAMPLE_SETS[0]);applyArrangement('collage',3,{},true);save()}
renderAll();fitBoard();refreshAll();
window.__muse={S:()=>S,cur,sel:()=>sel,sugg:()=>sugg,doShuffle,addCard,refreshAll,profile,arrange,exportApi:{aseGroups,elementFiles,boardCanvas,runExport,makeASE,zipStore,exp}};
