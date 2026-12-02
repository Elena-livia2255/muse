/* Runs inside test/index.html (the real panel against the stand-in InDesign). Load and run it with:
   (async()=>{const t=await (await fetch('/test/flow_test.js')).text();return await eval(t)})()
   Add ?win=1 to the page address to run the same checks with Windows-style paths.
   Returns {pass:[...], fail:[...]} */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const ids=PHOTOS.pictures.map(p=>p.id),G=it=>{const g=it.geometricBounds;return{x:+g[1].toFixed(2),y:+g[0].toFixed(2),w:+(g[3]-g[1]).toFixed(2),h:+(g[2]-g[0]).toFixed(2)}};
  const hit=(a,b)=>a.x<b.x+b.w-.5&&b.x<a.x+a.w-.5&&a.y<b.y+b.h-.5&&b.y<a.y+a.h-.5;
  await sleep(2200);
  MOCK.reset();MOCK.scaleMode='content';
  /* a board like a real moodboard */
  const sizes=[[60,150,240,180],[330,60,150,200],[300,300,120,160],[520,70,200,150],[60,360,100,140],[480,260,160,110],[200,380,90,90],[620,230,90,120],[560,420,60,60]];
  const imgs=sizes.map((s,i)=>MOCK.addImage(ids[i%ids.length],[s[1],s[0],s[1]+s[3],s[0]+s[2]]));
  const title=MOCK.addText([40,60,70,320],'2000s MENS FASHION'),para=MOCK.addText([450,430,560,780],'I wanted to explore menswear fashion. Sports jerseys, baggy jeans, oversized T-shirts and bold trainers were everywhere, and basketball too.');
  const rule=MOCK.addLine([30,36,34,560]),swatch=MOCK.addShape([515,40,540,110]),locked=MOCK.addImage(ids[10],[320,40,380,100],{locked:true}),dot=MOCK.addImage(ids[11],[500,300,510,310]),parked=MOCK.addImage(ids[12],[100,900,200,1000]);
  MOCK.addText([100,300,130,330],'   ');   /* an empty-looking text frame must not block anything */
  await plPull(true);await sleep(400);
  let sc=layoutScope();
  ok(cur().elements.length===12,'mirror holds 12 pictures ('+cur().elements.length+')');
  ok(sc.movable.length===9,'9 movable ('+sc.movable.length+')');
  ok(PL.others.length===4,'4 things to go around: title, paragraph, rule, swatch ('+PL.others.length+')');
  ok(PL.texts.length===2,'page text read ('+PL.texts.length+')');
  ok(PL.area&&PL.area.x===36&&PL.area.w===770,'margins used as the working area');
  const fixedItems=[title,para,rule,swatch,locked,dot,parked],before=new Map([...imgs,...fixedItems].map(it=>[it.id,G(it)])),ppi0=new Map(imgs.map(it=>[it.id,it.allGraphics[0].effectivePpi[0]]));
  for(const k of ['grid','mosaic','hero','masonry','collage','airy']){
    const b0=new Map(imgs.map(it=>[it.id,G(it)])),r=await plArrange(k,7,{},'test '+k),d=r&&r.data,probs=[];
    if(!d||d.refused)probs.push('refused');
    imgs.forEach(it=>{const a=b0.get(it.id),b=G(it);if(Math.abs(b.w/b.h-a.w/a.h)>.004)probs.push('aspect');
      const ppi=it.allGraphics[0].effectivePpi[0];if(Math.abs(ppi*(b.w/before.get(it.id).w)-ppi0.get(it.id))/ppi0.get(it.id)>.02)probs.push('picture not scaled with frame')});
    fixedItems.forEach(it=>{const a=before.get(it.id),b=G(it);if(Math.abs(a.x-b.x)>.01||Math.abs(a.y-b.y)>.01||Math.abs(a.w-b.w)>.01)probs.push('fixed item moved')});
    const placed=imgs.filter(it=>it!==dot).map(G),obst=[title,para,rule,swatch,locked,dot].map(G);
    placed.forEach((p,i)=>{obst.forEach(o=>{if(hit(p,o))probs.push('hits an obstacle')});if(p.x<35.5||p.y<35.5||p.x+p.w>806.5||p.y+p.h>559.5)probs.push('outside the margins');
      if(k!=='collage'&&k!=='hero')placed.forEach((q,m)=>{if(m>i&&hit(p,q))probs.push('overlap')})});
    ok(!probs.length&&d.scaled===9,k+' layout: aspect kept, pictures scaled with frames, fixed things stayed, nothing overlaps'+(probs.length?' PROBLEMS '+[...new Set(probs)].join(', '):''));
  }
  /* an InDesign that scales the frame but not the picture: refuse, change nothing */
  MOCK.scaleMode='frameOnly';const snapAll=()=>JSON.stringify(MOCK.items().map(it=>[it.id,G(it)])),s0=snapAll();
  let r=await plArrange('mosaic',3,{},'frameOnly test');
  ok(r&&r.data&&r.data.refused&&snapAll()===s0,'frame-only scaling is refused and nothing changes');
  MOCK.scaleMode='content';
  /* one picture that will not scale: only moved */
  const odd=imgs[2];odd._noScale=true;const w0=G(odd).w;r=await plArrange('mosaic',4,{},'noScale test');
  ok(r.data.notScaled.length===1&&Math.abs(G(odd).w-w0)<.01,'a picture that will not scale is only moved ('+r.data.notScaled.length+' reported)');odd._noScale=false;
  /* selection scope */
  MOCK.select(imgs.slice(0,3));await plPull(true);await sleep(200);sc=layoutScope();
  const others0=imgs.slice(3).map(it=>JSON.stringify(G(it))),sel0=imgs.slice(0,3).map(it=>JSON.stringify(G(it)));
  await plArrange('grid',5,{},'scope test');
  ok(sc.movable.length===3&&imgs.slice(0,3).some((it,i)=>JSON.stringify(G(it))!==sel0[i])&&imgs.slice(3).every((it,i)=>JSON.stringify(G(it))===others0[i]),'with 3 selected, only those 3 move');
  MOCK.select([]);await plPull(true);
  /* preview, another direction, cancel */
  /* compared picture by picture: the stacking order changes with a collage, and the mirror lists pictures back to front */
  const start=snapAll(),Wm=()=>JSON.stringify(layoutScope().movable.map(m=>[m.id,+m.w.toFixed(2)]).sort((a,b)=>a[0]<b[0]?-1:1)),w00=Wm();
  await previewLayout('mosaic');await sleep(200);const afterA=snapAll();await previewLayout('hero');await sleep(200);
  ok(afterA!==start&&Wm()===w00,'each direction starts from the sizes before the preview');
  await cancelPreview();await sleep(200);
  const diff=JSON.parse(snapAll()).reduce((m,[id,g],i)=>{const o=JSON.parse(start)[i][1];return Math.max(m,Math.abs(g.x-o.x),Math.abs(g.y-o.y),Math.abs(g.w-o.w),Math.abs(g.h-o.h))},0);
  ok(diff<.05,'Cancel puts everything back ('+diff.toFixed(3)+' pt)');
  /* a board like the user's: photos, cut-outs (PNG with transparency), a caption beside a photo, a colour block behind a photo, a title, a locked picture */
  MOCK.reset();MOCK.scaleMode='content';MOCK.alpha={'star.png':true,'shoes.png':true,'key.png':true};
  const ph=[[60,140,230,170],[300,70,150,200],[310,300,120,150],[520,70,200,150],[470,260,170,120]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'photo'+i+'.jpg'}));
  const cuts=[[200,380,70,70,'star.png'],[540,420,90,60,'shoes.png'],[620,230,40,90,'key.png']].map((s,i)=>MOCK.addImage(ids[5+i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:s[4]}));
  const cap=MOCK.addText([ph[2].geometricBounds[2]+4,ph[2].geometricBounds[1],ph[2].geometricBounds[2]+44,ph[2].geometricBounds[1]+110],'Rust dyed fabric resembles the deterioration of old childhood memories');
  const gb2=ph[4].geometricBounds,block=MOCK.addShape([gb2[0]-10,gb2[1]-14,gb2[2]+8,gb2[3]+6],{fill:'Paper'});   // a mount sitting behind a photo, slightly bigger and offset
  const heading=MOCK.addText([40,60,70,320],'Faces slowly disappear'),lockedPic=MOCK.addImage(ids[9],[320,40,380,100],{locked:true,fileName:'locked.jpg'});
  block.itemLayer=layers0();function layers0(){return MOCK.doc.layers[0]}
  await plPull(true);await plFillRefs();await sleep(400);
  let sc2=layoutScope();
  ok(sc2.movable.length===8,'8 pictures can move (5 photos, 3 cut-outs): '+sc2.movable.length);
  ok(sc2.movable.filter(e=>e.cutout).length===3,'the three PNGs with transparency are recognised as cut-outs');
  ok(sc2.units.get(cur().elements.find(e=>e.docId===ph[2].id).id).texts.length===1&&sc2.units.get(cur().elements.find(e=>e.docId===ph[2].id).id).rigid,'the caption beside a photo travels with it (that unit keeps its size)');
  ok(sc2.units.get(cur().elements.find(e=>e.docId===ph[4].id).id).shapes.length===1,'the colour block behind a photo travels with it');
  const rel=(a,b)=>{const A=G(a),B=G(b);return{dx:+(B.x-A.x).toFixed(2),dy:+(B.y-A.y).toFixed(2),rw:+(B.w/A.w).toFixed(3),rh:+(B.h/A.h).toFixed(3)}};
  const relCap0=rel(ph[2],cap),relBlock0=rel(ph[4],block),fixed2=[heading,lockedPic].map(it=>JSON.stringify(G(it)));
  PL.tilt=true;const order0=MOCK.items().map(it=>it.id).join();
  let r2=await plArrange('collage',11,{},'collage test');
  ok(r2&&r2.data&&!r2.data.refused&&r2.data.moved>=10,'collage moved the pictures, the caption and the block ('+(r2&&r2.data&&r2.data.moved)+')');
  const relCap1=rel(ph[2],cap),relBlock1=rel(ph[4],block);
  ok(JSON.stringify(relCap1)===JSON.stringify(relCap0),'the caption kept its place beside its photo ('+JSON.stringify(relCap1)+')');
  ok(Math.abs(relBlock1.rw-relBlock0.rw)<.01&&Math.abs(relBlock1.rh-relBlock0.rh)<.01,'the colour block scaled with its photo and stayed behind it');
  ok(fixed2.every((j,i)=>j===JSON.stringify(G([heading,lockedPic][i]))),'the heading and the locked picture did not move');
  const orderNow=MOCK.items().map(it=>it.id),pos=it=>orderNow.indexOf(it.id);
  ok(cuts.every(c=>ph.every(p=>pos(c)>pos(p))),'cut-outs are in front of the photos');
  ok(pos(block)<pos(ph[4]),'the colour block is behind its photo, the caption in front of everything in its unit: '+(pos(cap)>pos(ph[2])));
  ok(ph.every(p=>Math.abs(p.rotationAngle||0)<.01)&&cuts.some(c=>Math.abs(c.rotationAngle||0)>.3&&Math.abs(c.rotationAngle||0)<=7.01),'only cut-outs tilt, a little ('+cuts.map(c=>(c.rotationAngle||0).toFixed(1)).join(', ')+')');
  const placedBoxes=[...ph,...cuts].map(G),obstacles2=[heading,lockedPic].map(G);
  ok(placedBoxes.every(b=>obstacles2.every(o=>!hit(b,o))),'nothing lands on the heading or the locked picture');
  await sleep(300);
  PL.tilt=false;await plPull(true);const t0=cuts.map(c=>c.rotationAngle||0);
  await plArrange('collage',12,{},'collage no tilt');
  ok(cuts.every(c=>Math.abs((c.rotationAngle||0)-0)<.01||Math.abs((c.rotationAngle||0)-(t0[cuts.indexOf(c)]))<.01),'with tilt switched off nothing new is rotated');
  PL.tilt=true;
  /* a preview and Cancel put position, size, tilt and stacking back */
  MOCK.reset();MOCK.alpha={'star.png':true};
  const q=[[60,140,230,170],[300,70,150,200],[310,300,120,150]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'p'+i+'.jpg'})),qs=MOCK.addImage(ids[4],[420,380,490,450],{fileName:'star.png'});
  await plPull(true);await plFillRefs();await sleep(300);
  const snapQ=()=>JSON.stringify([...q,qs].map(it=>[G(it),it.rotationAngle||0])),ordQ=()=>MOCK.items().map(it=>it.id).join(),s00=snapQ(),o00=ordQ();
  await previewLayout('collage');await sleep(300);
  ok(snapQ()!==s00,'the preview changed the page');
  await cancelPreview();await sleep(300);
  ok(JSON.parse(snapQ()).every((v,i)=>Math.abs(v[0].x-JSON.parse(s00)[i][0].x)<.05&&Math.abs(v[0].w-JSON.parse(s00)[i][0].w)<.05&&Math.abs(v[1]-JSON.parse(s00)[i][1])<.05),'Cancel restored positions, sizes and tilt');
  ok(ordQ()===o00,'Cancel restored the stacking order');
  /* an update while InDesign is open leaves the old host script in memory: the panel loads the new one */
  (0,eval)("Muse.version='0.1.0'");
  ok(await Host.load(PL.hostVersion)&&(0,eval)('Muse.version')===PL.hostVersion,'an older InDesign script left over from before an update is replaced ('+PL.hostVersion+')');
  /* references: you fill in each image's details in the format shown; Muse writes the references and keeps the list A-Z */
  MOCK.reset();
  MOCK.whereFrom={'detroit-pistons-logo.png':['https://i.pinimg.com/originals/ab/cd/ef.jpg','https://www.pinterest.com/pin/123456789/']};
  const ra=MOCK.addImage(ids[0],[60,60,200,160],{fileName:'detroit-pistons-logo.png'}),rb=MOCK.addImage(ids[1],[220,60,360,160],{fileName:'46 logo.png'}),
    rc=MOCK.addImage(ids[2],[380,60,520,160],{fileName:'IMG_2231.jpg'}),rd=MOCK.addImage(ids[3],[540,60,680,160],{fileName:'images (3).jpeg'});
  await plPull(true);await sleep(300);await plFillRefs();tab='refs';renderTab();
  const E=it=>cur().elements.find(e=>e.docId===it.id);
  ok(refItems().length===4&&allRefsHTML('harvard').length===0,'every image is listed to fill in, and nothing is guessed: the reference list starts empty');
  ok(document.querySelectorAll('#tabBody .refrow .rs.todo').length===4&&/Format:/.test($('#tabBody').innerHTML),'each image shows the format and the boxes to fill in');
  const fill=(it,o)=>{const el=E(it),src=ensureSource(el);Object.assign(src,o);save()};
  fill(rc,{platform:'website',creator:'Vogue',year:'2021',title:'Street style at Paris Fashion Week',site:'Vogue Online',url:'https://www.vogue.com/street-style',accessed:'2026-11-03'});
  fill(rb,{platform:'website',creator:'NBA',title:'46 logo',url:'https://www.nba.com/news/story',accessed:'2026-11-03'});
  renderTab(true);await sleep(100);
  let L=allRefsHTML('harvard').map(refPlain);
  ok(L.length===2&&L[0].startsWith('NBA (n.d.) 46 logo [Online image]. Available at: https://www.nba.com/news/story (Accessed: 3 November 2026).')&&L[1].startsWith('Vogue (2021) Street style at Paris Fashion Week [Online image]. Vogue Online. Available at: https://www.vogue.com/street-style (Accessed: 3 November 2026).'),'filled-in images appear as Harvard references, in alphabetical order: '+L.join(' / '));
  const fb=document.querySelector(`[data-reffile="${E(ra).id}"]`);
  ok(!!fb,'for a downloaded file, Muse offers the web address macOS saved with it (one click, not filled in by itself)');
  if(fb){fb.click();await sleep(100)}
  ok(ensureSource(E(ra)).url==='https://www.pinterest.com/pin/123456789/'&&ensureSource(E(ra)).platform==='pinterest','that click puts in the pin link and switches the format to Pinterest');
  const tb=document.querySelector(`[data-reftoday="${E(ra).id}"]`);if(tb){tb.click();await sleep(80)}
  ok(!!ensureSource(E(ra)).accessed,'"today" fills in the date accessed');
  fill(ra,{publisher:'courtsidestyle',title:'Detroit Pistons logo'});renderTab(true);
  L=allRefsHTML('harvard').map(refPlain);
  ok(L.length===3&&L[0].startsWith('courtsidestyle (n.d.) Detroit Pistons logo [Pinterest].')&&refKey(L[0])<refKey(L[1]),'a third reference sorts into its place: '+L.map(t=>t.slice(0,24)).join(' / '));
  ok(refMissing(ensureSource(E(rd))).length>0&&!allRefsHTML('harvard').some(t=>/images \(3\)/i.test(refPlain(t))),'an image still missing details stays out of the list until it is filled in');
  /* a reference can be taken out of the list (the image stays) and put back */
  renderTab(true);const x=document.querySelector(`#refAll [data-refout="${E(rb).id}"]`);if(x){x.click();await sleep(100)}
  ok(!!x&&allRefsHTML('harvard').length===2&&!allRefsHTML('harvard').some(t=>/NBA/.test(refPlain(t)))&&MOCK.items().includes(rb),'✕ takes a reference out of the list; the image stays on the page');
  await sleep(900);ok(/"refOut":\["d/.test(MOCK.doc._l.museDoc||''),'that choice is saved in the document');
  const back=document.querySelector('#refAll [data-refback]');if(back){back.click();await sleep(100)}
  ok(!!back&&allRefsHTML('harvard').length===3,'"put it back" restores it');
  const blob=refDocx(allRefsHTML('harvard'),'Reference list'),buf=new Uint8Array(await blob.arrayBuffer()),txt=new TextDecoder().decode(buf);
  ok(buf[0]===0x50&&buf[1]===0x4b&&/word\/document\.xml/.test(txt)&&/<w:i\/>/.test(txt)&&/Reference list/.test(txt)&&txt.indexOf('courtsidestyle')<txt.indexOf('NBA')&&txt.indexOf('NBA')<txt.indexOf('Vogue'),'Download Word makes a .docx with the list A-Z and titles in italics');
  await sleep(1100);
  ok(/vogue\.com/.test(rc._l.museSrc||'')&&!rd._l.museSrc,'what you typed is saved with the frame; an image you did not touch gets nothing written to it');
  await plInsertCredits();await sleep(300);
  const credit=MOCK.items().find(it=>it.contents&&/^References/.test(it.contents));
  ok(!!credit&&credit.contents.split('\r').length===4,'Insert references puts the three finished references in a text frame ('+(credit?credit.contents.split('\r').length-1:0)+' lines)');
  return{pass,fail,notes:(window.MUSE_LOG||[]).filter(x=>!/Panel engine/.test(x)).slice(-3),win:MOCK.WIN};
})()
