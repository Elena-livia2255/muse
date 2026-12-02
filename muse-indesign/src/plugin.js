'use strict';
/* =====================================================================
   MUSE for InDesign: panel side. Loaded after app.js.

   The open InDesign spread IS the board. app.js keeps its local model (P.elements) as a MIRROR of that spread, re-read from InDesign
   every couple of seconds, and every function that used to change the simulated board is replaced here by one that asks InDesign
   to make the change (as a single Undo step) and then re-reads. Muse never removes, replaces, crops or recolours your own images;
   it only creates, replaces and removes the items it made itself (script-labelled, on the "Muse" layers).
   ===================================================================== */
const PL={hasDoc:false,key:null,spreadIdx:-1,k:1,spread:{x:0,y:0,w:595,h:842},tmp:'',thumbs:new Map(),pend:new Set(),queue:[],running:false,
  editing:new Map(),pushT:{},busy:false,srcSaved:new Map(),metaSaved:'',lastErr:'',bgId:null,warned:new Set(),needRefresh:false,maxImages:30,capWarned:false,
  build:'__BUILD__',hostVersion:'0.3.1',tilt:true,diagHTML:'',diagText:'',diagAuto:false,area:null,emb:null,frames:[],others:[],texts:[],othersSig:'',textSig:'',refsInfo:new Map(),refsAsked:new Set()};
const plLog=t=>{try{window.museLog&&window.museLog(t)}catch(e){}};
function pageTexts(){return PL.texts||[]} /* the text frames on the spread: Muse reads them for the page's subject */
function textBoxes(){return(PL.others||[]).filter(o=>o.k==='text').map(o=>({x:o.x*PL.k,y:o.y*PL.k,w:o.w*PL.k,h:o.h*PL.k}))} /* ...and where they are, so nothing is put on them */
const MUSE_TYPES=['fabric','object','pattern','picture','palette'];
const isDecoEl=e=>!!(e.data&&e.data.deco); /* a little design (tape, a star, thread): decoration that belongs to a photo */
const TRANSPARENT='data:image/gif;base64,R0lGODlhAQABAAAAACw=';
const safeJSON=s=>{try{return s?JSON.parse(s):null}catch(e){return null}};
const pts=u=>u/PL.k; /* board units to InDesign points */
const plErr=r=>{const m=r&&r.error?r.error:'InDesign did not accept that.';plLog('InDesign said: '+m);toast(m)};

/* ---------- the board takes the shape of the spread ---------- */
function plBoard(sp){
  PL.spread=sp;PL.k=1200/Math.max(1,sp.w);BW=1200;BH=Math.max(200,Math.round(sp.h*PL.k));
  const a=PL.area,m=Math.round(Math.min(BW,BH)*.04);
  if(a&&a.w>50&&a.h>50){AREA.x=a.x*PL.k;AREA.y=a.y*PL.k;AREA.w=a.w*PL.k;AREA.h=a.h*PL.k}else{AREA.x=m;AREA.y=m;AREA.w=BW-2*m;AREA.h=BH-2*m}
  document.documentElement.style.setProperty('--arn',(BW/BH).toFixed(4));
}
function plSwitch(d){
  const same=PL.key===d.doc.key;PL.key=d.doc.key;PL.spreadIdx=d.spreadIndex;
  if(!same){ /* a different document is a different project: its settings come from the document itself */
    const m=safeJSON(d.meta)||{},P=newProject(d.doc.name),okInd=m.industry==='auto'||(INDUSTRIES[m.industry]&&!INDUSTRIES[m.industry].hidden);
    P.id='doc';Object.assign(P,{industry:okInd?m.industry:'auto',vibe:m.vibe||'',ref:m.ref||'originals',refStyle:m.refStyle||'harvard',topics:(m.topics&&m.topics.on&&m.topics.off)?m.topics:P.topics,tilt:m.tilt!==false,prefs:m.prefs||P.prefs,refOut:Array.isArray(m.refOut)?m.refOut:[]});PL.tilt=P.tilt;
    S.projects=[P];S.cur=P.id;PL.thumbs.clear();PL.pend.clear();PL.queue.length=0;PL.srcSaved.clear();PL.refsAsked.clear();PL.emb=null;PL.metaSaved=d.meta||'';sugg={};preview=null;rcOpen=null;rcCloseDock();renderProjects();
  }
  PL.needRefresh=true;
  sel=new Set();cur().elements=[];cur().bg=null;plBoard(d.spread);
}

/* ---------- reading InDesign ---------- */
async function plPull(force){
  if(PL.busy&&!force)return;PL.busy=true;
  try{
    const r=await Host.call('list',{});
    if(!r.ok){PL.hasDoc=false;PL.lastErr=r.error;return}
    const d=r.data;PL.lastErr='';PL.hasDoc=true;PL.area=d.area||null;
    if(PL.key!==d.doc.key||PL.spreadIdx!==d.spreadIndex)plSwitch(d);
    else if(Math.abs(d.spread.w-PL.spread.w)>.5||Math.abs(d.spread.h-PL.spread.h)>.5)plBoard(d.spread);
    plMirror(d);
  }catch(e){PL.lastErr=String(e&&e.message||e)}
  finally{PL.busy=false;plBar()}
}
function plMirror(d){
  /* a frame Muse made is reported as a shape, so a layout takes it along with the picture it is behind */
  const frames=[];d.items.forEach(it=>{if(it.kind!=='muse')return;const m=safeJSON(it.meta);if(m&&m.type==='frame')frames.push({id:it.id,zi:it.zi,k:'shape',n:0,fr:1,of:m.of,x:it.x,y:it.y,w:it.w,h:it.h});
    if(m&&m.type==='credits')frames.push({id:it.id,zi:it.zi,k:'text',n:0,cr:1,x:it.x,y:it.y,w:it.w,h:it.h})}); /* ...and the reference list Muse inserted is text that layouts go around */
  PL.frames=frames;PL.others=(d.others||[]).concat(frames);
  const og=JSON.stringify([d.area,PL.others]);let othersMoved=false,textMoved=false;
  if(og!==PL.othersSig){PL.othersSig=og;othersMoved=true}
  const tx=(d.texts||[]).join('\u0001');if(tx!==PL.textSig){PL.textSig=tx;PL.texts=d.texts||[];textMoved=true}
  const P=cur(),u=PL.k,prev=new Map(P.elements.map(e=>[e.id,e])),next=[],selIds=new Set(d.sel);let changed=false,bg=null,nImg=0;PL.bgId=null;
  for(const it of d.items){
    const id='d'+it.id,geo={x:it.x*u,y:it.y*u,w:Math.max(6,it.w*u),h:Math.max(6,it.h*u),r:-(it.rot||0),locked:!!it.locked,docId:it.id};
    if(it.kind==='muse'){
      const m=safeJSON(it.meta);if(!m)continue;
      if(m.type==='backdrop'){bg=m.data&&m.data.bg||null;PL.bgId=it.id;continue}
      if(!MUSE_TYPES.includes(m.type))continue; /* e.g. the credits frame */
      let e=prev.get(id);
      if(!e){e={id,origin:'added',analysis:null};changed=true}
      if(!(PL.editing.get(id)>0)){const j=JSON.stringify(m.data);if(e._j!==j){e._j=j;e.data=m.data;changed=true}}
      Object.assign(e,{type:m.type,tags:m.tags||[],label:m.label||it.name,rotCCW:it.rot||0,zi:it.zi},geo);next.push(e);
    }else{
      let e=prev.get(id);
      if(!e){e={id,type:'image',origin:'original',analysis:null,tags:[],data:{src:TRANSPARENT,name:it.name}};changed=true}
      Object.assign(e,{label:it.name,_lk:it.lk,rotCCW:it.rot||0,zi:it.zi},geo);e.data.name=it.name;
      const src=safeJSON(it.src);if(src&&!PL.srcSaved.has(it.id)){e.data.source=src;PL.srcSaved.set(it.id,it.src)}
      if(++nImg<=PL.maxImages||selIds.has(it.id))plWantThumb(e,it);
      else if(!PL.capWarned){PL.capWarned=true;toast(`Muse reads the first ${PL.maxImages} images on a spread; select any other image to include it`)}
      next.push(e);
    }
  }
  if(P.elements.map(e=>e.id).join()!==next.map(e=>e.id).join())changed=true;
  if(othersMoved||textMoved)changed=true;
  P.elements=next;
  const bgOld=JSON.stringify(P.bg||null);P.bg=bg;if(JSON.stringify(bg)!==bgOld)changed=true;
  const nsel=new Set(d.sel.map(i=>'d'+i).filter(id=>next.some(e=>e.id===id))),selMoved=[...nsel].join()!==[...sel].join();sel=nsel;
  if(PL.needRefresh){PL.needRefresh=false;refreshAll();renderRail()}
  else if(changed){maybeRefresh();renderRail();if(['insights','layouts','refs','me'].includes(tab))renderTab(true)}
  else if(selMoved&&(tab==='refs'||tab==='insights'))renderTab(true);
  renderCtxSoft();
}
/* previews of your images: InDesign exports a small JPEG of each frame (read only); Muse reads its colours and mood from that */
const plCanvas=src=>new Promise((res,rej)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,640/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.naturalWidth*k));c.height=Math.max(1,Math.round(im.naturalHeight*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c)};im.onerror=()=>rej(new Error('That preview could not be read'));im.src=src});
const EMPTY_AN={palette:[],mood:[],style:[],themes:[],materials:[],objects:[],patterns:[]};
function plWantThumb(e,it){
  const sig=it.lk+'|'+Math.round(it.w)+'x'+Math.round(it.h),t=PL.thumbs.get(it.id);
  if(t&&t.sig===sig){if(e.data.src!==t.src){e.data.src=t.src;e.analysis=t.an}return}
  if(PL.pend.has(it.id))return;PL.pend.add(it.id);PL.queue.push({docId:it.id,sig,name:it.name});plRunQueue();
}
async function plRunQueue(){
  if(PL.running)return;PL.running=true;
  while(PL.queue.length){
    const job=PL.queue.shift();
    try{
      const r=await Host.call('thumb',{id:job.docId,dir:PL.tmp,max:640});
      if(!r.ok)throw new Error(r.error);
      const src='data:image/jpeg;base64,'+Host.readBase64(r.data.path),an=analyseCanvas(await plCanvas(src),job.name);
      PL.thumbs.set(job.docId,{sig:job.sig,src,an});
      const e=cur().elements.find(x=>x.docId===job.docId&&x.origin==='original');
      if(e){e.data.src=src;e.analysis=an;maybeRefresh();renderRail();if(['insights','layouts','refs'].includes(tab))renderTab(true)}
    }catch(err){
      PL.thumbs.set(job.docId,{sig:job.sig,src:TRANSPARENT,an:EMPTY_AN});
      plLog('Preview of "'+job.name+'" failed: '+(err.message||err));
      if(!PL.warned.has(job.docId)){PL.warned.add(job.docId);toast('Muse could not preview “'+job.name+'”: '+(err.message||err))}
    }
    PL.pend.delete(job.docId);await new Promise(r=>setTimeout(r,60));
  }
  PL.running=false;
}

/* ---------- the bar at the top of the panel ---------- */
function plBar(){
  const P=cur(),b=$('#pbar');if(!b)return;
  const one=sel.size===1?byId([...sel][0]):null,canRc=!!(one&&one.origin==='added'&&RC_KINDS.includes(one.type)&&one.data&&one.data.spec&&!one.data.deco&&!one.data.spec.drawn);
  const nImg=P.elements.filter(e=>e.origin==='original').length,nAdd=P.elements.filter(e=>e.origin==='added').length;
  b.innerHTML=`<button id="pShuffle" class="shuffle" type="button" ${PL.hasDoc?'':'disabled'} title="Rearranges what is on the spread. Nothing is added, removed, replaced or cropped. Edit &gt; Undo in InDesign steps back."><span class="ico">⤮</span> Shuffle</button><button id="pLayouts" class="ghostbtn" type="button">Layouts</button><button id="pEmbellish" class="ghostbtn" type="button" ${PL.hasDoc?'':'disabled'} title="Frames a few photos and pins little designs on them. Keep or Cancel afterwards.">✦ Embellish</button>${canRc?'<button id="pRecolour" class="ghostbtn" type="button" title="Recolour the selected Muse item">◐ Recolour</button>':''}<div class="pstat" id="pStat" role="button" tabindex="0" title="Open the InDesign connection details (Me tab)"><span class="dot ${PL.hasDoc?'ok':'bad'}"></span>${PL.hasDoc?`<b>${esc(P.name)}</b><br>${nImg} of your images · ${nAdd} from Muse${sel.size?` · ${sel.size} selected`:''}`:esc(PL.lastErr||'Open an InDesign document to begin')}</div>`;
}
const plGoMe=()=>{tab='me';rcOpen=null;renderRail();renderTab()};
document.addEventListener('click',e=>{
  if(e.target.closest&&e.target.closest('#pStat')){plGoMe();return}
  const b=e.target.closest&&e.target.closest('#pbar button');if(!b)return;
  if(b.id==='pShuffle')doShuffle();
  if(b.id==='pLayouts'){tab='layouts';rcOpen=null;renderRail();renderTab()}
  if(b.id==='pEmbellish')plEmbellish();
  if(b.id==='pRecolour'){const one=sel.size===1?byId([...sel][0]):null;if(one)rcOpenDock(one)}
});

/* ---------- making files for InDesign ---------- */
async function plRender(el){ /* a transparent PNG (JPEG for photos) of one suggestion, sized for the frame it will fill */
  const cap={fabric:1100,pattern:1400,object:1600,picture:1800}[el.type]||1400,L=Math.round(clamp(Math.max(el.w,el.h)/PL.k*3,500,cap));
  const f=(await elementFiles(el,L,false))[0];if(!f)throw new Error('Muse could not prepare that picture.');
  const path=`${PL.tmp}/muse_${Date.now().toString(36)}_${Math.random().toString(36).slice(2,6)}.${f.name.split('.').pop()}`;
  Host.writeBytes(path,f.data);return path;
}
const plMeta=(el,c)=>JSON.stringify({v:1,type:el.type,data:el.data,tags:(c&&c.tags)||el.tags||[],label:(c&&c.title)||el.label});

/* ---------- Add / Replace / Backdrop (these replace the simulated board's versions) ---------- */
async function addCard(c){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  if(c.kind==='backdrop'){return applyBackdrop(c)}
  if(c.kind==='detail'){return plAddDetail(c)}
  try{
    const ne=cardToElem(c),sp=freeSpot(ne.w,ne.h);let r;
    if(c.kind==='palette'){
      r=await Host.call('strip',{colors:c.spec.colors,prefix:'Muse',x:pts(sp.x),y:pts(sp.y),w:pts(ne.w),h:pts(ne.h),label:'Muse · '+c.title,meta:plMeta({type:'palette',data:ne.data},c),undo:'Muse: Add colours'});
    }else{
      const el={type:ne.type,data:ne.data,label:c.title,w:ne.w,h:ne.h},path=await plRender(el);
      r=await Host.call('place',{file:path,x:pts(sp.x),y:pts(sp.y),w:pts(ne.w),h:pts(ne.h),label:'Muse · '+c.title,meta:plMeta(el,c),undo:'Muse: Add '+c.title});
    }
    if(!r.ok){plErr(r);return}
    learn(c.tags,.4);toast(c.kind==='palette'?`Added “${c.title}” as swatches and a colour strip`:`Added “${c.title}” to your page`);
    await plPull(true);Host.call('select',{ids:[r.data.id]});
  }catch(e){toast(String(e&&e.message||e))}
}
function startReplace(c){
  if(c.kind==='backdrop'){applyBackdrop(c,true);return}
  const s=[...sel].map(byId).filter(e=>e&&e.type===c.kind&&e.origin==='added');
  if(s.length===1){replaceEl(s[0],c);return}
  if(!cur().elements.some(e=>e.type===c.kind&&e.origin==='added')){toast(`No ${KIND_META[c.kind].noun} from Muse on this spread yet — use Add`);return}
  toast(`Select the ${KIND_META[c.kind].noun} Muse added in InDesign, then press Replace. Your own images are never replaced.`);
}
async function replaceEl(el,c){
  if(el.origin!=='added'){toast('Your own images are never replaced');return}
  try{
    const ne=cardToElem(c),cx=el.x+el.w/2,cy=el.y+el.h/2,tx=textBoxes();let w=el.w,h=ne.type==='palette'?el.h:el.w/ne.ar;
    for(let i=0;i<8&&tx.some(t=>ovArea({x:cx-w/2,y:cy-h/2,w,h},t,2)>0);i++){w*=.88;h*=.88} /* a taller picture in its place must not grow onto text */
    const tmp={type:ne.type,data:ne.data,label:c.title,w,h};
    const path=await plRender(tmp),rotated=Math.abs(el.r||0)>.01;
    const r=await Host.call('replace',{id:el.docId,file:path,meta:plMeta(tmp,c),label:'Muse · '+c.title,undo:'Muse: Replace',...(rotated?{}:{x:pts(cx-w/2),y:pts(cy-h/2),w:pts(w),h:pts(h)})});
    if(!r.ok){plErr(r);return}
    learn(c.tags,.4);toast(`Replaced with “${c.title}”`);await plPull(true);
  }catch(e){toast(String(e&&e.message||e))}
}
async function applyBackdrop(c,isReplace){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  try{
    const W=1800,H=Math.round(W*PL.spread.h/PL.spread.w),cv=await svgCanvas(bgSVG(c.spec),W,H),bytes=await blobBytes(await canvasBlob(cv,'image/jpeg',.9));
    const path=`${PL.tmp}/muse_bg_${Date.now().toString(36)}.jpg`;Host.writeBytes(path,bytes);
    const meta=JSON.stringify({v:1,type:'backdrop',data:{bg:{kind:c.spec.kind,colors:[...c.spec.colors],name:c.spec.name}},tags:c.tags,label:c.title});
    const r=await Host.call('backdrop',{file:path,meta,label:'Muse backdrop · '+c.title,undo:'Muse: Backdrop'});
    if(!r.ok){plErr(r);return}
    learn(c.tags,.4);toast(`Backdrop ${isReplace?'replaced':'applied'}: ${c.title}. It sits on its own layer behind everything.`);await plPull(true);
  }catch(e){toast(String(e&&e.message||e))}
}
document.addEventListener('click',e=>{ /* "Remove current backdrop" in the Backdrops tab */
  const b=e.target.closest&&e.target.closest('[data-act="rmbg"]');if(!b)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(PL.bgId==null){toast('No Muse backdrop on this spread');return}
  Host.call('remove',{id:PL.bgId,undo:'Muse: Remove backdrop'}).then(r=>{if(!r.ok)plErr(r);else toast('Backdrop removed');return plPull(true)});
},true);

/* ---------- Shuffle and layouts: move and scale (and tilt cut-outs a little), never add, remove, replace or crop ---------- */
{const _lh=layoutsHTML;window.layoutsHTML=function(){return _lh().replace(/<div class="note"><b>Shuffle<\/b>[\s\S]*?<\/div>/,
  '<div class="note"><b>Shuffle</b> rearranges the images on your spread like a layered collage: it moves and resizes them, and never adds, removes, replaces or crops anything. A caption or a colour block that sits next to a picture travels with it. Text, shapes and locked items stay where they are and the images go around them. Select two or more images to rearrange just those. Edit &gt; Undo steps back.</div><label class="toggle"><input type="checkbox" id="tiltTog" '+(PL.tilt?'checked':'')+'> Let cut-outs tilt a little</label>')}}
$('#tabBody').addEventListener('change',e=>{if(e.target&&e.target.id==='tiltTog'){PL.tilt=e.target.checked;cur().tilt=PL.tilt;save()}});
/* A cut-out is a picture with a see-through background (a PNG with transparency, or a vector file) or something Muse added from the Objects tab. */
const plIsCutout=e=>e.type==='object'||!!(e.data&&e.data.auto&&(e.data.auto.alpha===true||e.data.auto.vector===true));
/* What may move: your images and Muse's items that are unlocked, on the page, not tiny decoration, and (when two or more are selected) only those.
   What stays and is gone around: text, shapes, lines, locked items, decoration, and everything outside the margins. A caption right next to a picture,
   or a colour block behind it, belongs to it: they travel together as one unit (a caption keeps its size, so its unit does not resize). While a layout is
   being previewed, every direction starts from how things were BEFORE the preview, so trying several never drifts. */
function layoutScope(){
  const P=cur(),k=PL.k,a=PL.area||{x:0,y:0,w:PL.spread.w,h:PL.spread.h},area={x:a.x*k,y:a.y*k,w:a.w*k,h:a.h*k},pageArea=BW*BH,GAP=20*k;
  const baseE=e=>(preview&&preview.geo&&preview.geo.get(e.id))?{...e,...preview.geo.get(e.id)}:e;
  const baseO=o=>{const g=preview&&preview.geo&&preview.geo.get('o'+o.id);return g?{...o,...g}:{...o,x:o.x*k,y:o.y*k,w:o.w*k,h:o.h*k}};
  const els=P.elements.map(baseE),plain=els.filter(e=>!isDecoEl(e)),decos=els.filter(isDecoEl),picked=plain.filter(e=>sel.has(e.id)),scoped=picked.length>=2,movable=[],fixed=[];
  plain.forEach(e=>{
    const onPage=e.x+e.w/2>=0&&e.y+e.h/2>=0&&e.x+e.w/2<=BW&&e.y+e.h/2<=BH,decor=e.w*e.h<pageArea*.0035&&!sel.has(e.id);
    if(e.locked||!onPage||decor||(scoped&&!sel.has(e.id)))fixed.push(e);else movable.push(e);
  });
  const loose=[];decos.forEach(d=>{if(scoped&&sel.has(d.id)&&!d.locked)movable.push(d);else loose.push(d)}); /* a little design picked along with the pictures moves like a cut-out */
  const others=PL.others.map(baseO),inter=(p,q)=>{const ix=Math.min(p.x+p.w,q.x+q.w)-Math.max(p.x,q.x),iy=Math.min(p.y+p.h,q.y+q.h)-Math.max(p.y,q.y);return ix>0&&iy>0?ix*iy:0};
  const dist=(p,q)=>Math.hypot(Math.max(0,Math.max(p.x-(q.x+q.w),q.x-(p.x+p.w))),Math.max(0,Math.max(p.y-(q.y+q.h),q.y-(p.y+p.h))));
  const att=new Map(movable.map(e=>[e.id,{shapes:[],texts:[],decos:[]}])),used=new Set();
  others.forEach(o=>{
    if(o.id==null)return;
    if(o.k==='shape'){ /* a colour block (or a Muse frame): mostly behind or around one picture, and not much bigger than it */
      let best=null;
      if(o.fr){ /* a frame Muse made knows which picture it belongs to; if that picture is not part of this layout, the frame is just left where it is */
        const e=movable.find(x=>!isDecoEl(x)&&x.docId===o.of);if(e&&boxOv(o,e)>=e.w*e.h*.5)best={e};
      }else movable.forEach(e=>{if(isDecoEl(e))return;const sc=plShapeOn(o,e);if(sc&&(!best||sc>best.sc))best={e,sc}});
      if(best){att.get(best.e.id).shapes.push(o);used.add(o)}
    }else if(o.k==='text'&&o.w*o.h<pageArea*.03&&o.n/((o.w/k)*(o.h/k))>=.0045){ /* a caption (small, dense text, not a heading): right next to a picture, and nearer to it than to any other text */
      let best=null;movable.forEach(e=>{const d=dist(o,e);if(d<=GAP&&(!best||d<best.d))best={e,d}});
      if(best&&!others.some(q=>q!==o&&q.k==='text'&&dist(o,q)<best.d)){att.get(best.e.id).texts.push(o);used.add(o)}
    }
  });
  /* tape, stars and thread pinned on a picture (or right beside it) belong to it: they travel with it and scale with it. A loose one stays put and the pictures go around it. */
  const looseFixed=[];
  loose.forEach(d=>{let best=null;movable.forEach(e=>{if(isDecoEl(e))return;const g=dist(d,e),ia=inter(d,e);if(g<=Math.max(12*k,.35*Math.min(d.w,d.h))&&(!best||g<best.g||(g===best.g&&ia>best.ia)))best={e,g,ia}});
    if(best)att.get(best.e.id).decos.push(d);else looseFixed.push(d)});
  const units=new Map(),mov=movable.map(e=>{
    const u=att.get(e.id),all=[e,...u.shapes,...u.texts,...u.decos],x0=Math.min(...all.map(r=>r.x)),y0=Math.min(...all.map(r=>r.y)),x1=Math.max(...all.map(r=>r.x+r.w)),y1=Math.max(...all.map(r=>r.y+r.h)),
      rigid=u.texts.length>0,alone=!u.shapes.length&&!u.texts.length&&!u.decos.length;
    units.set(e.id,{el:e,shapes:u.shapes,texts:u.texts,decos:u.decos,rect:{x:x0,y:y0,w:x1-x0,h:y1-y0},rigid});
    const W=x1-x0,H=y1-y0,prot=u.texts.map(t=>({fx:(t.x-x0)/W,fy:(t.y-y0)/H,fw:t.w/W,fh:t.h/H})); /* the caption's place in its unit: never covered */
    return{...e,x:x0,y:y0,w:W,h:H,rigid,prot,cutout:alone&&plIsCutout(e)};
  });
  const rest=others.filter(o=>!used.has(o)),obs=rest.map(o=>({x:o.x,y:o.y,w:o.w,h:o.h}));
  return{movable:mov,units,area,draw:rest.map(o=>({x:o.x,y:o.y,w:o.w,h:o.h})),obstacles:obs.concat(fixed.concat(looseFixed).map(e=>({x:e.x,y:e.y,w:e.w,h:e.h})))};
}
const plPt=r=>({x:pts(r.x),y:pts(r.y),w:pts(r.w),h:pts(r.h)});
/* what each affected item looks like now, so Cancel can put it back (position, size, tilt and stacking) */
function plSnapshot(sc){
  /* stacking: each item's own place in InDesign's stacking list (zu), so Cancel can put the order back exactly (InDesign works out which end is the front);
     a frame Muse made also names the picture it must stay behind */
  const before=[],geo=new Map(),Z=o=>o.zi>=0?{zu:o.zi}:{};
  sc.units.forEach((u,id)=>{
    before.push({id:u.el.docId,...plPt(u.el),rotTo:u.el.rotCCW||0,...Z(u.el)});geo.set(id,{x:u.el.x,y:u.el.y,w:u.el.w,h:u.el.h});
    u.shapes.forEach(o=>{before.push({id:o.id,...plPt(o),...Z(o),...(o.fr?{behind:u.el.docId}:{})});geo.set('o'+o.id,{x:o.x,y:o.y,w:o.w,h:o.h})});
    u.texts.forEach(o=>{before.push({id:o.id,x:pts(o.x),y:pts(o.y),move:true,...Z(o)});geo.set('o'+o.id,{x:o.x,y:o.y,w:o.w,h:o.h})});
    u.decos.forEach(o=>{before.push({id:o.docId,...plPt(o),...Z(o)});geo.set(o.id,{x:o.x,y:o.y,w:o.w,h:o.h})});
  });
  return{before,geo};
}
async function plArrange(kind,seed,o,undoName){
  const{sc,res}=layoutPlan(kind,seed,{...o,tilt:PL.tilt});
  if(res.length<2)return null;
  const items=[];
  res.forEach(p=>{
    const u=sc.units.get(p.id);if(!u)return;
    const R=u.rect,s=u.rigid?1:p.w/R.w,tf=m=>({x:p.x+(m.x-R.x)*s,y:p.y+(m.y-R.y)*s,w:m.w*s,h:m.h*s}),alone=!u.shapes.length&&!u.texts.length&&!u.decos.length;
    /* a cut-out's tilt is SET (not added to what it had), so shuffling again and again never makes it drift; one you turned a lot by hand is left alone */
    items.push({id:u.el.docId,...plPt(tf(u.el)),...(alone&&p.r&&Math.abs(u.el.rotCCW||0)<=12?{rotTo:p.r}:{}),z:p.z});
    u.decos.forEach(m=>items.push({id:m.docId,...plPt(tf(m)),z:p.z===undefined?undefined:p.z+.5}));
    u.shapes.forEach(m=>items.push({id:m.id,...plPt(tf(m)),z:p.z===undefined?undefined:p.z-.3}));
    u.texts.forEach(m=>items.push({id:m.id,x:pts(p.x+(m.x-R.x)),y:pts(p.y+(m.y-R.y)),move:true,z:p.z===undefined?undefined:p.z+.3}));
  });
  if(preview&&items.some(i=>i.z!==undefined))preview.zTouched=true; /* a collage changed which picture is in front: Cancel puts that back too */
  const r=await Host.call('apply',{items,undo:undoName});
  if(!r.ok){plErr(r);return r}
  const d=r.data,bits=[];
  if(d.refused){plLog(d.refused);toast(d.refused);await plPull(true);return r}
  if(d.notScaled&&d.notScaled.length)bits.push(`${d.notScaled.length} picture${d.notScaled.length>1?'s':''} would have been cropped by scaling, so ${d.notScaled.length>1?'they were':'it was'} only moved`);
  if(d.skipped&&d.skipped.length)bits.push(`${d.skipped.length} item${d.skipped.length>1?'s were':' was'} locked or could not be moved and stayed put`);
  if(bits.length){plLog(bits.join('; '));toast(bits.join('. '))}
  await plPull(true);return r;
}
const NEED_TWO='Select two or more images (or unlock some) to rearrange. Text, shapes and locked items stay where they are.';
async function doShuffle(){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  if(layoutScope().movable.length<2){toast(NEED_TWO);return}
  if(preview)keepPreview();
  if(PL.emb){PL.emb=null;renderBanner()}
  const pool=['collage','collage','collage','hero','hero','mosaic'].filter(k=>k!==lastShuffle),k=pool[Math.floor(Math.random()*pool.length)];lastShuffle=k;
  const b=$('#pShuffle');if(b){b.classList.remove('spin');void b.offsetWidth;b.classList.add('spin')}
  await plArrange(k,(Math.random()*1e6)|0,{shuffle:true,mirror:Math.random()>.5},'Muse: Shuffle');
  const b2=$('#pShuffle');if(b2)b2.classList.add('spin');
}
async function previewLayout(k){
  if(PL.emb){PL.emb=null;renderBanner()}
  const sc=layoutScope();if(sc.movable.length<2){toast(NEED_TWO);return}
  if(!preview){const snap=plSnapshot(sc);preview={k,before:snap.before,geo:snap.geo}}
  preview.k=k;renderBanner();
  await plArrange(k,layoutSeeds[k]||1,{},'Muse: Layout preview');
  renderBanner();renderTab(true);
}
async function keepPreview(){if(!preview)return;preview=null;renderBanner();renderTab(true);toast('Layout kept. Edit > Undo in InDesign steps back.')}
async function cancelPreview(){
  if(!preview)return;const z=preview.zTouched,before=preview.before.map(b=>{if(z)return b;const c={...b};delete c.zu;delete c.behind;return c});preview=null;renderBanner(); /* stacking is only touched if a layout changed it */
  const r=await Host.call('apply',{items:before,undo:'Muse: Cancel layout'});if(!r.ok)plErr(r);
  await plPull(true);renderTab(true);
}
function renderBanner(){
  const b=$('#pbanner');if(!b)return;
  if(PL.emb&&!preview){const e=PL.emb,bits=[];if(e.frames)bits.push(e.frames+' frame'+(e.frames>1?'s':''));if(e.details)bits.push(e.details+' little design'+(e.details>1?'s':''));
    b.hidden=false;b.innerHTML=`<span>Added <b>${bits.join(' and ')}</b>. Press Embellish again to try another mix.</span><button class="pri" data-b="embkeep" type="button">Keep</button><button data-b="embcancel" type="button">Cancel</button>`;return}
  if(preview){const L=LAYOUTS.find(l=>l.k===preview.k);b.hidden=false;b.innerHTML=`<span>Previewing <b>${L.name}</b> — same elements, new arrangement</span><button class="pri" data-b="keep" type="button">Keep</button><button data-b="cancel" type="button">Cancel</button>`}
  else b.hidden=true;
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pbanner [data-b]');if(!b)return;if(b.dataset.b==='keep')keepPreview();if(b.dataset.b==='cancel')cancelPreview();if(b.dataset.b==='embkeep')plKeepEmb();if(b.dataset.b==='embcancel')plEmbCancel()});
/* ---------- frames, and little details pinned on photos ----------
   A frame (an offset colour block, a double block, a polaroid border or an offset outline) goes BEHIND a photo and a little design (tape, a star, thread, a
   button) goes on top of it. Both are Muse's own items: nothing of yours is moved, cropped or recoloured, each action is one Undo step, and either can be
   deleted in InDesign like anything else. A layout takes them along with the photo they belong to. */
const FRAME_STYLES=[['block','Offset block'],['double','Double block'],['polaroid','Polaroid'],['line','Offset line']];
const plOB=o=>({...o,x:o.x*PL.k,y:o.y*PL.k,w:o.w*PL.k,h:o.h*PL.k}); /* a thing from InDesign (points) in board units */
const plBox=o=>({x:o.x,y:o.y,w:o.w,h:o.h});
const boxHit=(a,b,pad)=>{pad=pad||0;return a.x<b.x+b.w+pad&&b.x<a.x+a.w+pad&&a.y<b.y+b.h+pad&&b.y<a.y+a.h+pad};
const boxIn=(a,b)=>a.x>=b.x-.5&&a.y>=b.y-.5&&a.x+a.w<=b.x+b.w+.5&&a.y+a.h<=b.y+b.h+.5;
const boxOv=(a,b)=>{const ix=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),iy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return ix>0&&iy>0?ix*iy:0};
const rotBox=(cx,cy,w,h,deg)=>{const t=deg*Math.PI/180,c=Math.abs(Math.cos(t)),sn=Math.abs(Math.sin(t)),bw=w*c+h*sn,bh=w*sn+h*c;return{x:cx-bw/2,y:cy-bh/2,w:bw,h:bh}};
function plShapeOn(o,e){ /* a colour block (yours or a Muse frame) behind a picture: it must match that picture (mostly inside it, similar in size), not just overlap it, so in a pile of overlapping photos each block still finds its own. Returns a score (0 = not this picture) */
  const ia=boxOv(o,e);if(!ia)return 0;const oa=o.w*o.h,ea=e.w*e.h,f=ia/oa,r=oa/ea,iou=ia/(oa+ea-ia);return f>=.5&&r>=.25&&r<=3&&iou>=.3?iou:0}
const plHasBlock=e=>PL.others.map(plOB).some(o=>o.k==='shape'&&plShapeOn(o,e));
function plPhotos(){ /* pictures worth decorating: photos (yours or Muse's), on the page, not tiny, not cut-outs */
  const pa=BW*BH;return cur().elements.filter(e=>(e.type==='image'||e.type==='picture')&&!isDecoEl(e)&&!plIsCutout(e)&&e.x+e.w/2>0&&e.y+e.h/2>0&&e.x+e.w/2<BW&&e.y+e.h/2<BH&&e.w*e.h>pa*.012)}
/* what a frame or a design must keep clear of: text, lines and groups (never covered), and the other pictures */
function plCtx(){
  const big=BW*BH*.5,O=PL.others.map(plOB).filter(o=>o.w*o.h<big); /* a page-sized background shape is not in the way: things sit on it */
  return{page:{x:6,y:6,w:BW-12,h:BH-12},occ:O.filter(o=>o.k==='text'||o.k==='line'||o.k==='group').map(plBox),
    solid:cur().elements.filter(e=>!isDecoEl(e)).map(e=>({id:e.id,x:e.x,y:e.y,w:e.w,h:e.h})),decos:cur().elements.filter(isDecoEl).map(plBox)};
}

/* ---- frames ---- */
const plFrameCols=prof=>{const cs=prof.colors.slice(0,6).map(c=>adj(c,0,-.02,clamp((.72-lightOf(c))*.75,-.12,.45)));return cs.length?cs:['#C9B8A6','#9DB3A8']}; /* the board's own colours, lightened toward a soft mount: dark ones become mid tones, pale ones stay pale */
const FRAME_DIRS=[[1,1],[-1,1],[1,-1],[-1,-1]];
function plFrameSpec(e,style,col,dir,sc){ /* the rectangles of a frame, in points relative to the spread; sc < 1 makes it slimmer for tight spots */
  sc=sc||1;const x=pts(e.x),y=pts(e.y),w=pts(e.w),h=pts(e.h),m=Math.min(w,h),pad=clamp(m*.07*sc,4,16),off=pad*.9,dx=FRAME_DIRS[dir][0]*off,dy=FRAME_DIRS[dir][1]*off;
  const R=(x0,y0,x1,y1,o)=>({x:x0,y:y0,w:x1-x0,h:y1-y0,...o});let rects;
  if(style==='polaroid'){const q=clamp(m*.06*sc,5,13);rects=[R(x-q,y-q,x+w+q,y+h+q*3.4,{fill:'paper',stroke:'#D6D0C6',weight:.5})]}
  else if(style==='line'){const q=pad*1.3;rects=[R(x-q+dx,y-q+dy,x+w+q+dx,y+h+q+dy,{stroke:adj(col[0],0,0,-.1),weight:1.25})]}
  else if(style==='double')rects=[R(x-pad*1.9-dx*.8,y-pad*1.9-dy*.8,x+w+pad*1.9-dx*.8,y+h+pad*1.9-dy*.8,{fill:col[1]}),R(x-pad+dx,y-pad+dy,x+w+pad+dx,y+h+pad+dy,{fill:col[0]})];
  else rects=[R(x-pad+dx,y-pad+dy,x+w+pad+dx,y+h+pad+dy,{fill:col[0]})];
  return{of:e.docId,rects,style,label:'Muse frame · '+style,meta:JSON.stringify({v:1,type:'frame',of:e.docId,style,colors:col})};
}
const plSpecBox=sp=>{const x0=Math.min(...sp.rects.map(q=>q.x)),y0=Math.min(...sp.rects.map(q=>q.y)),x1=Math.max(...sp.rects.map(q=>q.x+q.w)),y1=Math.max(...sp.rects.map(q=>q.y+q.h));return{x:x0*PL.k,y:y0*PL.k,w:(x1-x0)*PL.k,h:(y1-y0)*PL.k}};
function plFrameFor(e,style,col,ctx,rng,dir0){ /* a frame that stays on the page, off the text and off the neighbouring photos. Every frame of one batch leans the same way (like one light source); the other directions are the fallback */
  dir0=dir0||0;const order=style==='polaroid'?[0]:[dir0,...[0,1,2,3].filter(d=>d!==dir0).sort(()=>rng()-.5)];
  for(const sc of[1,.7,.5])for(const d of order){const sp=plFrameSpec(e,style,col,d,sc),bb=plSpecBox(sp);
    if(boxIn(bb,ctx.page)&&!ctx.occ.some(t=>boxHit(bb,t,2))&&ctx.solid.every(q=>q.id===e.id||boxOv(bb,q)<=q.w*q.h*.02||boxOv(q,e)>0))return sp}
  return null;
}
async function plFrames(style){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  if(PL.emb)PL.emb=null;if(preview)await keepPreview();
  await plPull(true);renderBanner();
  const all=plPhotos(),picked=all.filter(e=>sel.has(e.id)),rng=mulberry((Math.random()*1e9)|0),cols=plFrameCols(profile()),ctx=plCtx();
  if(!all.length){toast('Place a photo on the spread first: frames go behind photos');return}
  let pool,want=1e9,replace=[],blocked=0;
  if(picked.length){ /* the ones you selected; a frame Muse made earlier is swapped for the new one, a colour block of your own is left alone */
    pool=picked.filter(e=>{const mine=PL.frames.some(f=>f.of===e.docId);if(mine){replace.push(e.docId);return true}if(plHasBlock(e)){blocked++;return false}return true});
  }else{ /* nothing selected: a few of the bigger photos that have no mount yet */
    const free=all.filter(e=>!plHasBlock(e)).sort((a,b)=>b.w*b.h-a.w*a.h),n=clamp(Math.round(free.length*.4),1,4);
    pool=free.slice(0,Math.max(n,Math.ceil(n*1.8))).sort(()=>rng()-.5);want=n;
  }
  const specs=[],dir0=Math.floor(rng()*4);let i=Math.floor(rng()*cols.length);
  const noRoom=[];
  for(const e of pool){
    if(specs.length>=want)break;
    const col=[cols[i%cols.length],cols[(i+2)%cols.length]===cols[i%cols.length]?adj(cols[i%cols.length],24,0,-.12):cols[(i+2)%cols.length]],sp=plFrameFor(e,style,col,ctx,rng,dir0);
    if(sp){specs.push(sp);i++;ctx.solid.push({id:'f'+specs.length,...plSpecBox(sp)})}else noRoom.push(e);
  }
  if(!specs.length){toast(blocked&&!noRoom.length?'Those photos already have a colour block behind them':'There is no room around that photo for a frame: it would run over text or another photo');return}
  const r=await Host.call('decorate',{frames:specs,unframe:specs.map(s=>s.of).filter(id=>replace.includes(id)),undo:'Muse: Frame photos'});
  if(!r.ok){plErr(r);return}
  const bits=[`Framed ${specs.length} photo${specs.length>1?'s':''}`];if(blocked)bits.push(`${blocked} already had a colour block of yours`);if(noRoom.length)bits.push(`${noRoom.length} had no room`);
  if(r.data.skipped&&r.data.skipped.length)bits.push(r.data.skipped[0].why);
  toast(bits.join(' · ')+'. Edit > Undo steps back.');await plPull(true);
}
async function plUnframe(){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  const picked=plPhotos().filter(e=>sel.has(e.id)),r=await Host.call('unframe',{of:picked.map(e=>e.docId),all:!picked.length,undo:'Muse: Remove frames'});
  if(!r.ok){plErr(r);return}
  toast(r.data.removed?`Removed ${r.data.removed} frame${r.data.removed>1?'s':''} Muse made${picked.length?' for the selected photos':''}`:'There are no Muse frames to remove');await plPull(true);
}

/* ---- little designs ---- */
const detailRole=c=>detailDims(c.spec.detail).role; /* tape (across an edge), pin (on a corner or edge), corner (exactly on a photo's corners), free (beside a photo) */
function plDetailCards(n,prof,ind,r){const P=cur(),used=new Set(),out=[];for(let i=0;i<n;i++){const c=makeCard('detail',prof,ind,r,used,P,true,i);if(!c||String(c.key).includes('~'))break;used.add(c.key);out.push(c)}return out} /* distinct designs only: no colour variations of one already chosen */
/* Where each design goes. Tape lies across the top edge or a corner of a photo, stars and buttons are pinned on a corner or an edge, threads and
   scribbles sit in the open right beside a photo. Never over text, never over another design, never far from the photo it belongs to (a layout
   takes it along with that photo). Works in board units. Returns [{c, cx, cy, w, h, rot}] (rot in degrees, anticlockwise like InDesign) */
function plEmbPlan(anchors,cards,r){
  const ctx=plCtx(),U=(a,b)=>a+(b-a)*r(),sgn=()=>r()<.5?-1:1,placed=[],out=[],mar={x:AREA.x,y:AREA.y,w:AREA.w,h:AREA.h};
  const sizeOf=c=>{const d=detailDims(c.spec.detail);return{ar:d.ar,L0:d.L}};
  const fits=(bb,role,anchor)=>{
    if(!boxIn(bb,role==='free'?mar:ctx.page))return false;
    if(ctx.occ.some(t=>boxHit(bb,t,4)))return false;
    if(ctx.decos.concat(placed).some(t=>boxHit(bb,t,6)))return false;
    const area=bb.w*bb.h;let over=0;ctx.solid.forEach(q=>{if(!anchor||q.id!==anchor.id)over+=boxOv(bb,q)});
    return over<=area*(role==='free'?.06:.3);
  };
  const take=(c,cx,cy,w,h,rot,bb)=>{placed.push(bb);out.push({c,cx,cy,w,h,rot})};
  const tape=c=>{const{ar}=sizeOf(c);
    for(let t=0;t<16;t++){
      const ph=anchors[Math.floor(r()*anchors.length)],Lt=clamp(ph.w*U(.3,.45),70,200),Wt=Lt/ar,corner=r()<.4,left=r()<.5;
      let cx,cy,rot;
      if(corner){cx=left?ph.x+Wt*.2:ph.x+ph.w-Wt*.2;cy=ph.y+Wt*.15;rot=left?U(32,48):-U(32,48)} /* across a corner, on the diagonal */
      else{cx=ph.x+ph.w*U(.25,.75);cy=ph.y+U(-.1,.3)*Wt;rot=sgn()*U(3,13)} /* across the top edge, a little crooked */
      const bb=rotBox(cx,cy,Lt,Wt,rot);
      if(fits(bb,'tape',ph)){take(c,cx,cy,Lt,Wt,rot,bb);return true}
    }return false};
  const pin=c=>{const{ar,L0}=sizeOf(c);
    for(let t=0;t<20;t++){
      const ph=anchors[Math.floor(r()*anchors.length)],Ls=clamp(Math.min(ph.w,ph.h)*U(.28,.42)*(L0/110),54,190),w=ar>=1?Ls:Ls*ar,h=ar>=1?Ls/ar:Ls,rot=sgn()*U(0,20);
      let cx,cy;
      if(r()<.7){cx=r()<.5?ph.x+w*U(0,.3):ph.x+ph.w-w*U(0,.3);cy=r()<.5?ph.y+h*U(0,.3):ph.y+ph.h-h*U(0,.3)} /* a corner, half on and half off the photo */
      else if(r()<.5){cx=ph.x+ph.w*U(.2,.8);cy=r()<.5?ph.y+h*U(-.05,.2):ph.y+ph.h-h*U(-.05,.2)} /* along the top or bottom edge */
      else{cy=ph.y+ph.h*U(.2,.8);cx=r()<.5?ph.x+w*U(-.05,.2):ph.x+ph.w-w*U(-.05,.2)}
      const bb=rotBox(cx,cy,w,h,rot);
      if(fits(bb,'pin',ph)){take(c,cx,cy,w,h,rot,bb);return true}
    }return false};
  const free=c=>{const{ar,L0}=sizeOf(c),Ls=L0*U(1,1.3),w=ar>=1?Ls:Ls*ar,h=ar>=1?Ls/ar:Ls,cands=[];
    anchors.forEach(ph=>{const g=U(4,16);cands.push([ph.x-g-w/2,ph.y+ph.h*U(.1,.9)],[ph.x+ph.w+g+w/2,ph.y+ph.h*U(.1,.9)],[ph.x+ph.w*U(.1,.9),ph.y-g-h/2],[ph.x+ph.w*U(.1,.9),ph.y+ph.h+g+h/2])});
    cands.sort(()=>r()-.5);
    for(const[cx,cy]of cands){const rot=sgn()*U(0,14),bb=rotBox(cx,cy,w,h,rot);if(fits(bb,'free',null)){take(c,cx,cy,w,h,rot,bb);return true}}
    return pin(c)};
  /* photo corners: the corner of the paper sits exactly on the photo's corner (two opposite corners of one photo), turned to fit each */
  const corner=c=>{const{L0}=sizeOf(c);
    for(let t=0;t<10;t++){const ph=anchors[Math.floor(r()*anchors.length)],s=clamp(Math.min(ph.w,ph.h)*.16,30,L0*1.4),o=s*.06,pair=r()<.5?[[0,0,0],[1,1,180]]:[[1,0,-90],[0,1,90]];
      const spots=pair.map(([ix,iy,rot])=>{const cx=ix?ph.x+ph.w-s/2+o:ph.x+s/2-o,cy=iy?ph.y+ph.h-s/2+o:ph.y+s/2-o;return{cx,cy,rot,bb:{x:cx-s/2,y:cy-s/2,w:s,h:s}}});
      if(spots.every(q=>fits(q.bb,'pin',ph))){spots.forEach(q=>take(c,q.cx,q.cy,s,s,q.rot,q.bb));return true}}
    return false};
  cards.forEach(c=>{const role=detailRole(c);(role==='tape'?tape:role==='pin'?pin:role==='corner'?corner:free)(c)});
  return out;
}
async function plPlaceDetails(plan,frameSpecs,undo){ /* one Undo step: the frames behind and the designs on top */
  const details=[];
  for(const p of plan){
    const el={type:'object',data:{spec:cp(p.c.spec),deco:1},label:p.c.title,w:p.w,h:p.h},path=await plRender(el);
    details.push({file:path,x:pts(p.cx-p.w/2),y:pts(p.cy-p.h/2),w:pts(p.w),h:pts(p.h),rot:p.rot,label:'Muse · '+p.c.title,meta:plMeta(el,p.c)});
  }
  return Host.call('decorate',{frames:frameSpecs||[],details,undo});
}
const EMB_CAP=12;
async function plEmbellish(){
  if(!PL.hasDoc){toast('Open an InDesign document first');return}
  if(preview)await keepPreview();
  if(PL.emb)await plEmbCancel(true); /* pressed again before Keep: take the last set away and try another */
  await plPull(true);
  const P=cur(),photos=plPhotos(),have=P.elements.filter(isDecoEl).length;
  if(!photos.length){toast('Place a photo or two first: Muse pins its details on your photos');return}
  if(have>=EMB_CAP){toast(`This spread already has ${have} little designs. Delete a few in InDesign, or press Shuffle to rearrange them with their photos.`);return}
  const r=mulberry((Math.random()*1e9)|0),prof=profile(),ind=effInd(prof),ctx=plCtx(),cols=plFrameCols(prof);
  /* frames: about two photos in five, the bigger ones, each in a style chosen at random */
  const free=photos.filter(e=>!plHasBlock(e)).sort((a,b)=>b.w*b.h-a.w*a.h),nf=photos.length>=2?clamp(Math.round(photos.length*.4),1,4):0,specs=[];
  const styles=['block','block','double','polaroid','line'],dir0=Math.floor(r()*4);let ci=Math.floor(r()*cols.length);
  free.slice(0,Math.max(nf,Math.ceil(nf*1.8))).sort(()=>r()-.5).forEach(e=>{
    if(specs.length>=nf)return;const st=styles[Math.floor(r()*styles.length)],col=[cols[ci%cols.length],cols[(ci+2)%cols.length]===cols[ci%cols.length]?adj(cols[ci%cols.length],24,0,-.12):cols[(ci+2)%cols.length]],sp=plFrameFor(e,st,col,ctx,r,dir0);
    if(sp){specs.push(sp);ci++;ctx.solid.push({id:'f'+specs.length,...plSpecBox(sp)})}});
  /* designs: three to seven, in a mix of tape, pinned stickers and thread/scribbles, chosen to suit the board */
  const n=clamp(Math.round(photos.length*.7)+2,3,7),all=plDetailCards(18,prof,ind,r),by={tape:[],pin:[],free:[],corner:[]};all.forEach(c=>by[detailRole(c)].push(c));
  const wantTape=photos.some(p=>p.w>=150)?(n>=5?2:1):0,wantPin=Math.round(n*.4),pick=[];
  [['tape',wantTape],['corner',by.corner.length&&r()<.6?1:0],['pin',wantPin],['free',n-wantTape-wantPin]].forEach(([k,m])=>{for(let i=0;i<m&&by[k].length;i++)pick.push(by[k].shift())});
  Object.values(by).flat().forEach(c=>{if(pick.length<n)pick.push(c)});
  const plan=plEmbPlan(photos,pick,r);
  if(!plan.length&&!specs.length){toast('There is no free room around the photos for details: they would cover text or each other');return}
  try{
    const res=await plPlaceDetails(plan,specs,'Muse: Embellish');
    if(!res.ok){plErr(res);return}
    PL.emb={ids:[...res.data.frames,...res.data.details],frames:res.data.frames.length,details:res.data.details.length};
    renderBanner();await plPull(true);
    if(res.data.skipped&&res.data.skipped.length)plLog('Embellish skipped: '+res.data.skipped.map(s=>s.why).join('; '));
  }catch(e){toast(String(e&&e.message||e))}
}
async function plEmbCancel(quiet){
  const e=PL.emb;if(!e)return;PL.emb=null;renderBanner();
  const r=await Host.call('removeMany',{ids:e.ids,undo:'Muse: Cancel embellish'});if(!r.ok)plErr(r);else if(!quiet)toast('Taken away again');
  await plPull(true);
}
function plKeepEmb(){if(!PL.emb)return;PL.emb=null;renderBanner();toast('Kept. Move, resize or delete any of it in InDesign. Shuffle takes details along with their photos.')}
async function plAddDetail(c){ /* Add on a card in the Details tab: pinned on the selected photo (or one of them), not dropped in the middle of nowhere */
  try{
    await plPull(true);
    const ne=cardToElem(c),r=mulberry((Math.random()*1e9)|0),photos=plPhotos(),picked=photos.filter(e=>sel.has(e.id)),pool=picked.length?picked:photos,plan=pool.length?plEmbPlan(pool,[c],r):[];
    let p=plan[0];
    if(!p){const sp=freeSpot(ne.w,ne.h);p={c,cx:sp.x+ne.w/2,cy:sp.y+ne.h/2,w:ne.w,h:ne.h,rot:(r()-.5)*16}}
    const res=await plPlaceDetails([p],[],'Muse: Add '+c.title);
    if(!res.ok){plErr(res);return}
    learn(c.tags,.4);toast(`Added “${c.title}”${plan[0]?' on a photo':''}. Move or resize it in InDesign.`);
    await plPull(true);if(res.data.details[0]!=null)Host.call('select',{ids:[res.data.details[0]]});
  }catch(e){toast(String(e&&e.message||e))}
}
const plEmbHTML=()=>`<div class="embox"><h4>Make the page feel made</h4>
  <p class="sub">Muse can frame a few of your photos and pin little designs on them: tape, stars, thread. It adds its own items and never moves, crops or recolours yours.</p>
  <div class="row"><button class="mini-btn pri" type="button" data-pl="embellish">✦ Embellish my page</button></div>
  <h5>Frame photos</h5><div class="row frs">${FRAME_STYLES.map(([k,n])=>`<button class="mini-btn" type="button" data-pl="frame:${k}">${n}</button>`).join('')}</div>
  <p class="sub">Select photos first to frame just those; select none and Muse picks a few. <button class="linkbtn" type="button" data-pl="unframe">Remove Muse frames</button></p></div>`;
{const _sh=suggestHTML;window.suggestHTML=function(kind){const h=_sh(kind);return kind==='detail'?h.replace('<div class="note">',plEmbHTML()+'<div class="note">'):h}}

/* the document is edited in InDesign, not here: no board keys, no board deletes */
function removeSelected(){toast('Delete things in InDesign itself: select the frame and press Delete. Muse never removes anything for you.')}
addEventListener('keydown',e=>{
  if(/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))return;
  if(e.key==='Escape'&&(rcOpen||rcDock))rcClose();
  e.stopImmediatePropagation();
},true);

/* ---------- recolouring items Muse added to the page ---------- */
function rcOpenDock(el){
  if(el.origin!=='added'){toast('Your own images are never recoloured — only what Muse added can be');return}
  if(!RC_KINDS.includes(el.type)||!el.data||!el.data.spec)return;
  if(rcOpen){rcOpen=null;renderTab(true)}
  rcCloseDock();rcDock={id:el.id,before:null};rcRenderDock();
}
function rcCloseDock(){if(!rcDock)return;rcDock=null;const b=$('#rcDock');b.hidden=true;b.innerHTML=''}
function rcPaint(t,quick){
  if(t.card){const n=document.querySelector(`#tabBody .card[data-cid="${t.card.cid}"]`);if(n&&!quick){const p=n.querySelector('.prev');if(p)p.outerHTML=prevHTML(t.card);const ti=n.querySelector('.ctitle');if(ti)ti.textContent=t.card.title;const b=n.querySelector('[data-act=recolour]');if(b)b.textContent='◐ '+(t.spec.rc0?'Recoloured':'Recolour')}}
  if(t.el&&!quick)plPushSpec(t.el);
  rcSyncBox(t);
}
function plPushSpec(el){ /* after a pause in the editing, remake the picture and swap it into the same frame in InDesign (one Undo step) */
  PL.editing.set(el.id,(PL.editing.get(el.id)||0)+1);clearTimeout(PL.pushT[el.id]);
  PL.pushT[el.id]=setTimeout(async()=>{
    try{
      const path=await plRender(el),r=await Host.call('replace',{id:el.docId,file:path,meta:plMeta(el),label:'Muse · '+el.label,undo:'Muse: Recolour'});
      if(!r.ok)plErr(r);
    }catch(e){toast(String(e&&e.message||e))}
    PL.editing.set(el.id,Math.max(0,(PL.editing.get(el.id)||1)-1));plPull(true);
  },700);
}

/* ---------- settings live inside the document (so every InDesign file is its own project) ---------- */
function save(){
  clearTimeout(save._t);
  save._t=setTimeout(async()=>{
    if(!PL.hasDoc)return;
    try{
      const P=cur(),json=JSON.stringify({v:1,industry:P.industry,vibe:P.vibe,ref:P.ref,refStyle:P.refStyle||'harvard',topics:P.topics,tilt:PL.tilt,prefs:P.prefs,refOut:P.refOut||[]});
      if(json!==PL.metaSaved){const r=await Host.call('setDoc',{json});if(r.ok)PL.metaSaved=json}
      for(const e of P.elements){ /* credit details typed for one of your own images stay with its frame */
        const s=e.origin==='original'&&e.data.source;if(!s)continue;
        const touched=s.creator||s.publisher||s.title||s.url||s.year||s.site||s.accessed||!['auto','website'].includes(s.platform);if(!touched)continue; /* only what you typed is saved with the frame */
        const j=JSON.stringify(s);if(PL.srcSaved.get(e.docId)!==j){const r=await Host.call('setSrc',{id:e.docId,json:j});if(r.ok)PL.srcSaved.set(e.docId,j)}
      }
    }catch(e){}
  },700);
}

/* ---------- References: ask InDesign what each linked picture says about itself (read only), then put the list in the document ---------- */
let plRefsBusy=false;
async function plFillRefs(){
  if(!PL.hasDoc||plRefsBusy)return;
  const todo=cur().elements.filter(e=>e.origin==='original'&&e.docId!=null&&!PL.refsAsked.has(e.docId+'|'+(e._lk||'')));
  if(!todo.length)return;
  plRefsBusy=true;
  try{
    todo.forEach(e=>PL.refsAsked.add(e.docId+'|'+(e._lk||'')));
    for(let i=0;i<todo.length;i+=20){
      const batch=todo.slice(i,i+20),r=await Host.call('refs',{ids:batch.map(e=>e.docId)});
      if(!r.ok){plLog('Could not read where pictures came from: '+r.error);break}
      r.data.items.forEach(info=>{const e=batch.find(x=>x.docId===info.id);if(e)e.data.auto=info});
    }
    renderRail();if(tab==='refs')renderTab(true);
  }catch(err){plLog('References: '+(err&&err.message||err))}
  finally{plRefsBusy=false}
}
setInterval(()=>{if(document.visibilityState==='visible')plFillRefs()},4000);
/* Where the reference list goes: a free spot inside the margins, never on any text and never over a picture (touching one at a corner at most), low on the
   page by preference. If the page is full it goes on the pasteboard beside the spread rather than over your work. Points, relative to the spread. */
const creditsHeight=(text,pt,w)=>{const cpl=Math.max(10,Math.floor(w/(pt*.5)));return text.split('\r').reduce((s,l)=>s+Math.max(1,Math.ceil(l.length/cpl)),0)*pt*1.25*1.12+4};
function plCreditsSpot(text,pt){
  const k=PL.k,A={x:AREA.x/k,y:AREA.y/k,w:AREA.w/k,h:AREA.h/k},B=b=>({x:b.x/k,y:b.y/k,w:b.w/k,h:b.h/k});
  const tx=textBoxes().map(B),solid=cur().elements.map(B).concat((PL.others||[]).filter(o=>o.k!=='text').map(o=>({x:o.x,y:o.y,w:o.w,h:o.h}))).filter(b=>b.w*b.h<A.w*A.h*.6);
  let best=null;
  for(const f of[1,.75,.6,.5,.4,.33,.25]){
    const w=Math.min(A.w,Math.max(150,A.w*f)),h=creditsHeight(text,pt,w);if(h>A.h)continue;
    for(let i=0;i<=24;i++)for(let j=0;j<=24;j++){
      const R={x:A.x+(A.w-w)*i/24,y:A.y+(A.h-h)*j/24,w,h};
      if(tx.some(t=>ovArea(R,t,6)>0))continue;
      let ov=0;solid.forEach(b=>{ov+=ovArea(R,b,0)});const fr=ov/(w*h);if(fr>.04)continue;
      const sc=fr*12+(1-(R.y-A.y)/Math.max(1,A.h-h))*.6+(1-f)*.35; /* free first, then low on the page, then wide */
      if(!best||sc<best.sc)best={...R,sc,fr};
    }
  }
  return best;
}
async function plInsertCredits(){
  await plFillRefs();
  const P=cur(),list=allRefsHTML(P.refStyle||'harvard').map(refPlain);
  if(!list.length){toast('Fill in your images’ details in References first: only finished references go into the document');return}
  const text='References\r'+list.join('\r');let pt=7.5,spot=plCreditsSpot(text,pt);
  if(!spot){pt=6.5;spot=plCreditsSpot(text,pt)}
  const paste=!spot;
  if(paste){const w=Math.min(260,PL.spread.w*.4);spot={x:PL.spread.w+24,y:24,w,h:creditsHeight(text,pt,w)}}
  const r=await Host.call('credits',{text,x:spot.x,y:spot.y,w:spot.w,h:spot.h,pt});
  if(!r.ok){plErr(r);return}
  toast(r.data.updated?'References updated in the document (the list stays where you put it)':paste?'There is no free space on this page for the references without covering your work, so they are on the pasteboard to the right of the spread: make room and drag them in':'References added in a free spot on the page, clear of your text and pictures');
  await plPull(true);
}
/* plain text of a line of the check, for the report you can paste to Claude */
const plPlain=h=>String(h).replace(/<br>/g,' ').replace(/<[^>]+>/g,'').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const plNow=()=>{const d=new Date(),t=n=>('0'+n).slice(-2);return t(d.getHours())+':'+t(d.getMinutes())+':'+t(d.getSeconds())};
const plNotes=()=>(window.MUSE_LOG||[]).filter(x=>!/Panel engine:/.test(x)).slice(-8);
function plConnLine(){ /* what the box says before (or without) a full check: the live state from the 2.5 s reads */
  const P=cur();
  return PL.hasDoc
    ?`<div class="chk"><span class="g">✔</span> Connected to <b>${esc(P.name)}</b>. Muse reads the open spread every few seconds. It only changes your document when you press Add, Replace, Recolour, Shuffle or choose a layout, and each change is one step in Edit &gt; Undo.</div>`
    :`<div class="chk"><span class="r">✖</span> <b>Not connected.</b> ${esc(PL.lastErr||'Open an InDesign document to begin.')}</div>`;
}
async function plDiag(){
  PL.diagAuto=true;
  const box=$('#plDiag');if(box)box.innerHTML='Checking…';
  const lines=[],rep=[];
  const add=(good,html)=>{lines.push(`<div class="chk"><span class="${good?'g':'r'}">${good?'✔':'✖'}</span> ${html}</div>`);rep.push((good?'OK    ':'FAIL  ')+plPlain(html))};
  const done=()=>{
    const notes=plNotes();
    PL.diagHTML=lines.join('')+(notes.length?`<div class="sub notes">Recent notes:<br>${notes.map(esc).join('<br>')}</div>`:'')+`<div class="sub">Checked at ${plNow()}</div>`;
    PL.diagText=['Muse Boards for InDesign · build '+PL.build,'Panel engine: '+navigator.userAgent,...rep,...(notes.length?['','Recent notes:',...notes]:[])].join('\n');
    const b=$('#plDiag');if(b)b.innerHTML=PL.diagHTML;
  };
  add(Host.live,Host.live?'The panel is running inside InDesign':'The panel is not running inside InDesign. Open it with Window &gt; Extensions (Legacy) &gt; Muse Boards.');
  if(!Host.live){done();return}
  const tm=String(await Host.eval('typeof Muse'));
  if(tm!=='object'){add(false,`Muse’s InDesign script is not loaded (InDesign answered “${esc(tm)}”). Quit InDesign, run Install Muse.command again, then reopen InDesign.`);done();return}
  let p;try{p=await Host.call('ping',{})}catch(e){p={ok:false,error:String(e&&e.message||e)}}
  if(!p.ok){add(false,`Muse’s InDesign script did not answer: ${esc(p.error)}`);done();return}
  add(true,`${esc(p.data.host)} ${esc(p.data.version)} · Muse’s InDesign script ${esc(p.data.muse)}`);
  add(!!p.data.hasDoc,p.data.hasDoc?`Document: <b>${esc(p.data.doc)}</b>`:'No document with a layout window is open. Open or create one.');
  try{const f=PL.tmp+'/check.txt';Host.writeBytes(f,new TextEncoder().encode('muse'));const same=Host.readBase64(f).replace(/\s/g,'')==='bXVzZQ==';add(same,same?'Temporary folder: OK':'Temporary folder: wrote a file but could not read it back')}catch(e){add(false,'Temporary folder: '+esc(e.message))}
  if(p.data.hasDoc){
    const l=await Host.call('list',{});
    if(!l.ok)add(false,'Reading the spread failed: '+esc(l.error));
    else{
      const imgs=l.data.items.filter(i=>i.kind==='image'),mine=l.data.items.filter(i=>i.kind==='muse').length;
      add(true,`This spread: ${imgs.length} image${imgs.length===1?'':'s'}, ${mine} Muse item${mine===1?'':'s'}, ${Math.round(l.data.spread.w)} × ${Math.round(l.data.spread.h)} pt`);
      if(imgs.length){ /* the one step most likely to differ in real InDesign: asking it for a preview picture of a frame (read only) */
        const first=imgs[0],t=await Host.call('thumb',{id:first.id,dir:PL.tmp,max:320});
        if(t.ok){try{add(true,`Preview of “${esc(first.name)}”: OK (${Math.max(1,Math.round(Host.readBase64(t.data.path).length*.75/1024))} KB)`)}catch(e){add(false,`Preview of “${esc(first.name)}” was made but could not be read: ${esc(e.message)}`)}}
        else add(false,`Preview of “${esc(first.name)}” failed: ${esc(t.error)}`);
      }else add(true,'No images on this spread yet. Place one to see suggestions built around it.');
    }
  }
  done();
}
async function plReport(){
  if(!PL.diagText)await plDiag();
  try{await copyText(PL.diagText);toast('Report copied. Paste it into your chat with Claude.')}
  catch(e){toast('Could not copy automatically. Select the text in the box and copy it by hand.')}
}
function plConnHTML(){ /* first thing on the Me tab, so it is easy to find */
  return `<h3>InDesign connection</h3><div class="pl-conn" id="plDiag">${PL.diagHTML||plConnLine()}</div>
  <div class="row"><button class="mini-btn pri" type="button" data-pl="diag">Check connection</button><button class="mini-btn" type="button" data-pl="report">Copy report</button></div>
  <p class="sub" style="margin:6px 0 0">Muse Boards for InDesign · build ${esc(PL.build)}</p><hr class="pl-sep">`;
}
{const _refs=refsHTML;window.refsHTML=function(){return _refs()+`<div class="row"><button class="mini-btn pri" type="button" data-pl="credits">Insert references into InDesign</button></div>`}}
{const _me=meHTML;window.meHTML=function(){return plConnHTML()+_me()}}
/* the first time the Me tab opens, run the full check by itself, so the answer is already there */
{const _rt=renderTab;window.renderTab=function(){const r=_rt.apply(this,arguments);if(tab==='me'&&!PL.diagAuto&&Host.live){PL.diagAuto=true;setTimeout(plDiag,0)}return r}}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-pl]');if(!b)return;const a=b.dataset.pl;if(a==='credits')plInsertCredits();if(a==='diag')plDiag();if(a==='report')plReport();if(a==='embellish')plEmbellish();if(a==='unframe')plUnframe();if(/^frame:/.test(a))plFrames(a.slice(6))});

/* ---------- start ---------- */
(async function plBoot(){
  document.body.classList.add('plugin');
  if(/Win/i.test(navigator.platform||navigator.userAgent))document.body.classList.add('win'); /* Windows: slimmer scrollbars, see plugin.css */
  const i=TABS.findIndex(t=>t.id==='export');if(i>=0)TABS.splice(i,1);
  HOSTS.indesign.ext='Changes go straight into your InDesign document';
  S={projects:[newProject('InDesign')],cur:null,host:'indesign',panel:true,seeded:true};S.cur=S.projects[0].id;
  window.__muse.addCard=addCard;window.__muse.doShuffle=doShuffle;
  try{
    if(!Host.live)throw new Error('Muse for InDesign runs inside InDesign: Window > Extensions (Legacy) > Muse Boards.');
    try{Host.keys()}catch(e){}
    PL.tmp=Host.sys('userData')+'/Muse/tmp';Host.ensureDir(PL.tmp);Host.clean(PL.tmp);
    if(!await Host.load(PL.hostVersion))throw new Error('Muse could not load its InDesign script (version '+PL.hostVersion+').');
  }catch(e){PL.lastErr=String(e&&e.message||e);plLog('Start-up: '+PL.lastErr)}
  renderAll();fitBoard();refreshAll();plBar();
  if(Host.live&&!PL.lastErr){
    await plPull(true);
    setInterval(()=>{if(document.visibilityState==='visible')plPull()},2500);
    addEventListener('focus',()=>plPull());
  }
})();
