/* Runs inside test/index.html: suggestions follow the page's THEME as well as the discipline, and the details are drawn for the theme.
   (async()=>{const t=await (await fetch('/test/themes_test.js')).text();return await eval(t)})() */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const page=async(names,texts,vibe)=>{cur().topics={on:[],off:[]};cur().vibe=vibe||'';MOCK.reset();
    names.forEach((n,i)=>MOCK.addImage(PHOTOS.pictures[i].id,[60+(i%3)*160,60+Math.floor(i/3)*190,200+(i%3)*160,200+Math.floor(i/3)*190],{fileName:n}));
    texts.forEach((t,i)=>MOCK.addText([480+i*30,400,505+i*30,800],t));await plPull(true);await sleep(700);refreshAll();await sleep(300);return sugg[cur().id]};
  const fams=(S,k)=>(S[k]||[]).map(c=>famOf(k,{...c,id:c.key,photo:c.spec&&c.spec.photo?PHOTOS.objects.concat(PHOTOS.pictures).find(p=>p.id===c.spec.photo):null}));
  await sleep(1200);
  /* sport */
  cur().industry='fashion';
  let S=await page(['nba-hawks-12.png','jordan jumpman.png','Just do it.png'],['2000s MENS FASHION','Sports jerseys, baggy jeans, oversized tees and basketball trainers.']);
  ok(activeTopics()[0]==='sport','a sports page is read as Sport ('+activeTopics().join()+')');
  ok((S.fabric||[]).slice(0,3).some(c=>c.spec.fab==='jersey'),'Sport fabrics lead with jersey: '+(S.fabric||[]).slice(0,4).map(c=>c.title).join(', '));
  ok((S.object||[]).slice(0,4).filter(c=>/^sp-|^to-sport/.test(c.spec.photo||'')).length>=3,'Sport objects lead with sport things: '+(S.object||[]).slice(0,4).map(c=>c.title).join(', '));
  ok((S.object||[]).slice(0,3).some(c=>/^to-sport/.test(c.spec.photo||'')),'and a real photographed sport object is among the first');
  {const c=(S.object||[]).find(c=>/^to-sport/.test(c.spec.photo||''));ok(!!c&&/\[Photograph\]/.test(formatRef(sourceOf({type:'object',data:{spec:c.spec}}),'harvard')),'their references call them photographs and credit the source')}
  ok((S.detail||[]).slice(0,4).some(c=>['patch','stencil','ticket'].includes(c.spec.detail)),'Sport details include patches, stencilled numbers or tickets: '+(S.detail||[]).slice(0,5).map(c=>c.title).join(', '));
  ok((S.detail||[]).every(c=>!['rhinestones','chromestar','butterfly','glittertape','pressedleaf'].includes(c.spec.detail)),'no 2000s or nature-only details on a sport page');
  /* memory */
  S=await page(['family photo.jpg','grandmother letter.jpg','old house.jpg'],['Faces slowly disappear','Old photographs and letters from my grandmother: memories that fade.']);
  ok(activeTopics()[0]==='memory','a page about memories is read as Memory & nostalgia ('+activeTopics().join()+')');
  ok((S.palette||[]).some(c=>['sepia','faded'].includes(c.key)),'memory palettes are offered: '+(S.palette||[]).map(c=>c.title).join(', '));
  ok((S.object||[]).slice(0,4).every(c=>TOPICS.memory.disc.fashion.objects.includes((PHOTOS.objects.find(p=>p.id===c.spec.photo)||{}).obj))&&(S.object||[]).slice(0,3).some(c=>/^to-memory/.test(c.spec.photo||'')),'memory × fashion objects are keepsakes and accessories, a photographed one first: '+(S.object||[]).slice(0,4).map(c=>c.title).join(', '));
  ok((S.detail||[]).slice(0,5).some(c=>['stamp','filmframe','photocorner','note'].includes(c.spec.detail)),'memory details lead with stamps, film, photo corners or notes: '+(S.detail||[]).slice(0,5).map(c=>c.title).join(', '));
  ok((S.fabric||[]).slice(0,4).some(c=>['linen','lace','gingham','crepe'].includes(c.spec.fab)),'memory fabrics: linen, lace, gingham, crêpe first: '+(S.fabric||[]).slice(0,4).map(c=>c.title).join(', '));
  /* y2k from the vibe box */
  S=await page(['look1.jpg','look2.jpg'],[],'y2k glossy baby pink');
  ok(activeTopics().includes('y2k'),'one strong word in the vibe switches 2000s / Y2K on');
  ok((S.object||[]).slice(0,3).every(c=>/^to-y2k/.test(c.spec.photo||'')),'2000s objects lead with flip phones, CDs and the like: '+(S.object||[]).slice(0,4).map(c=>c.title).join(', '));
  ok((S.detail||[]).some(c=>['rhinestones','chromestar','butterfly','glittertape'].includes(c.spec.detail)),'2000s details appear: '+(S.detail||[]).map(c=>c.title).join(', '));
  /* rust */
  S=await page(['rust texture.jpg','corroded gate.jpg','playground.jpg'],['Rust','Rust dyed fabric resembles the decay of old childhood memories.']);
  ok(activeTopics().includes('industrial'),'a rust page is read as Rust & industrial ('+activeTopics().join()+')');
  ok((S.palette||[]).some(c=>['rust','iron'].includes(c.key)),'rust palettes are offered');
  cur().industry='auto';
  /* a plain page: no theme, no theme-only details */
  S=await page(['IMG_2231.jpg','IMG_2232.jpg'],['Soft linen, warm light, a quiet living room with oak furniture.']);
  ok(!activeTopics().length,'a page with no clear theme switches none on ('+activeTopics().join()+')');
  ok((S.detail||[]).every(c=>!DETAIL_KINDS.find(k=>k.id===c.spec.detail).only),'and shows only the general details');
  /* both: an item that suits the theme AND the discipline comes first */
  cur().industry='fashion';S=await page(['nba-hawks-12.png','jordan jumpman.png'],['Basketball jerseys and trainers']);
  ok(poolBonus('fabric',{id:'jersey'},'fashion')>=poolBonus('fabric',{id:'athmesh'},'fashion'),'ranking puts theme-and-discipline items first');
  cur().industry='auto';cur().vibe='';cur().topics={on:[],off:[]};refreshAll();
  return{pass,fail,fault:!!document.getElementById('museFault')};
})()
