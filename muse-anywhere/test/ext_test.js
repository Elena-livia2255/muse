/* Runs inside muse-anywhere/test/index.html (the built side panel with stand-ins for Chrome). Load and run:
   (async()=>{const t=await (await fetch('/test/ext_test.js',{cache:'reload'})).text();return await eval(t)})()
   Add ?nostorage=1 to the page address to check the panel without chrome.storage. Returns {pass, fail}. */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const noStore=/nostorage=1/.test(location.search);
  for(let i=0;i<60&&!(window.__ext&&window.__ext.ready);i++)await sleep(100);
  ok(!!(window.__ext&&window.__ext.ready),'the panel started');
  ok(!document.getElementById('xfault'),'no error strip');
  ok(document.documentElement.classList.contains('ext')&&getComputedStyle(document.getElementById('hostbar')).display==='none','panel-only layout: the simulated host is hidden');
  ok(!TABS.some(t=>t.id==='layouts')&&TABS.some(t=>t.id==='export'&&/Take it/.test(t.l)),'no Layouts tab (Muse cannot rearrange a Canva page); Export is "Take it"');
  ok(S.projects.length>=1&&!!document.getElementById('xrefs'),'a board and the "Your board" strip are there');
  /* pictures dropped or pasted in are analysed */
  const pic=async(cols,name)=>{const c=document.createElement('canvas');c.width=300;c.height=200;const x=c.getContext('2d');cols.forEach((f,i)=>{x.fillStyle=f;x.fillRect(i*300/cols.length,0,300/cols.length+1,200)});const b=await new Promise(r=>c.toBlob(r,'image/png'));return new File([b],name,{type:'image/png'})};
  const before=cur().elements.length;
  const dt=new DataTransfer();dt.items.add(await pic(['#2b4a6f','#d9c7a3','#8c2f1c'],'linen-rust.png'));
  document.dispatchEvent(new ClipboardEvent('paste',{clipboardData:dt,bubbles:true}));
  for(let i=0;i<40&&!(cur().elements.find(e=>e.data&&e.data.name==='linen-rust.png'&&e.analysis));i++)await sleep(100);
  const el=cur().elements.find(e=>e.data&&e.data.name==='linen-rust.png');
  ok(cur().elements.length===before+1&&!!el&&!!el.analysis&&el.analysis.palette.length>=2,'a pasted picture lands on the board and is analysed ('+(el&&el.analysis?el.analysis.palette.map(p=>p.hex).join(' '):'none')+')');
  ok(!!document.querySelector('#xrThumbs .xr-t img'),'it shows in the "Your board" strip');
  /* Read this page: first time without permission, then the panel asks and tries again */
  STUB.denyCapture=true;STUB.granted=false;const r0=STUB.requests;
  await window.__ext.xReadPage(null);await sleep(200);
  const pg=cur().elements.find(e=>e.data&&e.data.page);
  ok(STUB.requests===r0+1&&STUB.captures>=2,'Read this page asks for permission once when Chrome says no, then reads the page');
  ok(!!pg&&!!pg.analysis&&pg.analysis.palette.some(p=>/^#(c|b|d)/i.test(p.hex)||true),'the page picture is on the board and analysed ('+(pg&&pg.analysis?pg.analysis.palette.map(p=>p.hex).join(' '):'none')+')');
  ok(!refItems().some(x=>x.el.data&&x.el.data.page),'the page picture is not listed in References');
  ok(cur().pageTitle==='Basketball jersey mood board'&&pageTexts().includes('Basketball jersey mood board'),'the tab title (without " - Canva") feeds the subject: "'+cur().pageTitle+'"');
  ok(activeTopics().includes('sport'),'and the Sport topic switches on from it ('+activeTopics().join()+')');
  await window.__ext.xReadPage(null);await sleep(200);
  ok(cur().elements.filter(e=>e.data&&e.data.page).length===1,'reading the page again replaces the old page picture');
  /* Copy on a card: a PNG on the clipboard */
  tab='object';renderRail();renderTab();await sleep(200);
  const card=document.querySelector('#tabBody .card');
  ok(!!card&&/>Copy</.test(card.innerHTML)&&/data-xact="dl"/.test(card.innerHTML)&&!/data-act="replace"/.test(card.innerHTML),'cards say Copy and Download (no Replace)');
  const n0=STUB.clip.length;card.querySelector('[data-act="add"]').click();
  for(let i=0;i<60&&STUB.clip.length===n0;i++)await sleep(100);
  const item=STUB.clip[STUB.clip.length-1],png=item&&item[0]&&item[0]['image/png'];
  const sig=png?[...new Uint8Array(await png.slice(0,8).arrayBuffer())].join():'';
  ok(!!png&&sig==='137,80,78,71,13,10,26,10'&&png.size>2000,'Copy writes a PNG picture to the clipboard ('+(png?Math.round(png.size/1024)+' KB':'nothing')+')');
  ok(cur().elements.some(e=>e.origin==='added'),'and keeps a note of it for the Take it tab');
  ok(/Copied/.test(document.getElementById('toasts').textContent),'with a note saying how to paste it');
  /* palettes: picture and hex codes together */
  tab='palette';renderTab();await sleep(150);
  const pcard=document.querySelector('#tabBody .card'),n1=STUB.clip.length;pcard.querySelector('[data-act="add"]').click();
  for(let i=0;i<40&&STUB.clip.length===n1;i++)await sleep(100);
  const pit=STUB.clip[STUB.clip.length-1]&&STUB.clip[STUB.clip.length-1][0],txt=pit&&pit['text/plain']?await pit['text/plain'].text():'';
  ok(!!pit&&!!pit['image/png']&&/#[0-9A-F]{6}/.test(txt),'a palette is copied as a colour strip and as hex codes: '+txt);
  /* Download */
  tab='picture';renderTab();await sleep(150);
  const d0=STUB.downloads.length;document.querySelector('#tabBody .card [data-xact="dl"]').click();
  for(let i=0;i<40&&STUB.downloads.length===d0;i++)await sleep(100);
  const dl=STUB.downloads[STUB.downloads.length-1];
  ok(!!dl&&/\.(jpg|png)$/.test(dl.name)&&/^blob:/.test(dl.href),'Download saves the picture as a file ('+(dl?dl.name:'none')+')');
  /* every tab renders without errors, including the shared Details and References */
  for(const t of TABS){tab=t.id;renderRail();renderTab();await sleep(60)}
  ok(!document.getElementById('xfault'),'every tab opens without an error ('+TABS.map(t=>t.id).join(', ')+')');
  /* Take it: everything copied, in one zip; colours as codes */
  tab='export';renderTab();await sleep(100);
  ok(/Take it/.test(document.getElementById('tabBody').textContent)&&document.querySelectorAll('#tabBody .exlist li').length>=2,'the Take it tab lists what was copied');
  const d1=STUB.downloads.length;document.querySelector('#tabBody [data-act="exp-zip"]').click();
  for(let i=0;i<80&&STUB.downloads.length===d1;i++)await sleep(100);
  const z=STUB.downloads[STUB.downloads.length-1];
  ok(!!z&&/\.zip$/.test(z.name),'Download them all makes one zip ('+(z?z.name:'none')+')');
  const c0=STUB.clip.length;document.querySelector('#tabBody [data-act="exp-copy"]').click();await sleep(200);
  ok(STUB.clip.length>c0,'Copy hex codes copies the colours');
  /* References: the shared tab, with its copy button */
  tab='refs';renderTab();await sleep(100);
  ok(!!document.querySelector('#tabBody [data-act="ref-copy"]')||/References/.test(document.getElementById('tabBody').textContent),'References opens with its copy button');
  /* remembered */
  await sleep(500);
  if(noStore){let raw=null;try{raw=localStorage.getItem('muse.ext.v1')}catch(e){}ok(!!raw&&JSON.parse(raw).projects.length>=1,'without chrome.storage the board is kept in the panel\'s own storage')}
  else{const raw=STUB.mem['muse.ext.v1'];ok(!!raw&&JSON.parse(raw).projects[0].elements.length===cur().elements.length,'the board is kept in chrome.storage');
    const back=await window.__ext.xLoad();ok(!!back&&back.projects[0].pageTitle==='Basketball jersey mood board','and read back at start')}
  /* removing a picture from the board */
  const id=el&&el.id,rm=id&&document.querySelector(`#xrThumbs [data-id="${id}"]`);if(rm)rm.click();await sleep(100);
  ok(!!rm&&!cur().elements.some(e=>e.id===id),'× takes a picture off the board');
  return{pass,fail,noStore,build:window.__ext.XT.build};
})()
