/* Runs inside test/index.html: every tab changes with the topic AND the discipline, ten cards a tab, only the page's own topic chips.
   (async()=>{const t=await (await fetch('/test/matrix_test.js')).text();return await eval(t)})() */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const fam=(k,c)=>k==='object'?(c.spec.photo?(PHOTOS.objects.find(p=>p.id===c.spec.photo)||{}).obj:c.spec.drawn):k==='fabric'?c.spec.fab:k==='detail'?c.spec.detail:k==='pattern'?c.spec.kind:c.key;
  const sportPage=async()=>{cur().topics={on:[],off:[]};cur().vibe='';MOCK.reset();
    ['nba-hawks-12.png','jordan jumpman.png','Just do it.png'].forEach((n,i)=>MOCK.addImage(PHOTOS.pictures[i].id,[60,60+i*170,220,210+i*170],{fileName:n}));
    MOCK.addText([480,400,505,800],'2000s MENS FASHION');MOCK.addText([520,400,560,800],'Sports jerseys, baggy jeans, oversized tees and basketball trainers.');await plPull(true);await sleep(600)};
  const as=async d=>{cur().industry=d;refreshAll();await sleep(150);return sugg[cur().id]};
  await sleep(1200);await sportPage();
  ok(activeTopics()[0]==='sport','the page is read as Sport');
  const F=await as('fashion'),I=await as('interiors'),C=await as('comms'),X=await as('textiles');
  const fo=F.object.map(c=>fam('object',c)),io=I.object.map(c=>fam('object',c)),co=C.object.map(c=>fam('object',c));
  const garments=/jersey|letterman|shorts|sneaker|cap|football-shirt|dr-fashion/,gear=/basketball|helmet|trophy|pennant|racket|skateboard|football$|baseball$|hoop|medal|soccer/;
  ok(fo.slice(0,5).every(o=>garments.test(o)||/boxing/.test(o))&&!fo.slice(0,5).some(o=>/helmet|trophy|pennant|hoop/.test(o)),'Sport × Fashion objects: kit, trainers, caps — not trophies or helmets: '+F.object.slice(0,6).map(c=>c.title).join(', '));
  ok(io.slice(0,4).every(o=>gear.test(o)),'Sport × Interior design objects: balls, helmet, trophies, pennants: '+I.object.slice(0,5).map(c=>c.title).join(', '));
  ok(co.slice(0,4).some(o=>/badge|numeral|pennant/.test(o)),'Sport × Communication design objects lead with badges, numbers, pennants: '+C.object.slice(0,5).map(c=>c.title).join(', '));
  const ff=F.fabric.map(c=>c.spec.fab),fi=I.fabric.map(c=>c.spec.fab),fc=C.fabric.map(c=>c.spec.fab);
  ok(ff[0]==='jersey'&&fi.slice(0,3).some(f=>['canvas','leather','athmesh','boucle'].includes(f))&&fc.every(f=>['paper','board','kraft','news','foil'].includes(f)),'fabrics change with the discipline: fashion '+ff.slice(0,3)+' · interiors '+fi.slice(0,3)+' · comms '+fc.slice(0,3));
  const df=F.detail.slice(0,4).map(c=>c.spec.detail),dc=C.detail.slice(0,4).map(c=>c.spec.detail);
  ok(JSON.stringify(df)!==JSON.stringify(dc)&&dc.some(d=>['ticket','stencil','stamp','rubber'].includes(d))&&df.some(d=>['patch','label','tag'].includes(d)),'details change with the discipline: fashion '+df+' · comms '+dc);
  const pf=F.pattern.slice(0,3).map(c=>c.spec.kind),pi=I.pattern.slice(0,3).map(c=>c.spec.kind);
  ok(JSON.stringify(pf)!==JSON.stringify(pi),'patterns change with the discipline: fashion '+pf+' · interiors '+pi);
  ok(X.fabric.slice(0,4).every(c=>['jersey','athmesh','pique','knit','fleece','tricot','terry','waffle'].includes(c.spec.fab)),'Sport × Textiles fabrics are knits: '+X.fabric.slice(0,4).map(c=>c.title).join(', '));
  /* objects Muse draws for the discipline join in, in the theme's version, and only for their own discipline */
  const dF=F.object.filter(c=>c.spec.drawn),dI=I.object.filter(c=>c.spec.drawn);
  ok(dF.length>=2&&dF.every(c=>DRAWN_OBJECTS.find(d=>d.id===c.spec.drawn).disc.includes('fashion'))&&dF.every(c=>c.spec.themes.includes('sport')),'drawn fashion flats join the fashion objects, in the sport version: '+dF.map(c=>c.title).join(', '));
  ok(dI.length>=1&&dI.every(c=>DRAWN_OBJECTS.find(d=>d.id===c.spec.drawn).disc.includes('interiors')),'drawn furniture joins the interiors objects: '+dI.map(c=>c.title).join(', '));
  const dobj=dF[0];if(dobj){const before=MOCK.items().length;await addCard(dobj);await sleep(400);const it=MOCK.items()[MOCK.items().length-1],m=it&&it._l.muse&&JSON.parse(it._l.muse),g=it&&it.geometricBounds,ar=g?(g[3]-g[1])/(g[2]-g[0]):0,dd=drawnDims(dobj.spec.drawn);
    ok(MOCK.items().length===before+1&&m&&m.data.spec.drawn===dobj.spec.drawn&&Math.abs(ar-dd.ar)<.05&&MOCK.FS.has(String(it._placed).replace(/\\/g,'/')),'Add puts a drawn object on the page as a picture at its own shape ('+dobj.title+')')}
  /* no irrelevant objects: a sport fashion page never shows a scent bottle or a teapot */
  ok(!F.object.some(c=>/perfume|teapot|candle|typewriter/.test(fam('object',c)||'')),'nothing irrelevant to the discipline and the topic among the objects');
  /* ten per tab */
  for(const k of ['fabric','palette','pattern','backdrop','detail'])ok((F[k]||[]).length===10,k+': 10 cards ('+(F[k]||[]).length+')');
  ok(F.object.length>=8&&F.object.length<=10,'objects: up to 10 ('+F.object.length+')');
  /* regenerate keeps finding new ones */
  const seen=new Set(F.fabric.map(c=>c.title));for(let i=0;i<6;i++){regenCard('fabric',sugg[cur().id].fabric[0].cid);sugg[cur().id].fabric.forEach(c=>seen.add(c.title))}
  ok(seen.size>=14,'Regenerate brings new options each time ('+seen.size+' different fabric cards seen)');
  /* the topic bar shows only the page's own theme(s), the rest behind "+ Theme" */
  renderCtx();const chips=[...document.querySelectorAll('#topics [data-tp]')].map(b=>b.dataset.tp),more=document.querySelector('#topics [data-tpmore]');
  ok(chips.length===activeTopics().length&&chips.includes('sport')&&!!more,'only the page\'s theme shows as a chip ('+chips.join()+'), the others behind "+ Theme"');
  more.click();await sleep(50);ok(document.querySelectorAll('#topics [data-tp]').length===Object.keys(TOPICS).length,'"+ Theme" opens the full list');
  document.querySelector('#topics [data-tp="memory"]').click();await sleep(200);
  ok(activeTopics().includes('memory')&&document.querySelectorAll('#topics [data-tp]').length===2,'picking one adds it and closes the list');
  cur().topics={on:[],off:[]};cur().industry='auto';refreshAll();
  return{pass,fail,fault:!!document.getElementById('museFault')};
})()
