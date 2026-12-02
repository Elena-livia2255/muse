/* Runs inside test/index.html, after flow_test.js has shown the panel works: checks the topic layer (Sport).
   (async()=>{const t=await (await fetch('/test/topics_test.js')).text();return await eval(t)})() */
(async()=>{
  const sleep=ms=>new Promise(r=>setTimeout(r,ms)),pass=[],fail=[],ok=(c,m)=>(c?pass:fail).push(m);
  const ids=PHOTOS.pictures.map(p=>p.id),sportObj=new Set(PHOTOS.objects.filter(p=>/^sp-|^to-sport-/.test(p.obj)).map(p=>p.id)),names=k=>((sugg[cur().id]||{})[k]||[]).map(c=>c.title);
  await sleep(1000);cur().topics={on:[],off:[]};
  MOCK.reset();
  MOCK.addImage(ids[0],[60,60,200,160],{fileName:'nba-hawks-12.png'});MOCK.addImage(ids[1],[220,60,360,200],{fileName:'images (3).jpeg'});MOCK.addImage(ids[2],[380,60,520,200],{fileName:'Just do it.png'});MOCK.addImage(ids[3],[540,60,680,160],{fileName:'jordan jumpman.png'});
  MOCK.addText([40,300,70,500],'2000s MENS FASHION');MOCK.addText([450,430,560,780],'I wanted to explore menswear fashion. Sports jerseys, baggy jeans, oversized T-shirts and bold trainers were everywhere. Basketball too.');
  await plPull(true);await sleep(1200);
  const ts=topicState(),objs=sugg[cur().id].object||[],nSport=objs.filter(c=>c.spec&&sportObj.has(c.spec.photo)).length;
  ok(ts.active.includes('sport')&&ts.detected.includes('sport'),'Sport is found from the text on the page (score '+ts.scores.sport+')');
  ok(objs.length===10&&nSport>=6&&objs.slice(0,5).every(c=>c.spec&&sportObj.has(c.spec.photo)),'ten objects, led by sport items chosen for the discipline ('+nSport+' of '+objs.length+'): '+names('object').join(', '));
  ok(/vest|jersey|ball|trainer|cap|trophy/i.test(objs.slice(0,6).map(c=>c.title).join(' | ')),'the first cards are jerseys, ball, trainers, cap or trophy');
  const sf=new Set(TOPICS.sport.fabrics),sp=new Set(TOPICS.sport.patterns),sb=new Set(TOPICS.sport.backdrops),spal=new Set(TOPICS.sport.palettes);
  ok((sugg[cur().id].fabric||[]).some(c=>sf.has(c.spec.fab)),'fabrics include sport ones: '+names('fabric').join(', '));
  ok((sugg[cur().id].pattern||[]).some(c=>sp.has(c.spec.kind)),'patterns include sport prints: '+names('pattern').join(', '));
  ok((sugg[cur().id].backdrop||[]).some(c=>sb.has(c.spec.kind)),'backdrops include sport ones: '+names('backdrop').join(', '));
  ok((sugg[cur().id].palette||[]).some(c=>spal.has(c.key)),'colours include team palettes: '+names('palette').join(', '));
  const chip=document.querySelector('#topics [data-tp="sport"]');
  ok(!!chip&&chip.classList.contains('on')&&/from your page/.test(chip.textContent)&&!document.getElementById('topicBar').hidden,'the Sport chip is shown as on, from your page');
  chip.click();await sleep(600);
  ok(!activeTopics().length&&!(sugg[cur().id].object||[]).some(c=>c.spec&&sportObj.has(c.spec.photo)),'switching Sport off removes the sport items');
  document.querySelector('#topics [data-tp="sport"]').click();await sleep(600);
  ok(activeTopics().includes('sport'),'switching it back on brings them back');
  await sleep(1000);ok(/"topics"/.test(MOCK.doc._l.museDoc||''),'the topic switches are saved in the InDesign document');
  cur().topics={on:[],off:[]};
  MOCK.reset();MOCK.addImage(ids[5],[60,60,200,160],{fileName:'linen-sofa.jpg'});MOCK.addText([300,300,330,500],'Soft linen, warm light, a quiet living room with oak furniture.');
  await plPull(true);await sleep(1200);
  ok(!activeTopics().length&&!(sugg[cur().id].object||[]).some(c=>c.spec&&sportObj.has(c.spec.photo)),'a living-room page does not switch Sport on and shows none of its items [active '+activeTopics().join()+'; texts '+PL.texts.map(t=>t.slice(0,12)).join('|')+'; overrides '+JSON.stringify(cur().topics)+'; els '+cur().elements.map(e=>e.data.name).join()+']');
  ok(!document.querySelector('#topics [data-tp="sport"]')&&!!document.querySelector('#topics [data-tpmore="1"]'),'on a living-room page Sport is not offered as a chip; it waits behind "+ Theme"');
  document.querySelector('#topics [data-tpmore="1"]').click();await sleep(100);
  document.querySelector('#topics [data-tp="sport"]').click();await sleep(600);
  ok(activeTopics().includes('sport')&&(sugg[cur().id].object||[]).some(c=>c.spec&&sportObj.has(c.spec.photo)),'picking Sport by hand works on any page [active '+activeTopics().join()+'; overrides '+JSON.stringify(cur().topics)+'; objects '+names('object').join()+']');
  cur().topics={on:[],off:[]};cur().vibe='bold street basketball energy';await plPull(true);await sleep(300);refreshAll();await sleep(300);
  ok(activeTopics().includes('sport'),'one strong word in the vibe box switches Sport on');
  cur().vibe='';cur().topics={on:[],off:[]};refreshAll();
  return{pass,fail,fault:!!document.getElementById('museFault')};
})()
