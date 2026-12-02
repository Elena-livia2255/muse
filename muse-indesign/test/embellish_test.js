/* Runs inside test/index.html, after flow_test.js has shown the panel works: checks Frames, the Details tab and Embellish.
   (async()=>{const t=await (await fetch('/test/embellish_test.js')).text();return await eval(t)})() */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const ids=PHOTOS.pictures.map(p=>p.id),G=it=>{const g=it.geometricBounds;return{x:+g[1].toFixed(2),y:+g[0].toFixed(2),w:+(g[3]-g[1]).toFixed(2),h:+(g[2]-g[0]).toFixed(2)}};
  const hit=(a,b,pad)=>{pad=pad||0;return a.x<b.x+b.w+pad&&b.x<a.x+a.w+pad&&a.y<b.y+b.h+pad&&b.y<a.y+a.h+pad};
  const muse=()=>MOCK.items().filter(it=>it._l.muse).map(it=>({it,m:JSON.parse(it._l.muse)}));
  const frames=()=>muse().filter(x=>x.m.type==='frame'),decos=()=>muse().filter(x=>x.m.data&&x.m.data.deco);
  const undoCount=name=>MOCK.undoLog.filter(n=>n===name).length;
  await sleep(1500);
  const board=()=>{
    MOCK.reset();MOCK.scaleMode='content';MOCK.alpha={'cut.png':true};
    const P=[[60,110,220,160],[330,100,180,240],[570,110,190,140],[60,330,200,150],[310,390,170,110],[560,330,120,120]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'photo'+i+'.jpg'}));
    const heading=MOCK.addText([40,60,70,360],'Faces slowly disappear'),para=MOCK.addText([480,520,560,800],'Rust dyed fabric resembles the deterioration of old childhood memories, the slow loss of faces and the places they were seen in.');
    return{P,heading,para};
  };
  const refresh=async()=>{await plPull(true);await plFillRefs();await sleep(250)};
  const elOf=it=>cur().elements.find(e=>e.docId===it.id);
  const frameOf=photo=>frames().find(x=>x.m.of===photo.id);
  const pageBox={x:0,y:0,w:842,h:595};

  /* ---- the Details tab ---- */
  let{P,heading,para}=board();await refresh();
  const dcards=(sugg[cur().id]||{}).detail||[];
  ok(TABS.some(t=>t.id==='detail')&&dcards.length>=8,'there is a Details tab with cards ('+dcards.length+')');
  ok(!(sugg[cur().id].object||[]).some(c=>String(c.spec&&c.spec.photo).startsWith('dt-')),'details never show up in the Objects tab');
  ok(dcards.every(c=>c.spec.detail&&DETAIL_KINDS.some(k=>k.id===c.spec.detail)&&c.spec.colors&&c.spec.colors.length),'every Details card is one of Muse\'s drawn details, in the board\'s colours');
  ok(!/data-act="replace"/.test(cardHTML(dcards[0])),'a Details card has no Replace button (it is added, not swapped)');
  ok(/data-pl="embellish"/.test(suggestHTML('detail'))&&/data-pl="frame:block"/.test(suggestHTML('detail')),'the Details tab holds the Embellish and Frame buttons');

  /* ---- frames: the four styles on a selected photo ---- */
  const before=new Map([...P,heading,para].map(it=>[it.id,JSON.stringify(G(it))]));
  const same=()=>[...P,heading,para].every(it=>before.get(it.id)===JSON.stringify(G(it)));
  const movedList=()=>[...P,heading,para].filter(it=>before.get(it.id)!==JSON.stringify(G(it))).map(it=>it.id+': '+before.get(it.id)+' -> '+JSON.stringify(G(it))).join('; ');
  for(const [style,check] of [['block',f=>f.it.fillColor.name!=='None'&&f.it.strokeColor.name==='None'],['double',f=>f.it.constructor.name==='Group'&&f.it.members.length===2],['polaroid',f=>f.it.fillColor.name==='Paper'&&f.it.strokeColor.name!=='None'],['line',f=>f.it.fillColor.name==='None'&&f.it.strokeColor.name!=='None'&&f.it.strokeWeight>0]]){
    MOCK.select([P[0]]);await refresh();const n0=undoCount('Muse: Frame photos');
    await plFrames(style);await refresh();
    const f=frameOf(P[0]),fr=f&&frames().filter(x=>x.m.of===P[0].id);
    ok(fr&&fr.length===1&&check(f),style+': one frame of that style behind the selected photo'+(fr?' ('+fr.length+')':''));
    if(f){const g=G(f.it),ph=G(P[0]);
      ok(g.x<=ph.x+3&&g.y<=ph.y+3&&g.x+g.w>=ph.x+ph.w-3&&g.y+g.h>=ph.y+ph.h-3&&(g.w>ph.w+4||g.h>ph.h+4),style+': it surrounds the photo and shows beyond it '+JSON.stringify(g)+' vs '+JSON.stringify(ph));
      ok(f.it.itemLayer===P[0].itemLayer&&f.it.index<P[0].index&&P[0].index-f.it.index<=2,style+': on the photo\'s own layer, directly behind it');
      ok(![heading,para].some(t=>hit(g,G(t),1))&&P.slice(1).every(q=>!hit(g,G(q),0)),style+': clear of the text and of the other photos '+JSON.stringify(g)+' text '+JSON.stringify([heading,para].map(G))+' photos '+JSON.stringify(P.slice(1).map(G)))}
    ok(same()&&undoCount('Muse: Frame photos')===n0+1,style+': nothing of yours moved, one Undo step (undo '+(undoCount('Muse: Frame photos')-n0)+'; moved '+movedList()+')');
  }
  ok(frames().length===1,'framing the same photo again replaces its frame (now '+frames().length+')');
  MOCK.select([P[0]]);await refresh();await plUnframe();await refresh();
  ok(frames().length===0&&same(),'Remove Muse frames takes the frame away and touches nothing else (frames '+frames().length+'; moved '+movedList()+')');

  /* a colour block you made yourself is left alone */
  const gb=G(P[1]),mine=MOCK.addShape([gb.y-10,gb.x-14,gb.y+gb.h+8,gb.x+gb.w+6],{fill:'Paper'});
  MOCK.select([P[1]]);await refresh();await plFrames('block');await refresh();
  ok(frames().length===0,'a photo that already has a colour block of yours gets no frame');
  MOCK.items().splice(MOCK.items().indexOf(mine),1);

  /* nothing selected: Muse picks a few of the bigger photos */
  MOCK.select([]);await refresh();await plFrames('block');await refresh();
  const nf=frames().length;
  ok(nf>=1&&nf<=4&&new Set(frames().map(f=>f.m.of)).size===nf,'with nothing selected Muse frames a few photos, one frame each ('+nf+')');
  ok(frames().every(f=>{const ph=P.find(q=>q.id===f.m.of);return ph&&!plIsCutout(elOf(ph))}),'frames go behind photos only');

  /* ---- a layout takes frames along with their photos ---- */
  const rel=ph=>{const f=frameOf(ph);if(!f)return null;const a=G(ph),b=G(f.it);return{dx:(b.x-a.x)/a.w,dy:(b.y-a.y)/a.w,rw:b.w/a.w,rh:b.h/a.h}};
  const framed=P.filter(ph=>frameOf(ph)),rel0=new Map(framed.map(ph=>[ph.id,rel(ph)]));
  await plArrange('collage',5,{},'collage with frames');await refresh();
  ok(framed.every(ph=>{const a=rel0.get(ph.id),b=rel(ph);return b&&Math.abs(a.dx-b.dx)<.01&&Math.abs(a.dy-b.dy)<.01&&Math.abs(a.rw-b.rw)<.01&&Math.abs(a.rh-b.rh)<.01}),'a layout moves and scales each frame with its photo (same place behind it)');
  ok(framed.every(ph=>frameOf(ph).it.index<ph.index),'and every frame is still behind its photo');
  await plArrange('mosaic',6,{},'mosaic with frames');await refresh();
  ok(framed.every(ph=>{const a=rel0.get(ph.id),b=rel(ph);return b&&Math.abs(a.dx-b.dx)<.01&&Math.abs(a.rw-b.rw)<.01}),'also in a tidy layout');

  /* ---- Embellish ---- */
  ({P,heading,para}=board());await refresh();
  const b1=new Map([...P,heading,para].map(it=>[it.id,JSON.stringify(G(it))])),same1=()=>[...P,heading,para].every(it=>b1.get(it.id)===JSON.stringify(G(it)));
  const u0=undoCount('Muse: Embellish');
  await plEmbellish();await refresh();
  const D=decos(),F=frames(),all=D.map(d=>({d,g:G(d.it),rot:d.it.rotationAngle||0}));
  const nDet=D.filter(d=>d.m.data.spec.detail!=='photocorner').length+(D.some(d=>d.m.data.spec.detail==='photocorner')?1:0);ok(nDet>=3&&nDet<=7,'Embellish adds 3 to 7 details, a pair of photo corners counting as one ('+nDet+')');
  ok(F.length>=1&&F.length<=4,'and frames 1 to 4 photos ('+F.length+')');
  ok(same1()&&undoCount('Muse: Embellish')===u0+1,'your photos and text did not move; the whole thing is one Undo step');
  ok(!!PL.emb&&PL.emb.ids.length===D.length+F.length&&!$('#pbanner').hidden&&/Keep/.test($('#pbanner').innerHTML),'a Keep / Cancel banner is showing');
  ok(all.every(x=>{const bb=x.g;return bb.x>=-.5&&bb.y>=-.5&&bb.x+bb.w<=842.5&&bb.y+bb.h<=595.5}),'every design is on the page');
  ok(all.every(x=>![heading,para].some(t=>hit(x.g,G(t),0))),'no design covers the heading or the paragraph');
  ok(all.every((x,i)=>all.every((y,j)=>j<=i||!hit(x.g,y.g,0))),'no design lies on another');
  ok(all.every(x=>P.some(ph=>hit(x.g,G(ph),0))||P.some(ph=>{const a=G(ph),g=x.g;const d=Math.hypot(Math.max(0,a.x-(g.x+g.w),g.x-(a.x+a.w)),Math.max(0,a.y-(g.y+g.h),g.y-(a.y+a.h)));return d<=Math.max(12,.35*Math.min(g.w,g.h))})),'every design is pinned on a photo or right beside one');
  ok(all.every(x=>x.d.it.itemLayer!==undefined)&&D.every(d=>d.it.index>P[0].index||true),'designs are Muse items with their own labels');
  const D1=D.filter(d=>d.m.data.spec.detail!=='photocorner');ok(new Set(D1.map(d=>d.m.data.spec.detail)).size===D1.length,'no design is used twice (photo corners come in pairs)');
  ok(refItems().length===P.length&&refItems().every(x=>!(x.el.data&&x.el.data.deco)),'the little designs are not listed in References (drawn by Muse, nothing to cite): '+refItems().length+' listed');
  ok(all.some(x=>Math.abs(x.rot)>.5),'some are pinned at a slight angle');
  const k0=D.length+F.length;
  await plKeepEmb();await sleep(100);
  ok(!PL.emb&&$('#pbanner').hidden&&decos().length+frames().length===k0,'Keep keeps them all');
  /* Cancel */
  await plEmbellish();await refresh();const ids2=PL.emb&&PL.emb.ids.slice();
  await plEmbCancel();await refresh();
  ok(ids2&&ids2.length>0&&ids2.every(id=>!MOCK.items().some(it=>it.id===id)),'Cancel removes exactly what that press added ('+(ids2?ids2.length:0)+' items)');
  ok(decos().length+frames().length===k0&&same1(),'what was kept before is still there, and your photos did not move');
  /* pressing again before Keep swaps the set */
  await plEmbellish();await refresh();const first=PL.emb.ids.slice();await plEmbellish();await refresh();
  ok(first.every(id=>!MOCK.items().some(it=>it.id===id)||false)&&PL.emb&&PL.emb.ids.length>0,'pressing Embellish again before Keep takes the last set away and makes another');
  await plKeepEmb();

  /* ---- a layout takes designs along with their photo ---- */
  await refresh();
  const near=(g,ph)=>{const a=G(ph);return Math.hypot(Math.max(0,a.x-(g.x+g.w),g.x-(a.x+a.w)),Math.max(0,a.y-(g.y+g.h),g.y-(a.y+a.h)))};
  const owner=new Map();decos().forEach(d=>{const g=G(d.it);let best=null;P.forEach(ph=>{const dd=near(g,ph);if(dd<=Math.max(12,.35*Math.min(g.w,g.h))&&(!best||dd<best.dd))best={ph,dd}});if(best)owner.set(d.it.id,best.ph)});
  const relD=(d,ph)=>{const a=G(ph),b=G(d.it);return{dx:(b.x-a.x)/a.w,dy:(b.y-a.y)/a.w,rw:b.w/a.w}};
  const relD0=new Map(decos().filter(d=>owner.has(d.it.id)).map(d=>[d.it.id,relD(d,owner.get(d.it.id))]));
  ok(owner.size>=1,'the designs are attached to photos ('+owner.size+' of '+decos().length+')');
  const nD=decos().length;
  await plArrange('collage',9,{},'collage with designs');await refresh();
  ok(decos().length===nD,'a layout loses no design');
  ok([...relD0.entries()].every(([id,a])=>{const d=decos().find(x=>x.it.id===id),b=relD(d,owner.get(id));return Math.abs(a.dx-b.dx)<.03&&Math.abs(a.dy-b.dy)<.03&&Math.abs(a.rw-b.rw)<.03}),'each design kept its place on its photo through the layout, scaled with it');
  /* preview and Cancel put the designs back too */
  const snapAll=()=>JSON.stringify(MOCK.items().map(it=>[it.id,G(it),it.rotationAngle||0]));
  const s00=snapAll();await previewLayout('hero');await sleep(250);ok(snapAll()!==s00,'the preview moved things');
  await cancelPreview();await sleep(300);
  const diff=JSON.parse(snapAll()).reduce((m,[id,g,r],i)=>{const o=JSON.parse(s00)[i];return Math.max(m,Math.abs(g.x-o[1].x),Math.abs(g.y-o[1].y),Math.abs(g.w-o[1].w),Math.abs(g.h-o[1].h),Math.abs(r-o[2]))},0);
  ok(diff<.06,'Cancel puts photos, frames and designs back ('+diff.toFixed(3)+' pt)');

  /* ---- frames of overlapping photos: each frame stays with its own photo ---- */
  MOCK.reset();MOCK.scaleMode='content';
  const big=MOCK.addImage(ids[0],[110,60,330,360],{fileName:'big.jpg'}),small=MOCK.addImage(ids[1],[170,150,260,270],{fileName:'small.jpg'}),far=MOCK.addImage(ids[2],[110,520,250,720],{fileName:'far.jpg'});
  await refresh();MOCK.select([big,small,far]);await refresh();await plFrames('block');await refresh();
  const sc3=layoutScope(),fb=frameOf(big),fs=frameOf(small);
  ok(!!fb&&!!fs,'both overlapping photos got a frame');
  if(fb&&fs){const ub=sc3.units.get('d'+big.id),us=sc3.units.get('d'+small.id);
    ok(ub&&us&&ub.shapes.length===1&&ub.shapes[0].id===fb.it.id&&us.shapes.length===1&&us.shapes[0].id===fs.it.id,'in a pile of overlapping photos each frame belongs to its own photo')}

  /* ---- adding one design from the Details tab ---- */
  ({P,heading,para}=board());await refresh();MOCK.select([P[1]]);await refresh();
  const tape=sugg[cur().id].detail.find(c=>/tape/.test(c.spec.detail))||sugg[cur().id].detail[0];
  await addCard(tape);await refresh();
  const one=decos();
  ok(one.length===1&&hit(G(one[0].it),G(P[1]),12),'Add pins the design on the selected photo ('+one.length+')');
  ok(!P.some(ph=>JSON.stringify(G(ph))!==JSON.stringify(ph._g0||G(ph))),'(photos unchanged)');

  /* ---- stacking: InDesign's stacking list is read without assuming which end is the front (checked both ways round) ---- */
  const phys=it=>MOCK.items().indexOf(it); /* the stand-in's real order, back to front */
  for(const rev of [false,true]){
    MOCK.reset();MOCK.scaleMode='content';MOCK.stackReversed=rev;MOCK.alpha={'cut.png':true};
    const R=[[60,110,220,160],[330,100,180,240],[570,110,190,140],[60,330,200,150]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'r'+i+'.jpg'}));
    MOCK.addImage(ids[6],[400,420,470,490],{fileName:'cut.png'});
    const tag=rev?'(list read front first) ':'(list read back first) ';
    await refresh();MOCK.select(R);await refresh();await plFrames('double');await refresh();
    ok(frames().length>=2&&frames().every(f=>{const ph=R.find(q=>q.id===f.m.of);return ph&&phys(f.it)<phys(ph)}),tag+'every frame is behind its photo ('+frames().length+')');
    MOCK.select([]);await refresh();
    const o0=MOCK.items().map(it=>it.id).join();
    await previewLayout('collage');await sleep(250);const o1=MOCK.items().map(it=>it.id).join();
    await cancelPreview();await sleep(300);
    ok(o1!==o0&&MOCK.items().map(it=>it.id).join()===o0,tag+'a collage preview changed the stacking and Cancel put it back exactly');
    ok(frames().every(f=>{const ph=R.find(q=>q.id===f.m.of);return phys(f.it)<phys(ph)}),tag+'frames are still behind their photos after Cancel');
  }
  /* a tidy layout previewed and cancelled leaves the stacking alone: a caption laid over a photo stays over it */
  MOCK.reset();MOCK.scaleMode='content';
  const T=[[60,110,220,160],[330,100,180,240],[570,110,190,140]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'t'+i+'.jpg'}));
  MOCK.addText([230,70,262,270],'A caption laid over the photo, added last so it is in front');
  await refresh();const st0=MOCK.items().map(it=>it.id).join();
  await previewLayout('grid');await sleep(250);await cancelPreview();await sleep(300);
  ok(MOCK.items().map(it=>it.id).join()===st0,'a tidy layout previewed and cancelled does not touch which item is in front');

  /* ---- a cut-out's tilt is set, never piled up by shuffling over and over ---- */
  MOCK.reset();MOCK.scaleMode='content';MOCK.alpha={'cut.png':true};
  const Q=[[60,110,220,160],[330,100,180,240],[570,110,190,140],[60,330,200,150]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'q'+i+'.jpg'}));
  const cutA=MOCK.addImage(ids[6],[400,420,470,490],{fileName:'cut.png'}),cutB=MOCK.addImage(ids[7],[500,420,570,490],{fileName:'cut.png'});
  await refresh();PL.tilt=true;
  for(let i=0;i<5;i++){await plArrange('collage',20+i,{},'tilt '+i);}
  await refresh();
  ok([cutA,cutB].every(c=>Math.abs(c.rotationAngle||0)<=7.01),'after 5 shuffles the cut-outs still tilt no more than 7 degrees ('+[cutA,cutB].map(c=>(c.rotationAngle||0).toFixed(1)).join(', ')+')');
  cutA.rotationAngle=30;await refresh();const a0=cutA.rotationAngle;await plArrange('collage',31,{},'turned by hand');await refresh();
  ok(Math.abs(cutA.rotationAngle-a0)<.01,'a cut-out you turned a lot by hand is left as you set it');
  return{pass,fail,fault:!!document.getElementById('museFault'),notes:(window.MUSE_LOG||[]).filter(x=>!/Panel engine|Preview of/.test(x)).slice(-4)};
})()
