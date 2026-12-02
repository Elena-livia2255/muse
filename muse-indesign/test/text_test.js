/* Runs inside test/index.html: nothing Muse moves or adds may cover text. Text may sit next to a picture, or touch a picture's corner very slightly.
   (async()=>{const t=await (await fetch('/test/text_test.js')).text();return await eval(t)})() */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const ids=PHOTOS.pictures.map(p=>p.id);
  const G=it=>{const g=it.geometricBounds;return{x:g[1],y:g[0],w:g[3]-g[1],h:g[2]-g[0]}};
  const box=G; /* like InDesign, the stand-in reports a turned item's bounds as the box that encloses it */
  const ov=(a,b)=>{const ix=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),iy=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);return ix>0&&iy>0?ix*iy:0};
  const refresh=async()=>{await plPull(true);await plFillRefs();await sleep(200)};
  const fillAll=()=>cur().elements.filter(e=>e.type==='image').forEach((e,i)=>Object.assign(ensureSource(e),{platform:'website',creator:'Studio '+String.fromCharCode(65+i),title:'Image '+(i+1),url:'https://example.com/'+i,accessed:'2026-11-18'})); /* references are filled in by the person */
  const isText=it=>it.kind==='TextFrame';
  await sleep(1200);
  /* a board like the user's: photos with a caption under each, cut-outs, a heading and a paragraph */
  const board=()=>{
    MOCK.reset();MOCK.scaleMode='content';MOCK.alpha={'cutA.png':true,'cutB.png':true};
    const P=[[60,110,200,150],[330,100,170,220],[570,110,190,140],[60,330,190,130]].map((s,i)=>MOCK.addImage(ids[i],[s[1],s[0],s[1]+s[3],s[0]+s[2]],{fileName:'photo'+i+'.jpg'}));
    const caps=P.map((p,i)=>{const g=G(p);return MOCK.addText([g.y+g.h+4,g.x,g.y+g.h+34,g.x+Math.min(150,g.w)],['Rust dyed fabric, faded like old memories','Two figures on the shore at dusk, 2012','Torn letter found in the attic box','Embroidery on linen, my grandmother'][i])});
    const cut=[MOCK.addImage(ids[6],[400,560,470,640],{fileName:'cutA.png'}),MOCK.addImage(ids[7],[200,300,260,370],{fileName:'cutB.png'})];
    const heading=MOCK.addText([40,60,72,380],'Faces slowly disappear'),para=MOCK.addText([470,560,560,800],'I wanted to explore memory and loss: fabric that fades, faces that disappear, letters that tear. The colours are rust, sage and faded pink.');
    return{P,caps,cut,heading,para};
  };
  /* the caption that belongs to each photo, from Muse's own reading of the page */
  const owners=()=>{const m=new Map(),sc=layoutScope();sc.units.forEach(u=>u.texts.forEach(t=>m.set(t.id,u.el.docId)));return m};
  const check=(B,label)=>{
    const own=owners(),items=MOCK.items(),pics=items.filter(it=>!isText(it)),texts=items.filter(isText),probs=[];
    texts.forEach(t=>{const tb=G(t),cap=own.has(t.id);
      pics.forEach(p=>{const a=ov(box(p),tb);if(!a)return;
        if(cap&&own.get(t.id)===p.id)return;                                       /* a caption and its own photo: as the person set them */
        const textInFront=items.indexOf(t)>items.indexOf(p);
        if(cap&&textInFront&&a<=tb.w*tb.h*.08)return;                                /* a caption touching another photo's corner, on top of it */
        probs.push((cap?'caption':'text')+' '+t.id+' under/over picture '+p.id+' ('+Math.round(a)+' pt²)')})});
    ok(!probs.length,label+': no text is covered'+(probs.length?' PROBLEMS '+probs.slice(0,3).join('; '):''));
  };
  /* every layout, two seeds each, mirrored or not, with tilt on */
  for(const kind of ['collage','hero','grid','mosaic','masonry','airy']){
    for(const seed of [3,8]){
      const B=board();await refresh();PL.tilt=true;
      const rel0=B.caps.map((c,i)=>{const a=G(B.P[i]),b=G(c);return[+(b.x-a.x).toFixed(1),+(b.y-a.y-a.h).toFixed(1),+b.w.toFixed(1)]});
      await plArrange(kind,seed,{mirror:seed===8},kind+' '+seed);await refresh();
      check(B,kind+' seed '+seed);
      const rel1=B.caps.map((c,i)=>{const a=G(B.P[i]),b=G(c);return[+(b.x-a.x).toFixed(1),+(b.y-a.y-a.h).toFixed(1),+b.w.toFixed(1)]});
      ok(JSON.stringify(rel0)===JSON.stringify(rel1),kind+' seed '+seed+': each caption is still where it was beside its photo, same size');
    }
  }
  /* Shuffle (random layouts) a few times */
  {const B=board();await refresh();for(let i=0;i<4;i++){await doShuffle();await refresh();check(B,'shuffle '+(i+1))}}
  /* the reference list goes into free room, never over text, and a layout afterwards goes around it */
  {const B=board();await refresh();fillAll();await plInsertCredits();await refresh();
    const cr=MOCK.items().find(it=>it._l.muse&&/credits/.test(it._l.muse));
    const g=cr&&G(cr),onPage=g&&g.x<842,texts=MOCK.items().filter(it=>isText(it)&&it!==cr),pics=MOCK.items().filter(it=>!isText(it));
    const picOv=g?pics.reduce((s,p)=>s+ov(g,box(p)),0)/(g.w*g.h):1;
    ok(!!cr&&texts.every(t=>!ov(g,G(t))),'the reference list is not on any text');
    ok(!!cr&&(!onPage||picOv<=.04),'the reference list covers no picture (at most a corner): '+(onPage?Math.round(picOv*100)+'% over pictures':'on the pasteboard'));
    await plArrange('collage',5,{},'after references');await refresh();
    ok(pics.every(p=>!ov(box(p),G(cr))),'a layout afterwards keeps the pictures off the reference list');}
  /* a full page: the reference list goes on the pasteboard rather than over anything */
  {MOCK.reset();const P=[];for(let r=0;r<3;r++)for(let c=0;c<5;c++)P.push(MOCK.addImage(ids[(r*5+c)%ids.length],[40+r*175,40+c*155,40+r*175+165,40+c*155+148],{fileName:'f'+r+c+'.jpg'}));
    await refresh();fillAll();await plInsertCredits();await refresh();
    const cr=MOCK.items().find(it=>it._l.muse&&/credits/.test(it._l.muse)),g=cr&&G(cr);
    ok(!!cr&&(g.x>=842||P.reduce((s,p)=>s+ov(g,G(p)),0)<=g.w*g.h*.04),'on a full page the reference list goes on the pasteboard, not over the pictures ('+(g?Math.round(g.x)+','+Math.round(g.y):'none')+')');}
  /* Add puts new things beside text, not on it */
  {const B=board();await refresh();const before=MOCK.items().length;
    for(const k of ['object','picture','fabric','detail']){const c=(sugg[cur().id][k]||[])[0];if(c){await addCard(c);await refresh()}}
    const added=MOCK.items().filter(it=>it._l.muse),texts=MOCK.items().filter(isText);
    ok(added.length>=3&&added.every(a=>texts.every(t=>!ov(box(a),G(t)))),'things added from the tabs are never put on text ('+added.length+' added)');}
  /* Embellish keeps every frame and design off text, captions included */
  {const B=board();await refresh();await plEmbellish();await refresh();
    const mu=MOCK.items().filter(it=>it._l.muse),texts=MOCK.items().filter(isText);
    ok(mu.length>=3&&mu.every(a=>texts.every(t=>!ov(box(a),G(t)))),'Embellish puts no frame or design on text ('+mu.length+' items)');
    await plKeepEmb();await plArrange('hero',4,{},'hero after embellish');await refresh();check(B,'hero after Embellish');}
  return{pass,fail,fault:!!document.getElementById('museFault'),notes:(window.MUSE_LOG||[]).filter(x=>!/Panel engine|Preview of/.test(x)).slice(-4)};
})()
