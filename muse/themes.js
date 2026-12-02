/* =====================================================================
   THEMES: what a page is ABOUT, on top of the discipline (Sport lives in topics-sport.js). Loaded after topics-sport.js and before app.js.
   Each theme lists the words that give it away (in the vibe, the image names and, in InDesign, the text on the page; a * word counts double),
   and the catalogue items that fit it, best first. Suggestions then follow the theme AND the discipline: items that suit both come first.
   ===================================================================== */
(function(){
'use strict';
/* ---------- a fabric Sport was missing: single jersey, the knit of T-shirts and football shirts ---------- */
FABGEN.jersey=c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,px=3.4*s,py=3*s;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x+(n(y/(30*s),2.3)-.5)*1.6*s)/px,fu=u-Math.floor(u),v=y/py+Math.abs(fu-.5)*1.1,tri=1-Math.abs(2*(v-Math.floor(v))-1),
    ridge=Math.pow(Math.sin(Math.PI*fu),.6),k=y*W+x,t=.88+.18*tri*ridge+(n(x*.6,y*.6)-.5)*.06;hgt[k]=(tri*.7+.3)*ridge*1.6*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.04}};
FABSTYLE.jersey={rel:.8,spec:.03,shin:8,ao:.6,fold:.75};
FABRICS.push({id:'jersey',name:'jersey knit',tags:['sport','knit','cotton','casual','urban','modern']});
TOPICS.sport.fabrics=['jersey','athmesh','tricot','silk','fleece','pique','denim','knit'];
TOPICS.sport.details=['patch','stencil','ticket','tape','label','stitch','rubber','masking'];
TOPICS.sport.copy=Object.assign({},TOPICS.sport.copy,{fabric:{title:'Sportswear fabrics',sub:'Jersey, mesh, tricot, satin and fleece swatches in your colours.'}});

/* ---------- palettes that belong to a theme (fixed colours, like the team palettes) ---------- */
PAL_RECIPES.push(
 {id:'y2k-candy',name:'Y2K candy',tags:['y2k','pop','playful','glossy'],f:()=>['#F7A8C8','#C9B6F2','#A8D8F0','#E6E6EA','#2B2B33']},
 {id:'y2k-chrome',name:'Chrome & lilac',tags:['y2k','metallic','futuristic','cool'],f:()=>['#C9CCD3','#8E95A3','#B9A6E8','#F2F2F5','#1E1F26']},
 {id:'sepia',name:'Sepia archive',tags:['memory','vintage','nostalgic','warm'],f:()=>['#E9DCC6','#C2A27E','#8A6A4F','#4E3B2E','#F5EFE4']},
 {id:'faded',name:'Faded photograph',tags:['memory','soft','nostalgic','delicate'],f:()=>['#E7D9D2','#C9B8B5','#A9B7B4','#7E8C8F','#F3EEE8']},
 {id:'rust',name:'Rust & patina',tags:['industrial','rust','moody','earthy'],f:()=>['#A3461F','#C77B3A','#3E4A4F','#5E8C83','#E2D3BF']},
 {id:'iron',name:'Iron & concrete',tags:['industrial','urban','moody','minimalist'],f:()=>['#2F3234','#6B6E70','#A7A39B','#D9D4CC','#8C4A2F']},
 {id:'meadow',name:'Meadow',tags:['nature','botanical','fresh','calm'],f:()=>['#8FA77A','#D9CF8F','#E8B4A0','#F4F0E4','#4E6B4A']},
 {id:'moss',name:'Moss & bark',tags:['nature','earthy','moody','calm'],f:()=>['#5B6B3D','#8C7A55','#3B3A2E','#C9C1A4','#A65F3B']},
 {id:'shoreline',name:'Shoreline',tags:['coastal','fresh','calm','summer'],f:()=>['#1F4E6B','#7FB3C8','#E8DCC4','#F7F4EE','#C98B6B']},
 {id:'street',name:'Street',tags:['urban','bold','energetic','street'],f:()=>['#151515','#E4572E','#F3C64E','#8D9196','#F2F2F0']},
 {id:'brick-slate',name:'Brick & slate',tags:['home','architecture','warm','calm'],f:()=>['#9C4A36','#5B6770','#D8C8B4','#F2ECE3','#2F3B40']}
);

/* ---------- the themes. Lists are catalogue ids, best first; pictures are photo-library scenes; details are kinds from details.js ---------- */
const T=(id,o)=>{TOPICS[id]=Object.assign({tag:id,fabrics:[],patterns:[],backdrops:[],palettes:[],objects:[],pictures:[],details:[]},o)};
T('y2k',{label:'2000s / Y2K',blurb:'Velour, satin and denim, rhinestones and butterflies, glossy candy colours, chrome.',
  words:['*2000s','*y2k','*noughties','*00s','*juicy','*velour','*rhinestone','*bling','*low.?rise','*butterfly clip','*flip phone','*mtv','*britney','*paris hilton','*bratz','*baby tee',
         'glitter','chrome','sparkl','pop star','ipod','cargo','trucker','tracksuit','logo','diamant','candy','glossy','lip gloss','early 2000'],
  copy:{object:{title:'2000s objects',sub:'Things that say 2000s, to layer over your images.'},fabric:{title:'2000s fabrics',sub:'Velour, satin, denim, sequins and foil in your colours.'}},
  fabrics:['velvet','silk','denim','sequin','foil','jersey','knit','lace'],patterns:['leopard','stars','polka','halftone','memphis','checker','zigzag','monogram'],
  backdrops:['gradient','halftone','solid','sweep'],palettes:['y2k-candy','y2k-chrome'],pictures:['fashion','abstract','poster','city'],
  details:['rhinestones','chromestar','glittertape','tape','butterfly','label','chip']});
T('memory',{label:'Memory & nostalgia',blurb:'Old photographs, letters and stamps, faded florals, lace and linen, sepia.',
  words:['*memor','*nostalgi','*childhood','*grandm','*grandf','*heirloom','*archive','*remember','*forgotten','*disappear','*old photo','*family album',
         'family','faded','letter','album','vintage','past','loss','grief','home movie','polaroid','diary','attic','yesterday'],
  copy:{object:{title:'Keepsakes',sub:'Objects that hold memories, to layer over your images.'}},
  fabrics:['linen','lace','gingham','crepe','felt','paper','news','silk'],patterns:['floral','gingham','scallop','damask','windowpane','blockprint','quatrefoil'],
  backdrops:['paper','kraft','wash','plaster'],palettes:['sepia','faded'],objects:['key','typewriter','camera','inkwell','book','clock','frame','telephone'],
  pictures:['window','floral','wardrobe','studio'],details:['stamp','filmframe','photocorner','note','tape','scrap','stitch','label']});
T('industrial',{label:'Rust & industrial',blurb:'Rust, patina and concrete, hessian and canvas, staples, wire and stencilled numbers.',
  words:['*rust','*corro','*oxid','*decay','*weather','*industrial','*abandon','*patina','*concrete','*factory','*metal','*iron\\b','*steel',
         'grunge','decompos','crumbl','worn','stain','machine','garage','urban decay','scrap'],
  copy:{object:{title:'Found metal',sub:'Keys, locks and hardware to layer over your images.'}},
  fabrics:['hessian','canvas','denim','felt','leather','board','kraft','herring'],patterns:['halftone','blocks','windowpane','checker','pinstripe','zigzag'],
  backdrops:['plaster','concrete','kraft','halftone','brick'],palettes:['rust','iron'],objects:['key','typewriter','telephone','bell','clock','scissors'],
  pictures:['city','abstract','studio','poster'],details:['staple','stencil','wire','tape','scrap','label','pin','stitch']});
T('nature',{label:'Nature & botanical',blurb:'Leaves, flowers and pressed petals, linen and lace, meadow greens.',
  words:['*botanic','*flower','*floral','*garden','*leaf','*leaves','*plant','*forest','*nature','*bloom','*petal','*meadow','*moss','*wildflower',
         'tree','green','herb','organic','earth','grow','seed','fern','woodland'],
  fabrics:['linen','silk','lace','hessian','cord','canvas','crepe'],patterns:['leaf','floral','paisley','ikat','blockprint','shibori','scallop'],
  backdrops:['linen','wash','paper','weave'],palettes:['meadow','moss'],objects:['vase','teapot','parasol','fan'],pictures:['forest','floral','dunes'],
  details:['pressedleaf','twine','stitch','tape','note','stamp','label']});
T('coastal',{label:'Sea & coast',blurb:'Stripes and waves, linen, seersucker and canvas, rope and shells, sea blues.',
  words:['*beach','*coast','*ocean','*seaside','*nautical','*surf','*sailor','*sea\\b','*shore','sand','shell','wave','sail','summer','harbour','island','tide','swim'],
  fabrics:['linen','seer','ticking','canvas','terry','gingham'],patterns:['stripes','waves','scallop','gingham','pinstripe'],backdrops:['wash','gradient','linen','paper'],
  palettes:['shoreline'],pictures:['sea','dunes','window'],details:['twine','tape','stamp','label','note','stitch']});
T('street',{label:'Street & city',blurb:'Denim, nylon and canvas, halftone and checks, concrete and brick, bold colour.',
  words:['*street','*urban','*graffiti','*skate','*hip.?hop','*streetwear','*city','subway','metro','neon','rooftop','downtown','sneaker','hoodie','rap'],
  fabrics:['denim','canvas','tricot','fleece','leather','jersey','athmesh'],patterns:['halftone','checker','memphis','zigzag','checkers','numbers'],
  backdrops:['concrete','brick','fence','halftone'],palettes:['street','streetball'],pictures:['city','poster','abstract'],details:['stencil','tape','sticker','staple','label','scrap']});
T('home',{label:'Home & architecture',blurb:'Houses, windows and rooms: linen, bouclé and velvet, arches and lattices, plaster and brick.',
  words:['*house','*home','*architect','*building','*interior','*facade','*window','*suburb','*neighbourhood','*neighborhood','room','door','roof','street','estate','brick','living'],
  fabrics:['linen','boucle','velvet','cord','ticking','canvas','herring'],patterns:['arches','lattice','windowpane','ogee','quatrefoil','blocks'],
  backdrops:['plaster','grid','paper','brick','linen'],palettes:['brick-slate'],objects:['chair','lamp','vase','clock','table','stool','mirror','candle'],
  pictures:['window','studio','city'],details:['photocorner','tape','label','note','stamp','pin']});
})();

/* ---------- real photographed objects for each theme (photos.js, ids to-<theme>-<thing>): they lead that theme's Objects tab, ahead of drawn ones ---------- */
(function(){
  const have=(typeof PHOTOS!=='undefined'&&PHOTOS.objects||[]).filter(p=>/^to-/.test(p.obj));
  have.forEach(p=>{if(!OBJECTS.some(o=>o.id===p.obj))OBJECTS.push({id:p.obj,name:p.name,tags:p.tags||[]})});
  Object.keys(TOPICS).forEach(id=>{const mine=have.filter(p=>p.obj.split('-')[1]===id).map(p=>p.obj);if(mine.length)TOPICS[id].objects=mine.concat((TOPICS[id].objects||[]).filter(o=>!mine.includes(o)))});
})();

/* ---------- each theme, per discipline: the same page about sport gives jerseys and trainers to a fashion student and balls, trophies and pennants to an
   interior or communication designer. f fabrics, o objects, p patterns, d details (best first). Drawn objects for the discipline (objects-drawn.js), in the
   theme's version, follow the photographs. echo: tags that make one of the discipline's own items fit the theme. ---------- */
(function(){
const S=(id,echo,disc)=>{const T=TOPICS[id];if(!T)return;T.echo=echo;T.disc={};Object.keys(disc).forEach(d=>{const x=disc[d];T.disc[d]={fabrics:x.f||[],objects:x.o||[],patterns:x.p||[],details:x.d||[],backdrops:x.b||[],pictures:x.pi||[]}})};
S('sport',['sport','energetic','urban','bold','retro','preppy'],{
 fashion:{f:['jersey','athmesh','tricot','fleece','pique','silk','denim','knit','leather','canvas'],o:['to-sport-sneaker','sp-jersey-vest','sp-letterman','sp-cap','sp-sneaker-high','sp-shorts','sp-football-shirt','sp-jersey-mesh','sp-sneaker-low','to-sport-boxing'],p:['athstripe','numbers','mesh','chevron','checkers','stripes','stars','pinstripe'],d:['patch','label','tag','safetypin','stitch','tape','ticket','pin']},
 fbranding:{f:['foil','grosgrain','leather','kraft','board','silk','jersey'],o:['sp-badge-shield','sp-badge-round','to-sport-medal','sp-pennant','sp-medal','sp-trophy','sp-cap','to-sport-sneaker','box','perfume'],p:['monogram','athstripe','chevron','numbers','checkers','stripes'],d:['tag','label','patch','ticket','rubber','stamp','chip']},
 textiles:{f:['jersey','athmesh','pique','knit','fleece','tricot','terry','waffle'],o:['sp-jersey-mesh','sp-jersey-vest','sp-letterman','to-sport-baseballglove','to-sport-boxing','scissors','thimble','pincushion','sewingbox'],p:['mesh','athstripe','argyle','stripes','herringbone','checkers'],d:['stitch','label','patch','safetypin','pin','tape','chip']},
 interiors:{f:['canvas','leather','athmesh','boucle','cord','felt','fleece','hopsack'],o:['to-sport-basketball','to-sport-helmet','sp-trophy','sp-pennant','to-sport-racket','to-sport-skateboard','to-sport-football','to-sport-baseball','sp-hoop','to-sport-medal'],p:['courtlines','checkers','chevron','stripes','blocks','windowpane'],d:['ticket','photocorner','tape','stamp','chip','stencil']},
 comms:{f:['paper','board','kraft','news','foil'],o:['sp-badge-round','sp-numeral-23','sp-pennant','to-sport-soccerball','to-sport-basketball','to-sport-stopwatch','sp-trophy','to-sport-medal','to-sport-helmet','sp-whistle','camera'],p:['numbers','dotmatrix','halftone','courtlines','checkers','stars'],d:['ticket','stencil','stamp','rubber','tape','scrap','ink']}});
S('y2k',['pop','glossy','playful','metallic','glam','y2k'],{
 fashion:{f:['velvet','silk','denim','sequin','lace','jersey','knit','foil'],o:['to-y2k-sunglasses','to-y2k-butterflyclip','to-y2k-tiara','to-y2k-lipgloss','to-y2k-flipphone','bag','purse','necklace','glasses','shoe'],p:['leopard','stars','polka','halftone','zigzag','monogram'],d:['rhinestones','butterfly','chromestar','glittertape','label','tag']},
 fbranding:{f:['foil','sequin','silk','grosgrain','leather'],o:['to-y2k-lipgloss','perfume','to-y2k-cd','to-y2k-tiara','box','ring','mirror','to-y2k-sunglasses'],p:['monogram','polka','stars','leopard','memphis'],d:['chromestar','rhinestones','tag','label','glittertape','chip']},
 textiles:{f:['sequin','velvet','lace','knit','jersey','denim'],o:['to-y2k-butterflyclip','to-y2k-tiara','scissors','thimble','pincushion'],p:['leopard','polka','stars','zigzag','argyle'],d:['rhinestones','stitch','glittertape','label','pin']},
 interiors:{f:['velvet','silk','boucle','sequin','foil'],o:['to-y2k-cd','to-y2k-flipphone','to-y2k-digicam','mirror','lamp','vase','candle','to-y2k-sunglasses'],p:['memphis','terrazzo','polka','waves','stars'],d:['chromestar','rhinestones','photocorner','tape','chip']},
 comms:{f:['foil','paper','board'],o:['to-y2k-cd','to-y2k-flipphone','to-y2k-digicam','camera','telephone','to-y2k-sunglasses','to-y2k-lipgloss'],p:['halftone','memphis','stars','checker','zigzag'],d:['chromestar','glittertape','ticket','rubber','stamp','ink']}});
S('memory',['vintage','nostalgic','delicate','soft','romantic','memory'],{
 fashion:{f:['lace','linen','crepe','silk','gingham','tweed','felt'],o:['to-memory-pocketwatch','to-memory-key','brooch','gloves','purse','fan','parasol','necklace','glasses','shoe'],p:['floral','gingham','scallop','damask','windowpane'],d:['label','tag','photocorner','stitch','note','pin']},
 fbranding:{f:['paper','kraft','grosgrain','felt','leather'],o:['to-memory-letter','to-memory-postcard','perfume','box','mirror','to-memory-pocketwatch','ring'],p:['damask','scallop','monogram','floral','lattice'],d:['stamp','rubber','tag','label','ticket','photocorner']},
 textiles:{f:['lace','linen','gingham','crepe','felt','cord'],o:['sewingbox','thimble','pincushion','scissors','shuttle','frame','to-memory-letter','to-memory-key'],p:['floral','gingham','blockprint','paisley','damask'],d:['stitch','label','pin','note','tape','photocorner']},
 interiors:{f:['linen','velvet','lace','boucle','hopsack'],o:['to-memory-photo','to-memory-filmcamera','to-memory-pocketwatch','clock','teapot','candle','lamp','vase','to-memory-cassette','frame'],p:['damask','floral','ogee','quatrefoil','scallop'],d:['photocorner','stamp','note','filmframe','tape','ticket']},
 comms:{f:['paper','news','kraft','board'],o:['to-memory-photo','to-memory-letter','to-memory-postcard','to-memory-cassette','to-memory-filmcamera','typewriter','camera','inkwell','book','telephone'],p:['halftone','windowpane','scallop','blocks'],d:['filmframe','stamp','rubber','note','ticket','scrap','photocorner']}});
S('industrial',['industrial','raw','metal','rust','utilitarian','moody'],{
 fashion:{f:['denim','canvas','leather','hessian','felt','herring','gabardine'],o:['to-industrial-chain','to-industrial-padlock','to-industrial-rustykey','bag','shoe','glasses','gloves'],p:['pinstripe','windowpane','halftone','checker','herringbone'],d:['staple','safetypin','stencil','label','scrap','tape']},
 fbranding:{f:['kraft','board','leather','canvas','foil'],o:['to-industrial-tincan','to-industrial-padlock','box','to-industrial-chain','ring'],p:['blocks','pinstripe','monogram','checker'],d:['stencil','rubber','tag','label','staple','stamp']},
 textiles:{f:['hessian','canvas','denim','felt','herring','hopsack'],o:['to-industrial-chain','to-industrial-bolts','scissors','shuttle','thimble','sewingbox'],p:['herringbone','windowpane','blockprint','shibori'],d:['stitch','staple','safetypin','label','tape','scrap']},
 interiors:{f:['canvas','leather','hessian','felt','cord','board'],o:['to-industrial-padlock','to-industrial-chain','to-industrial-tincan','to-industrial-bolts','lamp','stool','table','clock','chair'],p:['terrazzo','blocks','windowpane','geometric','checker'],d:['stencil','staple','tape','chip','stamp']},
 comms:{f:['board','kraft','news','paper'],o:['to-industrial-tincan','to-industrial-padlock','to-industrial-rustykey','typewriter','telephone','bell','key'],p:['halftone','blocks','checker','zigzag'],d:['stencil','rubber','stamp','scrap','tape','ink']}});
S('nature',['botanical','nature','organic','earthy','fresh','calm'],{
 fashion:{f:['linen','silk','lace','cord','crepe','canvas'],o:['to-nature-leaf','to-nature-feather','to-nature-shell','parasol','fan','brooch','necklace','bag','glasses'],p:['floral','leaf','paisley','blockprint','gingham'],d:['pressedleaf','twine','label','tag','stitch','note']},
 fbranding:{f:['kraft','paper','linen','grosgrain','felt'],o:['perfume','to-nature-leaf','to-nature-shell','box','to-nature-feather','mirror'],p:['leaf','floral','scallop','lattice'],d:['pressedleaf','twine','tag','stamp','rubber','label']},
 textiles:{f:['linen','hessian','lace','cord','canvas','silk'],o:['to-nature-leaf','to-nature-feather','shuttle','scissors','thimble','frame','pincushion'],p:['leaf','shibori','blockprint','ikat','paisley'],d:['pressedleaf','twine','stitch','label','pin']},
 interiors:{f:['linen','hessian','boucle','hopsack','cord','velvet'],o:['vase','to-nature-leaf','to-nature-shell','to-nature-feather','teapot','candle','lamp','chair','stool'],p:['leaf','waves','ogee','terrazzo','floral'],d:['pressedleaf','twine','photocorner','note','stamp']},
 comms:{f:['paper','kraft','board'],o:['to-nature-leaf','to-nature-feather','to-nature-shell','book','globe','camera'],p:['leaf','floral','halftone','sunburst'],d:['pressedleaf','stamp','note','rubber','ticket']}});
S('coastal',['coastal','fresh','summer','nautical','calm'],{
 fashion:{f:['linen','seer','ticking','canvas','gingham','terry'],o:['to-nature-shell','glasses','bag','parasol','shoe','fan'],p:['stripes','waves','scallop','gingham','pinstripe'],d:['twine','label','tag','stamp','tape']},
 fbranding:{f:['kraft','canvas','linen','grosgrain'],o:['to-nature-shell','perfume','box','mirror'],p:['stripes','waves','scallop'],d:['twine','tag','stamp','label','rubber']},
 textiles:{f:['ticking','seer','linen','canvas','terry','waffle'],o:['shuttle','scissors','thimble','to-nature-shell'],p:['stripes','waves','shibori','gingham'],d:['twine','stitch','label','pin']},
 interiors:{f:['linen','canvas','terry','ticking','hopsack'],o:['to-nature-shell','vase','lamp','chair','mug','teapot'],p:['stripes','waves','scallop','terrazzo'],d:['twine','stamp','photocorner','note','tape']},
 comms:{f:['paper','kraft','board'],o:['to-nature-shell','globe','camera','book'],p:['waves','stripes','sunburst','halftone'],d:['stamp','ticket','rubber','note','twine']}});
S('street',['urban','street','bold','graphic','energetic'],{
 fashion:{f:['denim','canvas','tricot','fleece','jersey','athmesh','leather'],o:['to-sport-sneaker','sp-cap','sp-sneaker-high','to-sport-skateboard','sp-sneaker-low','glasses','bag','to-y2k-sunglasses'],p:['halftone','checker','checkers','zigzag','memphis'],d:['stencil','patch','label','tape','safetypin','staple']},
 fbranding:{f:['kraft','board','foil','leather'],o:['box','to-sport-sneaker','sp-cap','sp-badge-round','to-industrial-tincan'],p:['checker','halftone','monogram','zigzag'],d:['stencil','tag','label','rubber','patch']},
 textiles:{f:['denim','canvas','jersey','fleece','knit'],o:['scissors','sewingbox','thimble','sp-cap'],p:['checkers','halftone','zigzag','argyle'],d:['patch','stitch','stencil','safetypin','label']},
 interiors:{f:['canvas','leather','denim','felt'],o:['to-sport-skateboard','to-sport-basketball','stool','lamp','chair','to-industrial-tincan'],p:['checker','terrazzo','blocks','memphis'],d:['stencil','tape','staple','chip']},
 comms:{f:['news','board','paper','kraft'],o:['to-sport-skateboard','sp-numeral-23','to-industrial-tincan','camera','telephone','horn'],p:['halftone','memphis','checker','zigzag','numbers'],d:['stencil','rubber','tape','scrap','ink','ticket']}});
S('home',['cosy','home','warm','calm','classic','architecture'],{
 fashion:{f:['linen','boucle','velvet','cord','tweed','ticking'],o:['to-memory-key','bag','gloves','glasses','fan','brooch'],p:['arches','windowpane','gingham','houndstooth','ogee'],d:['label','tag','stitch','note','photocorner']},
 fbranding:{f:['kraft','paper','linen','felt'],o:['box','candle','mirror','perfume','vase'],p:['arches','lattice','scallop','monogram'],d:['tag','stamp','label','rubber','chip']},
 textiles:{f:['linen','ticking','boucle','jacquard','cord','herring'],o:['pillow','frame','sewingbox','scissors'],p:['lattice','arches','ogee','quatrefoil','blockprint'],d:['stitch','label','chip','pin']},
 interiors:{f:['linen','boucle','velvet','cord','ticking','herring','hopsack'],o:['chair','lamp','vase','clock','table','stool','mirror','candle','mug','teapot'],p:['arches','lattice','windowpane','ogee','quatrefoil','terrazzo'],d:['photocorner','chip','tape','note','stamp']},
 comms:{f:['paper','board','kraft'],o:['to-memory-key','book','clock','telephone','camera','globe'],p:['arches','blocks','windowpane','geometric'],d:['stamp','ticket','note','photocorner','rubber']}});
/* the discipline's own details (details have no discipline list in engine.js): used to rank details when no theme is on, and after a theme's */
window.DISC_DETAILS={fashion:['label','tag','safetypin','pin','stitch','tape','photocorner','chip','note','ticket'],fbranding:['tag','label','rubber','stamp','chip','ticket','tape','photocorner'],
  textiles:['stitch','pin','safetypin','label','chip','tape','scrap','note'],interiors:['chip','photocorner','tape','stamp','note','masking','cleartape','pin'],comms:['ticket','stamp','rubber','filmframe','ink','scrap','note','tape','stencil']};
})();
