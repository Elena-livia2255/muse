'use strict';
/* =====================================================================
   MUSE for Chrome and Edge: the side panel. Loaded after app.js (Muse's own screens and suggestion engine, shared with the web
   page and the InDesign panel).

   Muse sits beside Canva, PowerPoint for the web, Google Slides, Figma, Adobe Express or Miro. It cannot reach into those
   documents, so it works the way you would by hand:
   - your board is the pictures you give it: drop or paste them into the panel, or press "Read this page" to let Muse look at the
     page you have open (a screenshot of it, analysed here for colours and mood; the page's title also tells Muse its subject);
   - "Copy" on a suggestion puts it on the clipboard as a picture, so ⌘V / Ctrl+V pastes it into Canva, PowerPoint, Slides, Keynote,
     Word...; "Download" saves it as a file; you can also drag a preview out of the panel;
   - everything you copied is kept in the "Take it" tab, to save all at once (images in a zip, colours as hex codes or a swatch file).
   Nothing is sent anywhere. State is kept in the browser (chrome.storage, or the panel's own storage when that is missing).
   ===================================================================== */
const XT={KEY:'muse.ext.v1',build:'__BUILD__',warned:false,cache:new Map(),ready:new Map()};
const xMac=/Mac|iPhone|iPad/i.test(navigator.platform||navigator.userAgent),PASTE=xMac?'⌘V':'Ctrl+V';
const xHasChrome=()=>!!(window.chrome&&chrome.runtime&&chrome.runtime.id);
const xStore={
  ok:()=>!!(window.chrome&&chrome.storage&&chrome.storage.local),
  get:k=>new Promise(res=>{try{const p=chrome.storage.local.get(k,o=>res(o&&o[k]));if(p&&p.then)p.then(o=>res(o&&o[k]),()=>res(undefined))}catch(e){res(undefined)}}),
  set:(k,v)=>new Promise(res=>{try{const done=()=>res(!(chrome.runtime&&chrome.runtime.lastError));const p=chrome.storage.local.set({[k]:v},done);if(p&&p.then)p.then(done,()=>res(false))}catch(e){res(false)}})
};

/* ---------- remembering the boards ---------- */
function save(){
  clearTimeout(save._t);
  save._t=setTimeout(async()=>{
    const json=JSON.stringify(S);let ok=false;
    if(xStore.ok())ok=await xStore.set(XT.KEY,json);
    if(!ok){try{localStorage.setItem(XT.KEY,json);ok=true}catch(e){}}
    if(!ok&&!XT.warned){XT.warned=true;toast('This browser would not let Muse remember your board, so it will be empty next time.')}
  },300);
}
async function xLoad(){
  let raw=null;
  if(xStore.ok())raw=await xStore.get(XT.KEY);
  if(!raw){try{raw=localStorage.getItem(XT.KEY)}catch(e){}}
  try{const s=raw?JSON.parse(raw):null;if(s&&s.projects&&s.projects.length){s.projects.forEach(p=>{if(!p.topics)p.topics={on:[],off:[]};if(!p.prefs)p.prefs={learn:true,tags:{},hidden:[]};if(!p.elements)p.elements=[]});return s}}catch(e){}
  return null;
}
function xFresh(){const P=newProject('My mood board');return{projects:[P],cur:P.id,host:'web',panel:true,seeded:true}}

/* ---------- the subject of the page: its title (when Chrome lets Muse see it) ---------- */
function pageTexts(){const P=cur();return[P&&P.pageTitle||''].filter(Boolean)}
async function xActiveTab(){try{if(!(window.chrome&&chrome.tabs&&chrome.tabs.query))return null;const t=await chrome.tabs.query({active:true,lastFocusedWindow:true});return(t&&t[0])||null}catch(e){return null}}
const xCleanTitle=t=>String(t||'').replace(/\s*[-–—|·]\s*(Canva|Google Slides|PowerPoint|Microsoft PowerPoint( Online)?|Figma|Adobe Express|Miro|Keynote)\s*$/i,'').trim();
async function xTitleFromTab(){const t=await xActiveTab();if(t&&t.title){const P=cur(),n=xCleanTitle(t.title);if(n&&n!==P.pageTitle){P.pageTitle=n;save();maybeRefresh();renderCtxSoft();renderRail();if(tab!=='refs')renderTab(true)}}}

/* ---------- "Read this page": a screenshot of the page you have open becomes one picture on your board ---------- */
async function xCapture(){
  const w=await chrome.windows.getCurrent();
  return chrome.tabs.captureVisibleTab(w&&w.id,{format:'jpeg',quality:85});
}
async function xReadPage(btn){
  if(!(window.chrome&&chrome.tabs&&chrome.tabs.captureVisibleTab)){toast('Open Muse from the toolbar button (✦) beside the page you want it to read.');return}
  if(btn){btn.disabled=true;btn.textContent='Reading…'}
  try{
    let url=null;
    try{url=await xCapture()}catch(e){
      /* Chrome only lets an extension see a page after you allow it: ask once (you can take it back in the extension's details) */
      let ok=false;try{ok=await chrome.permissions.request({origins:['<all_urls>']})}catch(e2){}
      if(!ok){toast('Muse needs your permission to look at the page. Press Read this page again and choose Allow.');return}
      url=await xCapture();
    }
    const im=await loadImg(url),W=im.naturalWidth,H=im.naturalHeight;
    /* design tools put toolbars round the edges: keep the middle, where the design is */
    const sx=Math.round(W*.14),sy=Math.round(H*.12),sw=W-2*sx,sh=H-2*sy,k=Math.min(1,900/Math.max(sw,sh)),cv=document.createElement('canvas');
    cv.width=Math.max(1,Math.round(sw*k));cv.height=Math.max(1,Math.round(sh*k));cv.getContext('2d').drawImage(im,sx,sy,sw,sh,0,0,cv.width,cv.height);
    const t=await xActiveTab(),title=xCleanTitle(t&&t.title)||'This page',P=cur(),id=uid(),an=analyseCanvas(cv,title);
    if(t&&t.title)P.pageTitle=title;
    mutate(()=>{
      P.elements=P.elements.filter(e=>!(e.data&&e.data.page)); /* one page picture at a time: the newest replaces the last */
      placeOriginal({id,src:cv.toDataURL('image/jpeg',.85),name:'Page: '+title,ar:cv.width/cv.height,analysis:an,source:{platform:'generated'}});
      const el=byId(id);if(el)el.data.page=true;
    });
    refreshAll();toast(`Read “${title}”: its colours and subject now guide the suggestions`);
  }catch(e){toast('Muse could not read this page ('+(e&&e.message||e)+'). Some pages, like the Chrome Web Store, cannot be read.')}
  finally{if(btn){btn.disabled=false;btn.textContent='◎ Read this page'}}
}

/* ---------- your board, at the top of the panel ---------- */
function xMountRefs(){
  if($('#xrefs'))return;
  const box=document.createElement('div');box.id='xrefs';
  box.innerHTML=`<div class="xr-head"><b>Your board</b><span class="opt">the pictures Muse learns from</span></div>
    <div class="xr-row" id="xrThumbs"></div>
    <div class="xr-btns"><button type="button" class="mini-btn" data-x="add">＋ Add pictures</button><button type="button" class="mini-btn" data-x="read" title="Muse looks at the page you have open (Canva, Slides, PowerPoint…) for its colours and subject">◎ Read this page</button></div>
    <small class="xr-note">Drop or paste pictures here. They stay on this computer.</small>
    <input type="file" id="xFile" accept="image/*" multiple hidden>`;
  $('#mHead').after(box);
  box.addEventListener('click',e=>{const b=e.target.closest('[data-x]');if(!b)return;
    if(b.dataset.x==='add')$('#xFile').click();
    if(b.dataset.x==='read')xReadPage(b);
    if(b.dataset.x==='rm'){const id=b.dataset.id;mutate(()=>{cur().elements=cur().elements.filter(e=>e.id!==id)});refreshAll()}});
  $('#xFile').addEventListener('change',e=>{handleFiles([...e.target.files]);e.target.value=''});
}
function xRenderRefs(){
  const box=$('#xrThumbs');if(!box)return;
  const imgs=cur().elements.filter(e=>e.origin==='original'&&e.type==='image');
  box.innerHTML=imgs.length?imgs.map(e=>`<span class="xr-t${e.data.page?' page':''}" title="${esc(e.data.name||'')}"><img alt="" src="${e.data.src}"><button type="button" data-x="rm" data-id="${e.id}" title="Take it off the board (your file is not touched)">×</button></span>`).join('')
    :'<span class="xr-empty">No pictures yet: suggestions are general until you add some.</span>';
}
{const _rb=renderBoard;window.renderBoard=function(){const r=_rb.apply(this,arguments);xRenderRefs();return r}}
/* drop or paste pictures anywhere on the panel */
['dragenter','dragover'].forEach(t=>document.addEventListener(t,e=>{if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files')){e.preventDefault();document.documentElement.classList.add('xdrag')}}));
['dragleave','drop'].forEach(t=>document.addEventListener(t,e=>{if(t==='drop'||!e.relatedTarget)document.documentElement.classList.remove('xdrag')}));
document.addEventListener('drop',e=>{const f=e.dataTransfer&&[...e.dataTransfer.files].filter(x=>/^image\//.test(x.type));if(!f||!f.length){if(e.dataTransfer&&[...e.dataTransfer.types].includes('Files'))e.preventDefault();return}e.preventDefault();handleFiles(f)});
document.addEventListener('paste',e=>{if(/INPUT|TEXTAREA/.test((e.target&&e.target.tagName)||''))return;const f=[...((e.clipboardData&&e.clipboardData.files)||[])].filter(x=>/^image\//.test(x.type));if(f.length){e.preventDefault();handleFiles(f)}});

/* ---------- a suggestion as a picture ---------- */
const xBlobPng=async blob=>{if(blob.type==='image/png')return blob;const bm=await createImageBitmap(blob),c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;c.getContext('2d').drawImage(bm,0,0);return canvasBlob(c,'image/png')};
async function xFromPreview(c){ /* last resort: draw the card's own preview larger */
  const n=document.querySelector(`#tabBody .card[data-cid="${c.cid}"] .prev`);if(!n)throw new Error('nothing to draw');
  const im=n.querySelector('img'),sv=n.querySelector('svg');
  if(im){const i=await loadImg(im.src),cv=document.createElement('canvas');cv.width=i.naturalWidth;cv.height=i.naturalHeight;cv.getContext('2d').drawImage(i,0,0);return canvasBlob(cv,'image/png')}
  if(sv){const r=sv.getBoundingClientRect(),w=Math.max(1,r.width||170),h=Math.max(1,r.height||128),k=1600/Math.max(w,h);return canvasBlob(await svgCanvas(new XMLSerializer().serializeToString(sv),w*k,h*k),'image/png')}
  throw new Error('nothing to draw');
}
async function xRender(c){ /* {file: Blob in its own format, png: Blob, name, text} */
  const name=slug(c.title||c.kind);
  if(c.kind==='palette'){const b=await canvasBlob(paletteCanvas(c.spec.colors,1200,300),'image/png');return{file:b,png:b,name:name+'.png',text:c.spec.colors.map(x=>x.toUpperCase()).join(', ')}}
  if(c.kind==='backdrop'){const b=await canvasBlob(await svgCanvas(bgSVG(c.spec),1920,1080),'image/png');return{file:b,png:b,name:name+'.png'}}
  try{
    const ne=cardToElem(c);
    if(ne){const f=(await elementFiles({type:ne.type,data:ne.data,label:c.title,w:ne.w,h:ne.h},1600,false))[0];
      if(f){const jpg=/\.jpe?g$/i.test(f.name),file=new Blob([f.data],{type:jpg?'image/jpeg':'image/png'});return{file,png:await xBlobPng(file),name:f.name}}}
  }catch(e){console.warn('Muse: drawing from the card instead',e)}
  const b=await xFromPreview(c);return{file:b,png:b,name:name+'.png'};
}
const xDataURL=b=>new Promise(res=>{const fr=new FileReader();fr.onload=()=>res(fr.result);fr.readAsDataURL(b)});
function xRenderCached(c){ /* each card is drawn once; a data URL is kept ready too, because a drag has to hand its picture over at once */
  const k=c.cid;
  if(!XT.cache.has(k)){const p=xRender(c);XT.cache.set(k,p);p.then(r=>xDataURL(r.png)).then(u=>{XT.ready.set(k,u);if(XT.ready.size>24)XT.ready.delete(XT.ready.keys().next().value)}).catch(()=>XT.cache.delete(k));if(XT.cache.size>24)XT.cache.delete(XT.cache.keys().next().value)}
  return XT.cache.get(k);
}

/* "Copy" (the card's Add button): the picture on the clipboard, and a note of it in the Take it tab */
async function addCard(c){
  try{
    const job=xRenderCached(c),item={'image/png':job.then(r=>r.png)};
    if(c.kind==='palette')item['text/plain']=job.then(r=>new Blob([r.text],{type:'text/plain'}));
    try{await navigator.clipboard.write([new ClipboardItem(item)])}
    catch(e){const r=await job,it={'image/png':r.png};if(r.text)it['text/plain']=new Blob([r.text],{type:'text/plain'});await navigator.clipboard.write([new ClipboardItem(it)])}
    xCollect(c);learn(c.tags||[],.4);
    toast(`Copied “${c.title}”. Press ${PASTE} in Canva, PowerPoint, Slides, Keynote or Word to paste it.`);
  }catch(e){toast('The clipboard is blocked here ('+((e&&e.message)||e)+'). Use Download instead.')}
}
async function xDownload(c){
  try{const r=await xRenderCached(c);afterSave(await saveBlob(r.file,r.name),`Saved ${r.name}. In Canva: Uploads › Upload files; in PowerPoint or Keynote: Insert › Picture.`);xCollect(c)}
  catch(e){toast('Could not save it ('+((e&&e.message)||e)+')')}
}
function xCollect(c){ /* keeps what you took, so the Take it tab can save it all at once */
  const P=cur();
  if(c.kind==='backdrop'){mutate(()=>{P.bg={kind:c.spec.kind,colors:[...c.spec.colors],name:c.spec.name}});return}
  if(P.elements.some(e=>e.origin==='added'&&e.label===c.title&&JSON.stringify(e.data.spec||e.data.colors)===JSON.stringify(c.spec.colors||c.spec)))return;
  let ne=null;try{ne=cardToElem(c)}catch(e){}if(!ne)return;
  mutate(()=>{const sp=freeSpot(ne.w,ne.h);P.elements.push({id:uid(),type:ne.type,x:sp.x,y:sp.y,w:ne.w,h:ne.h,r:0,locked:false,origin:'added',data:ne.data,tags:c.tags||[],label:c.title})});
}
function startReplace(c){addCard(c)} /* nothing to replace in someone else's document: Replace copies too */

/* cards: Copy and Download instead of Add and Replace; previews can be dragged out */
{const _ch=cardHTML;window.cardHTML=function(c){
  let h=_ch(c);
  h=h.replace(/<button class="add" data-act="add">[^<]*<\/button>/,`<button class="add" data-act="add" title="Copy it, then paste it into your design (${PASTE})">Copy</button><button class="sm" data-xact="dl" title="Save it as a file">Download</button>`);
  h=h.replace(/<button class="sm" data-act="replace"[^>]*>[^<]*<\/button>/,'');
  if(c.kind==='palette')h=h.replace('<div class="cbtns">','<div class="cbtns"><button class="sm" data-xact="hex" title="Copy the colour codes as text">Copy codes</button>');
  return h.replace(/<div class="prev/,'<div draggable="true" title="Drag me into your design, or press Copy" class="prev');
}}
{const _sh=suggestHTML;window.suggestHTML=function(kind){return _sh(kind).replace(/Nothing is placed on your board until you press <b>Add<\/b>\./,'Nothing goes into your design until you <b>Copy</b> or <b>Download</b> it.')}}
document.addEventListener('click',e=>{
  const b=e.target.closest&&e.target.closest('[data-xact]');if(!b)return;
  const card=b.closest('.card'),c=card&&findCard(card.dataset.kind,card.dataset.cid),a=b.dataset.xact;
  if(a==='dl'&&c)xDownload(c);
  if(a==='hex'&&c)copyText(c.spec.colors.map(x=>x.toUpperCase()).join(', ')).then(()=>toast('Colour codes copied'),err=>toast(err.message));
  if(a==='clear'){mutate(()=>{cur().elements=cur().elements.filter(x=>x.origin!=='added');cur().bg=null});renderTab(true);toast('List cleared. Nothing in your designs was touched.')}
});
/* drag a preview out of the panel: the picture is drawn while the pointer is on the card, so the drag can carry it */
document.addEventListener('pointerover',e=>{const card=e.target.closest&&e.target.closest('#tabBody .card');if(!card)return;const c=findCard(card.dataset.kind,card.dataset.cid);if(c)xRenderCached(c)});
document.addEventListener('dragstart',e=>{
  const prev=e.target.closest&&e.target.closest('#tabBody .card .prev');if(!prev)return;
  const card=prev.closest('.card'),c=findCard(card.dataset.kind,card.dataset.cid),src=(c&&XT.ready.get(c.cid))||((prev.querySelector('img')||{}).src)||'';
  if(!src)return;
  const nm=slug((c&&c.title)||'muse')+'.png';
  try{e.dataTransfer.setData('DownloadURL','image/png:'+nm+':'+src);e.dataTransfer.setData('text/uri-list',src);e.dataTransfer.setData('text/html',`<img src="${src}" alt="${esc((c&&c.title)||'')}">`);e.dataTransfer.effectAllowed='copy'}catch(err){}
});

/* ---------- "Take it": everything you copied, saved in one go ---------- */
function exportHTML(){
  const P=cur(),g=aseGroups(),list=P.elements.filter(e=>e.origin==='added');
  const nBoard=P.elements.filter(e=>e.type==='palette').length,nImg=P.elements.filter(e=>e.origin==='original'&&e.analysis).length,nSug=((sugg[P.id]||{}).palette||[]).length;
  const ck=(k,l)=>`<label class="toggle"><input type="checkbox" id="exp-${k}" data-exp="${k}" ${exp[k]?'checked':''}> ${l}</label>`;
  exp.scope='added';
  return`<h3>Take it</h3><p class="sub">Muse keeps everything you copied or downloaded here, so you can save it all at once, for any app.</p>
  <h4>What you took (${list.length})</h4>
  ${list.length?`<ul class="exlist">${list.map(e=>`<li>${esc(e.label||e.type)}</li>`).join('')}</ul>`:'<div class="sub" style="margin:4px 0 8px">Nothing yet. Press Copy or Download on a suggestion.</div>'}
  <div class="row"><button class="mini-btn pri" data-act="exp-zip" ${list.length?'':'disabled'}>Download them all (.zip)</button><button class="mini-btn" data-xact="clear" ${list.length||P.bg?'':'disabled'}>Clear the list</button></div>
  <h4>Colours</h4>
  ${ck('board',`Palettes you took (${nBoard})`)}${ck('images',`Colours in your pictures (${nImg})`)}${ck('suggested',`Suggested palettes (${nSug})`)}
  <div style="margin-top:6px">${g.map(x=>`<div class="egrp"><div class="ename">${esc(x.name)}</div><div class="strip sm">${x.colors.map(c=>`<i style="background:${c}" title="${c.toUpperCase()}"></i>`).join('')}</div></div>`).join('')||'<div class="sub">Tick a source above to include colours.</div>'}</div>
  <div class="row"><button class="mini-btn pri" data-act="exp-copy" ${g.length?'':'disabled'}>Copy hex codes</button><button class="mini-btn" data-act="exp-ase" ${g.length?'':'disabled'}>Download swatches (.ase)</button></div>
  <p class="sub">Hex codes paste into Canva's colour picker, PowerPoint's More Colours, Keynote and Figma. The .ase file loads into Adobe apps (InDesign, Illustrator, Photoshop, Express).</p>
  <h4>Putting things into your design</h4>
  <div class="note xhow"><b>Canva</b>: press Copy, click your design, ${PASTE}. Or Download, then Uploads › Upload files.<br>
  <b>PowerPoint, Keynote, Word</b>: Copy, then ${PASTE} on the slide or page (or Insert › Picture with a downloaded file).<br>
  <b>Google Slides</b>: Copy, then ${PASTE}.<br><b>Figma, Miro, Adobe Express</b>: Copy, then ${PASTE}, or drag a preview from this panel onto the page.<br>
  Muse cannot move or change anything inside those apps; you stay in charge of what goes where.</div>
  <p class="sub">Muse for Chrome and Edge · build ${esc(XT.build)}</p>`;
}
function readmeText(parts){
  const P=cur(),steps=[];
  if(parts.ase)steps.push('Swatches (swatches.ase)\n   For Adobe apps: in the Swatches panel menu choose Load Swatches... For Canva, PowerPoint, Keynote or\n   Google Slides use the hex codes (Muse > Take it > Copy hex codes).');
  if(parts.elements)steps.push('Pictures (elements folder)\n   Canva: Uploads > Upload files. PowerPoint, Keynote, Word: Insert > Picture (or drag the files in).\n   Google Slides: Insert > Image > Upload. PNG files keep their see-through backgrounds.');
  if(parts.refs)steps.push('Credits (references.txt)\n   The references for the pictures, in the style you chose in the References tab.');
  return`Muse - ${P.name}\nSaved ${new Date().toISOString().slice(0,10)}\n\nUSING THESE FILES\n\n${steps.map((t,i)=>`${i+1}. ${t}`).join('\n\n')}\n\nYour own pictures are never included; they stay in your own files.\n`;
}

/* ---------- start ---------- */
(async function xBoot(){
  HOSTS.web.ext='Works beside Canva, PowerPoint, Slides, Figma…';
  const li=TABS.findIndex(t=>t.id==='layouts');if(li>=0)TABS.splice(li,1);   /* Muse cannot rearrange a Canva or PowerPoint page */
  const et=TABS.find(t=>t.id==='export');if(et){et.l='Take it';et.g='↧'}
  xMountRefs();
  const stored=await xLoad();
  S=stored||xFresh();S.host='web';S.panel=true;if(!S.projects.some(p=>p.id===S.cur))S.cur=S.projects[0].id;
  for(const[,n]of nodes)n.remove();nodes.clear();bgSig='';sel=new Set();sugg={};Object.keys(hist).forEach(k=>delete hist[k]);
  renderAll();refreshAll();xRenderRefs();
  if(!stored)save();
  xTitleFromTab();
  if(window.chrome&&chrome.tabs&&chrome.tabs.onActivated)try{chrome.tabs.onActivated.addListener(()=>setTimeout(xTitleFromTab,300))}catch(e){}
  window.__ext={XT,xLoad,xReadPage,xRender,xCollect,xDownload,xTitleFromTab,ready:true};
})();
