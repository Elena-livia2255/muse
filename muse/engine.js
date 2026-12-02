'use strict';
/* =====================================================================
   MUSE ENGINE — colour maths, vocabulary, procedural renderers, layouts.
   The "AI" here is a local, deterministic stand-in. Everything that would
   call a vision/generative model in production goes through the functions
   marked  >>> MODEL SEAM  in app.js (analyse*, suggestion generators).
   ===================================================================== */
let BW=1200,BH=800; /* the plugin resizes the board to match the InDesign spread */
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const uid=()=>Math.random().toString(36).slice(2,9);
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pick=(a,r)=>a[Math.floor(r()*a.length)];
const shuffled=(a,r)=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

/* ---------- colour ---------- */
const hex2rgb=h=>{h=h.replace('#','');if(h.length===3)h=[...h].map(c=>c+c).join('');const n=parseInt(h,16);return[n>>16&255,n>>8&255,n&255]};
const rgb2hex=(r,g,b)=>'#'+[r,g,b].map(v=>clamp(Math.round(v),0,255).toString(16).padStart(2,'0')).join('');
function rgb2hsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2,d=mx-mn;if(d){s=l>.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h*=60}return[h,s,l]}
function hsl2rgb(h,s,l){h=((h%360)+360)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r,g,b;[r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return[(r+m)*255,(g+m)*255,(b+m)*255]}
const hsl=(h,s,l)=>rgb2hex(...hsl2rgb(h,clamp(s,0,1),clamp(l,0,1)));
const toHSL=hex=>rgb2hsl(...hex2rgb(hex));
const adj=(hex,dh=0,ds=0,dl=0)=>{const[h,s,l]=toHSL(hex);return hsl(h+dh,s+ds,l+dl)};
const ink=hex=>{const[r,g,b]=hex2rgb(hex);return(r*.299+g*.587+b*.114)>150?'#1d1b19':'#ffffff'};
const lightOf=hex=>toHSL(hex)[2];
const isWarm=cols=>{let w=0;cols.forEach(c=>{const[r,,b]=hex2rgb(c);w+=r-b});return w>=0};
const NAMES=[['Oat','#E3D8C3'],['Sand','#E8DCC4'],['Ivory','#F6F2EA'],['Chalk','#F4F4F0'],['Stone','#B9B2A5'],['Charcoal','#333333'],['Ink','#14142B'],['Sage','#9DB38F'],['Moss','#6B7A45'],['Forest','#2F5D46'],['Olive','#6B6B3A'],['Sea','#7FA6B5'],['Denim','#3F5F8A'],['Navy','#1F2F4F'],['Sky','#A9CDE8'],['Blush','#F2C6C0'],['Rose','#D98C9A'],['Coral','#FF6F61'],['Terracotta','#C98B6B'],['Rust','#B4572B'],['Mustard','#D4A03C'],['Butter','#F3DE8A'],['Plum','#5A2E4A'],['Lilac','#BFA8D6'],['Cobalt','#2E5BFF'],['Clay','#A0674B'],['Cocoa','#5C3D2E'],['Teal','#2D7F83'],['Mint','#BFE3D0'],['Peach','#F6C9A5'],['Wine','#6E2336'],['Pink','#FF8FD0'],['Sun','#FFD23F'],['Slate','#5A6670'],['Fog','#CFD6D9'],['Cream','#F1E6D0'],['Espresso','#3A2A22']];
function colourName(hex){const[r,g,b]=hex2rgb(hex);let best='Tone',bd=1e9;for(const[n,h]of NAMES){const[a,c,d]=hex2rgb(h);const dd=(r-a)**2+(g-c)**2+(b-d)**2;if(dd<bd){bd=dd;best=n}}return best}

/* ---------- vocabulary ---------- */
const GROUPS=['mood','style','themes','materials','objects','patterns'];
const GROUP_LABEL={mood:'Mood',style:'Visual style',themes:'Themes',materials:'Materials',objects:'Objects',patterns:'Patterns'};
const VOCAB={
 mood:['calm','serene','cosy','romantic','bold','playful','moody','fresh','nostalgic','luxurious','energetic','earthy','dreamy','warm','delicate'],
 style:['minimalist','scandinavian','bohemian','coastal','vintage','industrial','art-deco','modern','rustic','japandi','maximalist','editorial','pop','retro','preppy','workwear'],
 themes:['nature','botanical','ocean','desert','urban','garden','summer','autumn','winter','spring','wedding','travel','studio','picnic'],
 materials:['linen','wool','tweed','velvet','silk','denim','leather','cotton','lace','canvas','knit','boucle','corduroy','seersucker','jacquard','felt','ceramic','wood','glass','paper'],
 objects:['vase','chair','lamp','plant','perfume','bag','sunglasses','camera','mug','scissors','button','ribbon','shell','key','book','candle','shoe','hanger','branch','hat','teapot','fan','necklace','clock','mirror'],
 patterns:['stripes','gingham','dots','houndstooth','floral','geometric','terrazzo','waves','herringbone','checker','leaf','scallop','arches','tartan','lattice']
};
const GROUP_OF={};GROUPS.forEach(g=>VOCAB[g].forEach(t=>GROUP_OF[t]=g));

/* vibe prompt: phrase -> tags */
const VIBE_DICT={
 'quiet luxury':['luxurious','minimalist','calm'],'luxury':['luxurious'],'luxe':['luxurious'],'opulent':['luxurious','maximalist'],'old money':['luxurious','preppy','vintage'],
 'cosy':['cosy','warm'],'cozy':['cosy','warm'],'hygge':['cosy','warm','scandinavian'],'warm':['warm'],'soft':['delicate','calm','dreamy'],'gentle':['delicate','calm'],'pastel':['delicate','dreamy','calm'],
 'dreamy':['dreamy'],'ethereal':['dreamy','delicate'],'beach':['coastal','ocean','summer'],'seaside':['coastal','ocean'],'coastal':['coastal','ocean'],'nautical':['coastal','preppy','ocean'],'ocean':['ocean','coastal'],'sea':['ocean','coastal'],
 'summer':['summer','fresh'],'sunny':['summer','warm','fresh'],'holiday':['summer','travel'],'autumn':['autumn','earthy','warm'],'fall':['autumn','earthy'],'harvest':['autumn','earthy'],'winter':['winter','calm'],'spring':['spring','floral','fresh'],'blossom':['spring','floral','romantic'],
 'garden':['garden','botanical','nature'],'botanical':['botanical','nature','leaf'],'plants':['plant','botanical'],'green':['botanical','nature'],'earthy':['earthy','nature'],'natural':['nature','linen','earthy'],'organic':['nature','earthy'],'raw':['earthy','industrial'],
 'minimal':['minimalist','calm'],'minimalist':['minimalist','calm'],'clean':['minimalist','fresh'],'simple':['minimalist'],'bold':['bold','energetic','pop'],'loud':['bold','pop'],'vibrant':['bold','energetic'],'vivid':['bold','energetic'],'punchy':['bold','pop'],
 'playful':['playful'],'fun':['playful'],'quirky':['playful','retro'],'whimsical':['playful','delicate'],'retro':['retro','nostalgic','vintage'],'70s':['retro','nostalgic','warm'],'seventies':['retro','nostalgic','warm'],'groovy':['retro','playful'],
 'vintage':['vintage','nostalgic'],'antique':['vintage'],'heritage':['vintage','preppy'],'nostalgic':['nostalgic','vintage'],'film':['nostalgic','vintage','camera'],'analogue':['nostalgic','retro'],'moody':['moody'],'dark':['moody','luxurious'],'dramatic':['moody','bold'],'noir':['moody','editorial'],
 'romantic':['romantic','delicate'],'love':['romantic'],'wedding':['wedding','romantic','delicate'],'bridal':['wedding','romantic','lace'],'industrial':['industrial','urban'],'concrete':['industrial','urban'],'urban':['urban','modern'],'street':['urban','bold'],'city':['urban','modern'],
 'rustic':['rustic','cosy','wood'],'farmhouse':['rustic','cosy'],'cabin':['rustic','cosy','wood'],'boho':['bohemian','earthy'],'bohemian':['bohemian','earthy'],'festival':['bohemian','playful'],'scandi':['scandinavian','minimalist'],'nordic':['scandinavian','minimalist'],'scandinavian':['scandinavian','minimalist'],
 'japandi':['japandi','calm','minimalist'],'zen':['japandi','calm'],'wabi-sabi':['japandi','earthy'],'art deco':['art-deco','luxurious'],'gatsby':['art-deco','luxurious'],'editorial':['editorial','modern'],'magazine':['editorial'],'fresh':['fresh'],'crisp':['fresh'],'energetic':['energetic'],'lively':['energetic','playful'],
 'tailored':['workwear','editorial'],'workwear':['workwear','canvas'],'travel':['travel'],'picnic':['picnic','gingham'],'calm':['calm'],'serene':['serene','calm'],'modern':['modern'],'tartan':['tartan','autumn','preppy'],'plaid':['tartan','autumn','preppy'],'jacquard':['jacquard','luxurious'],'brocade':['jacquard','luxurious','vintage'],'damask':['jacquard','luxurious','vintage'],'felt':['felt','cosy','wool'],'lattice':['lattice','delicate'],'trellis':['lattice','garden'],'woven':['wool','linen','cotton'],'yarn':['wool','knit'],'knitwear':['knit','wool','cosy'],'tailoring':['workwear','editorial','wool']
};
function parseVibe(text){
  const t=' '+text.toLowerCase().replace(/[^a-z0-9\- ]/g,' ').replace(/\s+/g,' ')+' ';
  const hits=[];const tags={};
  Object.keys(VIBE_DICT).sort((a,b)=>b.length-a.length).forEach(k=>{
    if(t.includes(' '+k+' ')||(k.length>4&&t.includes(' '+k))){ if(hits.some(h=>h.includes(k)))return; hits.push(k);VIBE_DICT[k].forEach(x=>tags[x]=(tags[x]||0)+1)}
  });
  Object.keys(GROUP_OF).forEach(k=>{if(t.includes(' '+k+' ')&&!hits.includes(k)){hits.push(k);tags[k]=(tags[k]||0)+1}});
  const words=t.trim().split(' ').filter(w=>w.length>3);
  const miss=words.filter(w=>!hits.some(h=>h.includes(w)||w.includes(h))&&!['with','that','this','from','like','very','more','ather','feel','vibe','something','light','looks','look'].includes(w)).slice(0,6);
  return {hits,tags,miss};
}

/* disciplines. aff = how strongly a tag characterises the discipline (used to RECOGNISE it and to STEER suggestions);
   lead = the tabs that matter most; copy = tab titles in the discipline's own language; counts = cards per tab. */
const INDUSTRIES={
 fashion:{label:'Fashion',blurb:'Garment fabrics, accessories and styling cues lead.',lead:['fabric','palette','object'],
  focus:{fabric:['silk','tweed','denim','lace','gingham','seer','gabardine','crepe','sequin'],object:['shoe','bag','necklace','glasses','fan','button','gloves','brooch','purse','parasol'],pattern:['houndstooth','herringbone','gingham','tartan','polka','floral','leopard','windowpane'],picture:['fashion','wardrobe','city'],backdrop:['sweep','dusk','paper','gradient'],palette:['aw','ss','capsule','tailor','evening','src']},
  aff:{gloves:.7,brooch:.6,purse:.7,parasol:.6,leopard:.4,windowpane:.4,gabardine:.4,crepe:.4,sequin:.4,silk:.6,wool:.6,tweed:.7,velvet:.6,denim:.6,leather:.7,lace:.6,knit:.4,corduroy:.4,linen:.3,seersucker:.3,felt:.3,jacquard:.4,cotton:.2,canvas:.2,hanger:1,shoe:1,bag:1,sunglasses:.7,button:.6,ribbon:.5,scissors:.5,perfume:.3,editorial:.8,workwear:.7,preppy:.6,vintage:.3,'art-deco':.3,luxurious:.5,romantic:.3,houndstooth:.6,herringbone:.4,gingham:.3,stripes:.3,floral:.3,tartan:.4,autumn:.3,winter:.2,spring:.2,summer:.2,fan:0.5,necklace:0.9,mirror:0.3},
  copy:{fabric:{title:'Garment fabrics',sub:'Pinked-edge swatches to cut and sew, matched to your references.'},palette:{title:'Seasonal palettes',sub:'Strips of 3–4 colours for a collection. Click any colour to edit it.'},object:{title:'Accessories & trims',sub:'Cut-out accessories and trims to layer over your images.'},picture:{title:'Editorial references',sub:'Free-to-use photos related to what is on your board, credited in References.'},pattern:{title:'Prints',sub:'Prints and repeats generated from your board’s own motifs.'},backdrop:{title:'Lookbook backgrounds',sub:'Page backgrounds that sit behind everything. Applies to the page only.'}}},
 fbranding:{label:'Fashion branding',blurb:'Signature palettes, brand patterns and packaging props lead.',lead:['palette','pattern','object'],
  focus:{fabric:['leather','felt','grosgrain','foil','canvas'],object:['perfume','box','ring','mirror'],pattern:['stripes','scallop','arches','lattice','monogram','pinstripe'],picture:['floral','dunes'],backdrop:['kraft','solid','wash','dusk'],palette:['sig','foilacc','packaging','mono','src']},
  aff:{box:.6,ring:.4,monogram:.7,pinstripe:.5,grosgrain:.5,foil:.5,luxurious:.8,delicate:.7,romantic:.6,fresh:.4,calm:.3,minimalist:.6,modern:.7,editorial:.8,'art-deco':.6,pop:.2,perfume:.9,ribbon:.7,bag:.6,hanger:.5,candle:.4,key:.3,sunglasses:.3,book:.3,paper:.7,glass:.5,silk:.5,leather:.4,linen:.3,ceramic:.3,arches:.8,geometric:.8,scallop:.7,leaf:.6,terrazzo:.4,floral:.5,dots:.3,lattice:.5,studio:.6,botanical:.6,spring:.2,lace:.5,necklace:0.6,mirror:0.4,fan:0.3,clock:0.2},
  copy:{fabric:{title:'Brand textures',sub:'Swatches that could become a label’s signature material: leather tags, ribbons, foil, tote canvas.'},palette:{title:'Signature palettes',sub:'Strips of 3–4 colours for a brand system. Click any colour to edit it.'},object:{title:'Packaging & props',sub:'Cut-out scent bottles, gift boxes and signet pieces for campaign layouts.'},picture:{title:'Campaign imagery',sub:'Free-to-use photos related to what is on your board, credited in References.'},pattern:{title:'Brand patterns & motifs',sub:'Repeats that could become a label’s monogram, lining or tissue print.'},backdrop:{title:'Lookbook & deck backgrounds',sub:'Page backgrounds that sit behind everything. Applies to the page only.'}}},
 textiles:{label:'Textiles',blurb:'Weaves, fibres, repeats and colourways lead.',lead:['fabric','pattern','palette'],
  focus:{fabric:['jacquard','knit','cord','waffle','terry','ticking','herring'],object:['scissors','thimble','shuttle','pillow','sewingbox','pincushion','frame'],pattern:['ikat','paisley','argyle','shibori','leaf','blockprint'],picture:['weave','textile','forest'],backdrop:['weave','linen','paper','wash'],palette:['colourway','dye','warp','ana','src']},
  aff:{thimble:.8,shuttle:.8,pillow:.7,sewingbox:.7,pincushion:.8,frame:.5,ikat:.8,paisley:.6,argyle:.6,shibori:.7,blockprint:.6,waffle:.6,terry:.5,ticking:.6,herring:.5,linen:.7,wool:.7,tweed:.7,velvet:.6,silk:.7,denim:.6,cotton:.7,lace:.6,canvas:.6,knit:.8,boucle:.7,corduroy:.7,seersucker:.7,jacquard:.9,felt:.9,leather:.2,stripes:.5,gingham:.9,dots:.5,houndstooth:.9,floral:.6,geometric:.4,terrazzo:.3,waves:.3,herringbone:.9,checker:.5,leaf:.4,scallop:.4,arches:.2,tartan:.9,lattice:.8,bohemian:.4,vintage:.3,retro:.3,earthy:.4,warm:.3,botanical:.3,garden:.3,nature:.3,autumn:.2,button:.3,scissors:.4,ribbon:.3,branch:.3,necklace:0.1},
  copy:{fabric:{title:'Weaves & fibres',sub:'Pinked-edge swatches of weaves and fibres to build a collection around.'},palette:{title:'Colourways',sub:'Strips of 3–4 colours as colourway options. Click any colour to edit it.'},object:{title:'Tools & trimmings',sub:'Thimbles, pincushions and weaving tools for your process board. Add one and it can become a repeat in Patterns.'},picture:{title:'Inspiration',sub:'Free-to-use photos related to what is on your board, credited in References.'},pattern:{title:'Repeats & motifs',sub:'Generated repeats. Export gives you a seamless tile of each.'},backdrop:{title:'Presentation grounds',sub:'Neutral grounds to show swatches on. Applies to the page only.'}}},
 interiors:{label:'Interior design',blurb:'Furnishings, finishes and room cues lead.',lead:['object','fabric','palette'],
  focus:{fabric:['boucle','velvet','linen','hopsack','hessian'],object:['chair','lamp','vase','candle','clock','teapot','mug','stool','table'],pattern:['geometric','terrazzo','waves','damask','ogee','quatrefoil'],picture:['window','studio','sea'],backdrop:['plaster','linen','gradient','solid'],palette:['paint','earth','wall','neu','soft','src']},
  aff:{stool:.8,table:.8,damask:.5,ogee:.4,quatrefoil:.4,hopsack:.5,hessian:.5,chair:1,lamp:1,vase:.9,plant:.8,candle:.7,mug:.5,book:.4,wood:.8,ceramic:.8,boucle:.8,linen:.6,glass:.4,velvet:.3,canvas:.2,leather:.3,wool:.3,scandinavian:.9,japandi:1,minimalist:.5,rustic:.6,industrial:.4,bohemian:.4,coastal:.5,modern:.4,vintage:.3,'art-deco':.3,cosy:.7,calm:.4,warm:.4,serene:.3,stripes:.3,herringbone:.3,arches:.4,terrazzo:.5,waves:.2,nature:.3,garden:.3,teapot:0.6,clock:0.6,mirror:0.6},
  copy:{fabric:{title:'Upholstery & drapery',sub:'Pinked-edge swatches for sofas, curtains and cushions.'},palette:{title:'Paint & palette',sub:'Strips of 3–4 colours for a room scheme. Click any colour to edit it.'},object:{title:'Furniture & décor',sub:'Cut-out furniture and objects to layer over your room images.'},picture:{title:'Rooms & light',sub:'Free-to-use photos related to what is on your board, credited in References.'},pattern:{title:'Wallpaper & rugs',sub:'Repeats for walls, rugs and soft furnishings.'},backdrop:{title:'Wall finishes',sub:'Page backgrounds that sit behind everything. Applies to the page only.'}}},
 comms:{label:'Communication design',blurb:'Campaign colour, imagery and graphic patterns lead.',lead:['palette','picture','pattern'],
  focus:{fabric:['kraft','paper','board','news'],object:['typewriter','camera','telephone','horn','bell','inkwell','globe','book','key'],pattern:['checker','halftone','memphis','sunburst','blocks','zigzag'],picture:['abstract','poster','city'],backdrop:['halftone','grid','dots'],palette:['campaign','pop','duotone','riso','tri','src']},
  aff:{typewriter:.8,telephone:.7,horn:.6,bell:.4,inkwell:.6,globe:.6,halftone:.5,memphis:.6,sunburst:.4,blocks:.5,zigzag:.4,kraft:.4,board:.4,newsprint:.4,bold:.7,energetic:.8,playful:.6,fresh:.3,nostalgic:.2,pop:.9,editorial:.8,modern:.6,retro:.5,maximalist:.5,industrial:.3,camera:.8,book:.6,key:.3,scissors:.5,sunglasses:.4,button:.2,geometric:.6,checker:.8,dots:.5,stripes:.3,terrazzo:.4,urban:.8,travel:.5,studio:.2,paper:.6,glass:.3,denim:.2},
  copy:{fabric:{title:'Print stocks & textures',sub:'Paper, board and kraft swatches for print finishes, packaging and set dressing.'},palette:{title:'Campaign palettes',sub:'Strips of 3–4 colours for a campaign or editorial system. Click any colour to edit it.'},object:{title:'Props & icons',sub:'Cut-out cameras, typewriters, globes and horns to layer into layouts.'},picture:{title:'Imagery',sub:'Free-to-use photos related to what is on your board, credited in References.'},pattern:{title:'Graphic patterns',sub:'Repeats for backgrounds, packaging and social tiles.'},backdrop:{title:'Page backgrounds',sub:'Page backgrounds that sit behind everything. Applies to the page only.'}}},
 general:{label:'General creative',hidden:true,blurb:'Balanced suggestions across all categories.',lead:[],aff:{}}
};
const DISCIPLINES=['fashion','fbranding','textiles','interiors','comms'];

/* ---------- catalogs ---------- */
const FABRICS=[
 {id:'linen',name:'linen',tags:['linen','calm','minimalist','coastal','scandinavian','summer','earthy']},
 {id:'tweed',name:'tweed',tags:['tweed','wool','autumn','rustic','vintage','cosy','workwear']},
 {id:'denim',name:'denim',tags:['denim','cotton','urban','workwear','retro']},
 {id:'velvet',name:'velvet',tags:['velvet','luxurious','moody','romantic','art-deco']},
 {id:'silk',name:'silk satin',tags:['silk','luxurious','romantic','dreamy','delicate','editorial']},
 {id:'boucle',name:'bouclé',tags:['boucle','cosy','modern','scandinavian','minimalist','warm']},
 {id:'knit',name:'rib knit',tags:['knit','wool','cosy','winter','autumn','warm']},
 {id:'cord',name:'corduroy',tags:['corduroy','vintage','retro','autumn','nostalgic']},
 {id:'canvas',name:'canvas',tags:['canvas','workwear','industrial','rustic','travel']},
 {id:'lace',name:'lace',tags:['lace','romantic','delicate','vintage','wedding']},
 {id:'leather',name:'leather',tags:['leather','moody','industrial','luxurious','urban']},
 {id:'gingham',name:'gingham cotton',tags:['gingham','cotton','playful','summer','retro','picnic']},
 {id:'seer',name:'seersucker',tags:['seersucker','summer','coastal','fresh','preppy','cotton']},
 {id:'jacquard',name:'jacquard',tags:['jacquard','luxurious','vintage','art-deco','romantic']},
 {id:'felt',name:'wool felt',tags:['felt','wool','cosy','winter','workwear']},
 {id:'gabardine',name:'gabardine',tags:['gabardine','cotton','workwear','preppy','urban','editorial']},
 {id:'crepe',name:'crêpe',tags:['crepe','delicate','romantic','dreamy','editorial','summer']},
 {id:'sequin',name:'sequin cloth',tags:['sequin','luxurious','bold','pop','editorial']},
 {id:'hopsack',name:'hopsack',tags:['hopsack','wool','rustic','scandinavian','modern','earthy']},
 {id:'hessian',name:'hessian',tags:['hessian','rustic','earthy','industrial','coastal']},
 {id:'waffle',name:'waffle weave',tags:['waffle','cotton','cosy','summer','coastal','calm']},
 {id:'terry',name:'terry loop',tags:['terry','cotton','cosy','retro','summer']},
 {id:'ticking',name:'ticking stripe',tags:['ticking','stripes','cotton','workwear','vintage','preppy']},
 {id:'herring',name:'herringbone wool',tags:['herringbone','wool','tweed','rustic','editorial','autumn']},
 {id:'grosgrain',name:'grosgrain ribbon',tags:['grosgrain','ribbon','delicate','luxurious','editorial']},
 {id:'foil',name:'metallic foil',tags:['foil','luxurious','bold','modern','art-deco','pop'],fixed:'#C9A24B',metals:[['Gold','#C9A24B'],['Silver','#B9BDC4'],['Rose-gold','#C98F7F'],['Copper','#B8734A']]},
 {id:'kraft',name:'kraft paper',tags:['kraft','paper','earthy','rustic','minimalist'],fixed:'#B58B5E'},
 {id:'paper',name:'uncoated paper',tags:['paper','minimalist','calm','editorial','modern'],fixed:'#E9E3D6'},
 {id:'board',name:'corrugated board',tags:['board','paper','industrial','rustic','urban'],fixed:'#B79468'},
 {id:'news',name:'newsprint',tags:['paper','editorial','retro','nostalgic','industrial'],fixed:'#CFCBC3'}
];
const OBJECTS=[
 {id:'vase',name:'Ceramic vase',tags:['vase','ceramic','calm','minimalist','scandinavian','japandi','studio']},
 {id:'chair',name:'Lounge chair',tags:['chair','wood','cosy','modern','scandinavian']},
 {id:'lamp',name:'Table lamp',tags:['lamp','warm','cosy','vintage','art-deco']},
 {id:'plant',name:'Potted plant',tags:['plant','botanical','nature','fresh','garden','calm']},
 {id:'perfume',name:'Perfume bottle',tags:['perfume','glass','luxurious','delicate','romantic']},
 {id:'bag',name:'Handbag',tags:['bag','leather','luxurious','editorial','urban']},
 {id:'sunglasses',name:'Sunglasses',tags:['sunglasses','summer','bold','retro','travel']},
 {id:'camera',name:'Film camera',tags:['camera','retro','nostalgic','urban','editorial','travel']},
 {id:'mug',name:'Coffee mug',tags:['mug','ceramic','cosy','warm','autumn']},
 {id:'scissors',name:'Scissors',tags:['scissors','studio','editorial','playful']},
 {id:'button',name:'Button',tags:['button','vintage','playful','retro','workwear']},
 {id:'ribbon',name:'Ribbon bow',tags:['ribbon','romantic','delicate','wedding','playful']},
 {id:'shell',name:'Scallop shell',tags:['shell','coastal','ocean','summer','calm']},
 {id:'key',name:'Brass key',tags:['key','vintage','industrial','nostalgic']},
 {id:'book',name:'Stacked books',tags:['book','paper','editorial','calm','vintage']},
 {id:'candle',name:'Candle',tags:['candle','cosy','warm','calm','wedding']},
 {id:'shoe',name:'Heeled shoe',tags:['shoe','leather','editorial','luxurious']},
 {id:'hanger',name:'Hanger',tags:['hanger','editorial','minimalist','luxurious','workwear']},
 {id:'branch',name:'Leaf branch',tags:['branch','botanical','nature','minimalist','autumn']},
 {id:'glasses',name:'Round spectacles',tags:['sunglasses','retro','vintage','editorial','travel']},
 {id:'teapot',name:'Teapot',tags:['teapot','ceramic','cosy','vintage','warm']},
 {id:'fan',name:'Folding fan',tags:['fan','vintage','romantic','delicate','editorial']},
 {id:'necklace',name:'Necklace',tags:['necklace','luxurious','delicate','editorial','romantic']},
 {id:'clock',name:'Mantel clock',tags:['clock','vintage','art-deco','luxurious']},
 {id:'mirror',name:'Hand mirror',tags:['mirror','vintage','art-deco','luxurious','delicate']},
 {id:'typewriter',name:'Typewriter',tags:['typewriter','vintage','editorial','paper','nostalgic','retro']},
 {id:'telephone',name:'Telephone',tags:['telephone','vintage','industrial','nostalgic','retro']},
 {id:'horn',name:'Horn',tags:['horn','bold','energetic','vintage','retro']},
 {id:'bell',name:'Hand bell',tags:['bell','vintage','nostalgic','art-deco']},
 {id:'inkwell',name:'Inkwell',tags:['inkwell','paper','vintage','editorial','glass']},
 {id:'globe',name:'Globe',tags:['globe','travel','vintage','editorial','nostalgic']},
 {id:'box',name:'Gift box',tags:['box','luxurious','art-deco','delicate','vintage']},
 {id:'ring',name:'Signet ring',tags:['ring','luxurious','vintage','editorial','art-deco']},
 {id:'thimble',name:'Thimble',tags:['thimble','vintage','delicate','workwear','playful']},
 {id:'shuttle',name:'Weaving shuttle',tags:['shuttle','wool','workwear','vintage','rustic']},
 {id:'pillow',name:'Lace pillow',tags:['pillow','lace','delicate','vintage','romantic']},
 {id:'sewingbox',name:'Sewing box',tags:['sewingbox','vintage','delicate','art-deco','romantic']},
 {id:'pincushion',name:'Pincushion',tags:['pincushion','vintage','delicate','romantic','playful']},
 {id:'frame',name:'Embroidery frame',tags:['frame','vintage','workwear','wood','rustic']},
 {id:'gloves',name:'Gloves',tags:['gloves','vintage','leather','editorial','luxurious']},
 {id:'brooch',name:'Brooch',tags:['brooch','luxurious','vintage','delicate','art-deco']},
 {id:'purse',name:'Purse',tags:['purse','vintage','delicate','romantic','luxurious']},
 {id:'parasol',name:'Parasol',tags:['parasol','summer','romantic','delicate','vintage']},
 {id:'stool',name:'Stool',tags:['stool','wood','modern','minimalist','japandi']},
 {id:'table',name:'Side table',tags:['table','wood','vintage','art-deco','modern']}
];
const PATTERNS=[
 {id:'stripes',name:'Stripes',tags:['stripes','coastal','preppy','summer','fresh']},
 {id:'gingham',name:'Gingham',tags:['gingham','playful','summer','retro','picnic']},
 {id:'polka',name:'Polka dots',tags:['dots','playful','retro','pop','vintage']},
 {id:'houndstooth',name:'Houndstooth',tags:['houndstooth','wool','autumn','editorial','vintage']},
 {id:'floral',name:'Ditsy floral',tags:['floral','romantic','garden','spring','vintage','wedding']},
 {id:'geometric',name:'Diamond geometric',tags:['geometric','modern','art-deco','bold','editorial']},
 {id:'terrazzo',name:'Terrazzo',tags:['terrazzo','modern','playful','studio','ceramic']},
 {id:'waves',name:'Soft waves',tags:['waves','ocean','coastal','calm','dreamy']},
 {id:'herringbone',name:'Chevron weave',tags:['herringbone','wool','tweed','rustic','editorial']},
 {id:'checker',name:'Checkerboard',tags:['checker','retro','urban','bold','pop']},
 {id:'leaf',name:'Leaf repeat',tags:['leaf','botanical','nature','fresh','garden']},
 {id:'scallop',name:'Scallop',tags:['scallop','coastal','art-deco','romantic','shell']},
 {id:'arches',name:'Arches',tags:['arches','modern','minimalist','art-deco','studio']},
 {id:'tartan',name:'Tartan',tags:['tartan','wool','autumn','preppy','vintage','rustic']},
 {id:'lattice',name:'Lattice',tags:['lattice','art-deco','vintage','garden','delicate']},
 {id:'halftone',name:'Halftone dots',tags:['halftone','dots','pop','retro','bold','editorial']},
 {id:'memphis',name:'Memphis shapes',tags:['memphis','pop','playful','bold','retro','maximalist']},
 {id:'sunburst',name:'Sunburst',tags:['sunburst','retro','bold','energetic','pop']},
 {id:'blocks',name:'Bauhaus blocks',tags:['blocks','geometric','modern','bold','editorial']},
 {id:'zigzag',name:'Zigzag',tags:['zigzag','bold','energetic','retro','pop']},
 {id:'monogram',name:'Monogram rings',tags:['monogram','luxurious','art-deco','editorial','delicate']},
 {id:'pinstripe',name:'Pinstripe',tags:['pinstripe','editorial','minimalist','modern','luxurious']},
 {id:'ikat',name:'Ikat diamonds',tags:['ikat','bohemian','earthy','vintage','travel']},
 {id:'paisley',name:'Paisley',tags:['paisley','bohemian','vintage','romantic','retro']},
 {id:'argyle',name:'Argyle',tags:['argyle','preppy','knit','vintage','autumn']},
 {id:'shibori',name:'Shibori rings',tags:['shibori','bohemian','earthy','coastal','calm']},
 {id:'blockprint',name:'Block print',tags:['blockprint','floral','bohemian','vintage','garden']},
 {id:'damask',name:'Damask',tags:['damask','luxurious','vintage','art-deco','romantic']},
 {id:'ogee',name:'Ogee trellis',tags:['ogee','vintage','art-deco','modern','luxurious']},
 {id:'quatrefoil',name:'Quatrefoil',tags:['quatrefoil','modern','art-deco','calm','coastal']},
 {id:'leopard',name:'Leopard spots',tags:['leopard','bold','editorial','luxurious','retro']},
 {id:'windowpane',name:'Windowpane check',tags:['windowpane','workwear','preppy','editorial','wool']}
];
const BG_KINDS=[
 {id:'paper',name:'Warm paper',tags:['minimalist','calm','vintage','editorial','paper']},
 {id:'linen',name:'Woven linen',tags:['linen','calm','cosy','scandinavian']},
 {id:'wash',name:'Soft watercolour wash',tags:['dreamy','romantic','delicate','calm']},
 {id:'gradient',name:'Gradient haze',tags:['dreamy','modern','fresh','summer']},
 {id:'solid',name:'Flat tone',tags:['minimalist','modern','editorial']},
 {id:'grid',name:'Blueprint grid',tags:['industrial','modern','studio','geometric']},
 {id:'dots',name:'Dot grid',tags:['playful','pop','retro','dots']},
 {id:'dusk',name:'Moody dusk',tags:['moody','luxurious','art-deco','velvet']},
 {id:'plaster',name:'Limewash plaster',tags:['calm','earthy','rustic','japandi','warm']},
 {id:'kraft',name:'Kraft paper',tags:['earthy','rustic','minimalist','paper','industrial']},
 {id:'halftone',name:'Halftone fade',tags:['pop','retro','bold','dots','editorial']},
 {id:'weave',name:'Fine weave',tags:['linen','earthy','calm','vintage','cotton']},
 {id:'sweep',name:'Studio sweep',tags:['editorial','minimalist','modern','luxurious']}
];
const baseHue=c=>toHSL(c.slice().sort((p,q)=>toHSL(q)[1]-toHSL(p)[1])[0])[0];
const hueOr=(x,H)=>{const[h,sa]=toHSL(x);return sa>.08?h:H};
const PAL_RECIPES=[
 {id:'src',name:'From your images',tags:[],boost:5,f:c=>c.slice(0,4)},
 {id:'soft',name:'Softened',tags:['calm','delicate','dreamy'],f:c=>c.slice(0,4).map(x=>adj(x,0,-.12,.14))},
 {id:'deep',name:'Deepened',tags:['moody','luxurious','autumn'],f:c=>c.slice(0,4).map(x=>adj(x,0,.02,-.16))},
 {id:'ana',name:'Analogous glow',tags:['dreamy','romantic','warm'],f:c=>{const x=c[0];return[adj(x,-28,0,.05),x,adj(x,28,.05,0),adj(x,50,0,-.1)]}},
 {id:'comp',name:'Complement accent',tags:['bold','playful','modern'],f:c=>[c[0],c[1],adj(c[0],180,0,0),adj(c[0],0,-.6,.38)]},
 {id:'tri',name:'Triad play',tags:['playful','pop','energetic'],f:c=>[c[0],adj(c[0],120),adj(c[0],240),adj(c[0],0,-.7,.4)]},
 {id:'mono',name:'Tonal ladder',tags:['minimalist','editorial','calm'],f:c=>{const[h,s]=toHSL(c[0]);return[.22,.42,.62,.84].map(l=>hsl(h,Math.min(.7,s+.05),l))}},
 {id:'neu',name:'Grounded neutrals',tags:['minimalist','calm','scandinavian','linen'],f:c=>{const h=isWarm(c)?34:210;return[hsl(h,.18,.9),hsl(h,.14,.72),hsl(h,.12,.45),c[0]]}},
 {id:'aw',name:'Autumn / winter',tags:['autumn','winter','moody','cosy'],f:c=>{const H=baseHue(c);return c.slice(0,4).map((x,i)=>{const[,sa]=toHSL(x);return hsl(hueOr(x,H)+(i%2?10:-4),clamp(sa+.06,.22,.55),[.27,.37,.47,.62][i])})}},
 {id:'ss',name:'Spring / summer',tags:['summer','spring','fresh'],f:c=>{const H=baseHue(c);return c.slice(0,4).map((x,i)=>{const[,sa]=toHSL(x);return hsl(hueOr(x,H)-6,clamp(sa+.14,.32,.7),[.9,.8,.72,.64][i])})}},
 {id:'capsule',name:'Capsule neutrals + accent',tags:[],f:c=>{const h=isWarm(c)?30:215,t=c.slice().sort((p,q)=>toHSL(q)[1]-toHSL(p)[1])[0],[ah,as]=toHSL(t);return[hsl(h,.1,.92),hsl(h,.1,.62),hsl(h,.12,.26),hsl(ah,Math.max(.5,as),.5)]}},
 {id:'sig',name:'Signature + accent',tags:['luxurious','minimalist'],f:c=>{const H=baseHue(c),s0=Math.max(.35,toHSL(c.slice().sort((p,q)=>toHSL(q)[1]-toHSL(p)[1])[0])[1]);return[hsl(H,s0,.3),hsl(H,s0,.5),hsl(H,Math.min(.5,s0),.86),hsl(H+180,Math.max(.5,s0+.1),.5)]}},
 {id:'colourway',name:'Colourway',tags:['earthy','warm'],f:c=>{const H=baseHue(c),s0=clamp(toHSL(c[0])[1]+.12,.28,.65);return[hsl(H-14,s0,.42),hsl(H,s0,.52),hsl(H+16,s0-.05,.62),hsl(hueOr(c[1]||c[0],H),clamp(s0-.1,.2,.5),.74)]}},
 {id:'dye',name:'Natural dyes',tags:['earthy','botanical','autumn'],f:c=>{const H=baseHue(c);return c.slice(0,4).map(x=>{const[,sa,l]=toHSL(x);return hsl(hueOr(x,H),clamp(sa*.9+.14,.25,.5),clamp(l,.32,.62))})}},
 {id:'paint',name:'Paint card',tags:['calm','cosy','scandinavian'],f:c=>{const H=baseHue(c),h1=hueOr(c[1]||c[0],H);return[hsl(H,.2,.88),hsl(h1,.16,.76),hsl(H,.26,.38),'#F4F2EE']}},
 {id:'campaign',name:'High contrast',tags:['bold','energetic','editorial'],f:c=>{const sat=c.slice().sort((p,q)=>toHSL(q)[1]-toHSL(p)[1]),h=toHSL(sat[0])[0],s0=toHSL(sat[0])[1];return['#14151A',hsl(h,Math.max(.6,s0+.3),.5),hsl(h+180,Math.max(.55,s0+.25),.55),'#F7F5F0']}},
 {id:'pop',name:'Punchy',tags:['bold','playful','pop'],f:c=>c.slice(0,4).map(x=>{const[h,sa,l]=toHSL(x);return hsl(h,Math.max(.5,sa+.3),Math.min(.65,Math.max(.38,l)))})},
 {id:'tailor',name:'Tailoring set',tags:['workwear','preppy','editorial'],f:c=>{const H=baseHue(c);return[hsl(222,.36,.2),hsl(32,.4,.55),hsl(42,.3,.9),hsl(H,.42,.3)]}},
 {id:'evening',name:'Evening',tags:['luxurious','moody','romantic'],f:c=>{const H=baseHue(c);return[hsl(H,.5,.16),hsl(H,.45,.32),hsl(H+12,.25,.82),hsl(44,.55,.55)]}},
 {id:'foilacc',name:'Ink, cream + foil',tags:['luxurious','minimalist','art-deco'],f:c=>{const H=baseHue(c);return[hsl(H,.3,.14),hsl(40,.22,.93),hsl(44,.6,.55),hsl(H,.42,.5)]}},
 {id:'packaging',name:'Packaging trio',tags:['earthy','minimalist','paper'],f:c=>{const H=baseHue(c);return[hsl(30,.32,.62),hsl(40,.2,.94),hsl(H,.5,.4),hsl(H,.15,.12)]}},
 {id:'warp',name:'Warp and weft',tags:['earthy','cosy','vintage'],f:c=>{const H=baseHue(c),s=clamp(toHSL(c[0])[1]+.1,.25,.6);return[hsl(H-10,s,.34),hsl(H+10,s,.5),hsl(H-4,s*.6,.7),hsl(H+32,s*.7,.4)]}},
 {id:'earth',name:'Earth tones',tags:['earthy','rustic','warm'],f:c=>{const h=isWarm(c)?24:92;return[hsl(h,.3,.8),hsl(h+10,.28,.54),hsl(h-6,.3,.32),hsl(h+110,.16,.42)]}},
 {id:'wall',name:'Wall, trim + accent',tags:['calm','scandinavian','modern'],f:c=>{const H=baseHue(c);return[hsl(H,.14,.92),hsl(H,.2,.68),hsl(H,.24,.4),hsl(H+160,.32,.5)]}},
 {id:'duotone',name:'Duotone',tags:['bold','editorial','modern'],f:c=>{const h=toHSL(c.slice().sort((p,q)=>toHSL(q)[1]-toHSL(p)[1])[0])[0];return[hsl(h,.8,.16),hsl(h,.78,.42),hsl(h+165,.85,.56),hsl(h+165,.9,.9)]}},
 {id:'riso',name:'Riso inks',tags:['pop','playful','bold'],f:c=>{const H=baseHue(c);return[hsl(H,.95,.6),hsl(H+120,.9,.45),hsl(H+62,.95,.55),hsl(40,.2,.94)]}}
];

/* scene metadata: stand-ins for photographic references */
const SCENES={
 dunes:{t:'Dunes',o:'l',mood:['calm','dreamy','warm'],style:['minimalist','bohemian'],themes:['desert','nature','travel'],materials:['linen','cotton'],objects:[],patterns:['waves']},
 sea:{t:'Shoreline',o:'l',mood:['serene','fresh','calm'],style:['coastal','minimalist'],themes:['ocean','summer','travel'],materials:['linen','seersucker','glass'],objects:['shell','sunglasses'],patterns:['waves','stripes']},
 window:{t:'Interior',o:'p',mood:['calm','cosy','serene'],style:['scandinavian','japandi','minimalist','modern'],themes:['studio'],materials:['linen','wood'],objects:['chair','lamp','plant','vase'],patterns:['stripes']},
 forest:{t:'Forest',o:'p',mood:['earthy','moody','serene'],style:['rustic','bohemian'],themes:['nature','botanical','autumn'],materials:['wood','wool','tweed'],objects:['branch','plant','book'],patterns:['leaf']},
 city:{t:'City',o:'l',mood:['energetic','bold','moody'],style:['modern','industrial','editorial'],themes:['urban','travel'],materials:['denim','leather','glass'],objects:['camera','key','sunglasses'],patterns:['geometric','checker']},
 floral:{t:'Flowers',o:'s',mood:['romantic','delicate','dreamy'],style:['vintage','bohemian'],themes:['garden','spring','wedding'],materials:['silk','lace','cotton'],objects:['ribbon','vase','perfume'],patterns:['floral','dots']},
 studio:{t:'Still life',o:'s',mood:['calm','fresh','delicate'],style:['minimalist','modern','editorial','scandinavian'],themes:['studio','garden'],materials:['ceramic','glass','paper'],objects:['vase','candle','mug','book'],patterns:['floral']},
 abstract:{t:'Colour and graffiti',o:'l',mood:['bold','playful','energetic'],style:['pop','maximalist','retro'],themes:['urban','studio'],materials:['paper','canvas'],objects:['scissors','button'],patterns:['geometric','dots']},
 textile:{t:'Draped fabric',o:'p',mood:['luxurious','romantic','delicate'],style:['editorial','art-deco'],themes:['studio'],materials:['silk','linen','cotton'],objects:['ribbon','button','scissors'],patterns:['herringbone']},
 wardrobe:{t:'Clothing rail',o:'l',mood:['warm','calm'],style:['editorial','workwear','minimalist'],themes:['studio'],materials:['cotton','linen','wool','denim'],objects:['hanger','plant'],patterns:['stripes']},
 weave:{t:'Woven textiles',o:'s',mood:['warm','earthy'],style:['bohemian','vintage','workwear'],themes:['studio'],materials:['wool','linen','cotton','knit','velvet'],objects:[],patterns:['stripes','checker','gingham','tartan','herringbone']},
 fashion:{t:'Fashion',o:'l',mood:['luxurious','warm','delicate'],style:['editorial','preppy','workwear'],themes:['travel','studio','summer'],materials:['leather','cotton','denim','silk'],objects:['bag','sunglasses','perfume','shoe','hanger'],patterns:['stripes']},
 poster:{t:'Posters',o:'l',mood:['bold','nostalgic','energetic'],style:['editorial','retro','pop'],themes:['urban','studio'],materials:['paper'],objects:['book'],patterns:['checker','geometric']}
};
SCENES.__tags=id=>[...SCENES[id].mood,...SCENES[id].style,...SCENES[id].themes,...SCENES[id].materials,...SCENES[id].objects,...SCENES[id].patterns];
const SCENE_IDS=Object.keys(SCENES).filter(k=>!k.startsWith('__')); /* legacy drawn scenes are only those with a drawing function (see SC) */
const DIMS={l:[400,300],p:[300,400],s:[360,360]};

/* ---------- procedural renderers (return SVG strings) ---------- */
const svgURI=s=>'data:image/svg+xml;utf8,'+encodeURIComponent(s);
const NS='xmlns="http://www.w3.org/2000/svg"';
const grain=(U,W,H,a=.3)=>`<filter id="${U}g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0"/></filter><radialGradient id="${U}v" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient><rect width="${W}" height="${H}" filter="url(#${U}g)" opacity="${a}"/><rect width="${W}" height="${H}" fill="url(#${U}v)"/>`;
const lg=(U,id,a,b,v=1)=>`<linearGradient id="${U}${id}" x1="0" y1="0" x2="${v?0:1}" y2="${v?1:0}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
const blur=(U,id,n)=>`<filter id="${U}${id}" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${n}"/></filter>`;
const SC={
 dunes:(p,r,W,H,U)=>{const d=(y,a,c)=>`<path d="M0 ${H*y} Q${W*.25} ${H*(y-a)} ${W*.55} ${H*(y+.03)} T${W} ${H*(y-.02)} V${H} H0Z" fill="${c}"/>`;return`<defs>${lg(U,'s',p[0],p[1])}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/><circle cx="${W*(.5+r()*.3)}" cy="${H*.3}" r="${H*.11}" fill="#fff" opacity=".55"/>${d(.56,.12,p[2])}${d(.68,.1,p[3])}${d(.82,.08,p[4])}`},
 sea:(p,r,W,H,U)=>{let w='';for(let i=0;i<9;i++){const y=H*(.58+i*.04);w+=`<path d="M0 ${y} q${W*.1} -${4+i} ${W*.2} 0 t${W*.2} 0 t${W*.2} 0 t${W*.2} 0 t${W*.2} 0" stroke="#fff" stroke-opacity="${.45-i*.03}" stroke-width="${1+i*.2}" fill="none"/>`}return`<defs>${lg(U,'s',p[0],p[1])}${lg(U,'w',p[2],p[3])}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/><circle cx="${W*.7}" cy="${H*.38}" r="${H*.07}" fill="#fff" opacity=".7"/><rect y="${H*.55}" width="${W}" height="${H*.45}" fill="url(#${U}w)"/>${w}<path d="M0 ${H*.9} Q${W*.4} ${H*.8} ${W} ${H*.88} V${H} H0Z" fill="${p[4]}"/>`},
 window:(p,r,W,H,U)=>`<defs>${lg(U,'l',p[1],'#ffffff')}${blur(U,'b',3)}</defs><rect width="${W}" height="${H}" fill="${p[0]}"/><rect y="${H*.72}" width="${W}" height="${H*.28}" fill="${p[2]}" opacity=".35"/><rect x="${W*.28}" y="${H*.1}" width="${W*.44}" height="${H*.5}" fill="url(#${U}l)"/><path d="M${W*.28} ${H*.1}h${W*.44}v${H*.5}h-${W*.44}zM${W*.5} ${H*.1}v${H*.5}M${W*.28} ${H*.35}h${W*.44}" stroke="#fff" stroke-width="5" fill="none"/><polygon points="${W*.28},${H*.6} ${W*.72},${H*.6} ${W*.98},${H} ${W*.02},${H}" fill="#fff" opacity=".2" filter="url(#${U}b)"/><path d="M${W*.1} ${H*.78}h${W*.14}l-${W*.02} ${H*.15}h-${W*.1}z" fill="${p[3]}"/><g fill="${p[4]}"><ellipse cx="${W*.14}" cy="${H*.68}" rx="${W*.035}" ry="${H*.09}" transform="rotate(-25 ${W*.14} ${H*.68})"/><ellipse cx="${W*.2}" cy="${H*.66}" rx="${W*.035}" ry="${H*.1}" transform="rotate(20 ${W*.2} ${H*.66})"/><ellipse cx="${W*.17}" cy="${H*.64}" rx="${W*.03}" ry="${H*.1}"/></g><rect x="${W*.74}" y="${H*.8}" width="${W*.12}" height="${H*.1}" rx="6" fill="${p[2]}"/>`,
 forest:(p,r,W,H,U)=>{let t='';for(let i=0;i<16;i++){const x=r()*W,w=6+r()*18;t+=`<rect x="${x}" y="0" width="${w}" height="${H}" fill="${i%3?p[2]:p[3]}" opacity="${.5+r()*.5}" ${i%2?`filter="url(#${U}b)"`:''}/>`}let f='';for(let i=0;i<22;i++)f+=`<circle cx="${r()*W}" cy="${r()*H*.5}" r="${14+r()*34}" fill="${p[4]}" opacity="${.25+r()*.4}" filter="url(#${U}b2)"/>`;return`<defs>${lg(U,'s',p[0],p[1])}${blur(U,'b',1.5)}${blur(U,'b2',7)}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/>${t}${f}<polygon points="${W*.3},0 ${W*.5},0 ${W*.75},${H} ${W*.4},${H}" fill="#fff" opacity=".12" filter="url(#${U}b2)"/>`},
 city:(p,r,W,H,U)=>{let b='';let x=-10;while(x<W){const w=24+r()*40,h=H*(.25+r()*.5);const c=pick([p[2],p[3],p[4]],r);b+=`<rect x="${x}" y="${H-h}" width="${w}" height="${h}" fill="${c}"/>`;for(let wy=H-h+8;wy<H-6;wy+=11)for(let wx=x+5;wx<x+w-6;wx+=9)if(r()>.55)b+=`<rect x="${wx}" y="${wy}" width="4" height="6" fill="${p[1]}" opacity=".9"/>`;x+=w+2}return`<defs>${lg(U,'s',p[0],p[1])}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/><circle cx="${W*.25}" cy="${H*.3}" r="${H*.08}" fill="#fff" opacity=".6"/>${b}`},
 floral:(p,r,W,H,U)=>{let f='';for(let i=0;i<26;i++){const x=r()*W,y=r()*H,s=10+r()*38,c=p[1+Math.floor(r()*4)];f+=`<circle cx="${x}" cy="${y}" r="${s}" fill="${c}" opacity="${.35+r()*.5}" filter="url(#${U}b${i%3})"/>`}let st='';for(let i=0;i<5;i++)st+=`<path d="M${W*(.1+i*.2)} ${H} q${r()*40-20} -${H*.4} ${r()*60-30} -${H*.7}" stroke="${p[4]}" stroke-width="3" fill="none" opacity=".6"/>`;return`<defs>${blur(U,'b0',1)}${blur(U,'b1',4)}${blur(U,'b2',9)}</defs><rect width="${W}" height="${H}" fill="${p[0]}"/>${st}${f}`},
 studio:(p,r,W,H,U)=>`<defs>${lg(U,'s',p[0],p[1])}<radialGradient id="${U}o" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="${p[3]}"/></radialGradient>${blur(U,'b',6)}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/><rect y="${H*.68}" width="${W}" height="${H*.32}" fill="${p[1]}"/><ellipse cx="${W*.5}" cy="${H*.84}" rx="${W*.38}" ry="${H*.05}" fill="#000" opacity=".18" filter="url(#${U}b)"/><path d="M${W*.14} ${H*.8}V${H*.5}a${W*.1} ${W*.1} 0 0 1 ${W*.2} 0V${H*.8}z" fill="${p[2]}"/><circle cx="${W*.54}" cy="${H*.64}" r="${W*.14}" fill="url(#${U}o)"/><rect x="${W*.72}" y="${H*.46}" width="${W*.13}" height="${H*.34}" rx="${W*.065}" fill="${p[4]}"/>`,
 abstract:(p,r,W,H,U)=>{let b='';[1,2,3,4,2,3].forEach((k,i)=>{b+=`<ellipse cx="${W*(.15+r()*.7)}" cy="${H*(.15+r()*.7)}" rx="${W*(.12+r()*.22)}" ry="${H*(.12+r()*.25)}" fill="${p[k]}" opacity=".9" transform="rotate(${r()*90} ${W/2} ${H/2})" style="mix-blend-mode:${i%2?'multiply':'normal'}"/>`});return`<rect width="${W}" height="${H}" fill="${p[0]}"/>${b}`},
 textile:(p,r,W,H,U)=>{let b='';for(let i=0;i<14;i++){const y=H*(i/12-.05),a=14+r()*22;b+=`<path d="M0 ${y} C${W*.3} ${y-a} ${W*.6} ${y+a} ${W} ${y-a*.4} V${y+H*.12} C${W*.6} ${y+H*.12+a} ${W*.3} ${y+H*.12-a} 0 ${y+H*.12}Z" fill="${i%2?p[1]:p[2]}" opacity="${.35+r()*.4}"/>`}return`<rect width="${W}" height="${H}" fill="${p[0]}"/>${b}<rect width="${W}" height="${H}" fill="${p[3]}" opacity=".18"/>`},
 wardrobe:(p,r,W,H,U)=>{
  const rail=H*.16,n=W>H?5:4;let g=`<defs>${lg(U,'s',p[0],p[1])}${blur(U,'b',4)}</defs><rect width="${W}" height="${H}" fill="url(#${U}s)"/><rect y="${H*.84}" width="${W}" height="${H*.16}" fill="${p[1]}"/><rect y="${H*.84}" width="${W}" height="${H*.16}" fill="#000" opacity=".08"/><rect x="${W*.03}" y="${rail}" width="${W*.94}" height="3" rx="1.5" fill="${p[4]}"/>`;
  for(let i=0;i<n;i++){
    const cx=W*(.15+.7*i/(n-1)),gw=W*(.06+r()*.025),top=rail+H*.1,gh=H*(.36+r()*.18),c=[p[2],p[3],p[4],p[2],p[3]][i%5];
    g+=`<path d="M${cx} ${rail+1}v${H*.03}M${cx-gw*.95} ${top}L${cx} ${rail+H*.03}L${cx+gw*.95} ${top}" stroke="${p[4]}" stroke-width="2" fill="none"/>`;
    g+=`<path d="M${cx-gw} ${top}L${cx} ${top-H*.012}L${cx+gw} ${top}L${cx+gw*1.6} ${top+gh}L${cx-gw*1.6} ${top+gh}Z" fill="${c}"/><path d="M${cx} ${top}L${cx-gw*.32} ${top+gh*.3}L${cx} ${top+gh*.52}L${cx+gw*.32} ${top+gh*.3}Z" fill="#000" opacity=".14"/>`;
    g+=`<ellipse cx="${cx}" cy="${H*.865}" rx="${gw*1.7}" ry="${H*.014}" fill="#000" opacity=".14" filter="url(#${U}b)"/>`;
  }
  return g},
 weave:(p,r,W,H,U)=>{
  const s=Math.max(14,Math.round(Math.sqrt(W*H/360))),cols=Math.ceil(W/s),rows=Math.ceil(H/s),cl=[p[1],p[2],p[3],p[4]],o=Math.floor(r()*4),ph=Math.floor(r()*4);
  const warp=Array.from({length:cols},(_,i)=>cl[(i*3+(i>>2)+o)%4]),weft=Array.from({length:rows},(_,j)=>cl[(j*2+(j>>1)+o+1)%4]);
  let g=`<rect width="${W}" height="${H}" fill="${p[0]}"/>`;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)g+=(i+2*j+ph)%4<2?`<rect x="${i*s+1}" y="${j*s}" width="${s-2}" height="${s}" rx="3" fill="${warp[i]}" stroke="#000" stroke-opacity=".2"/>`:`<rect x="${i*s}" y="${j*s+1}" width="${s}" height="${s-2}" rx="3" fill="${weft[j]}" stroke="#000" stroke-opacity=".2"/>`;
  return g}
};
function sceneSVG(spec){
  const o=spec.o||SCENES[spec.scene].o,[W,H]=DIMS[o],r=mulberry(spec.seed*977+13),U='s'+uid(),p=spec.pal;
  return`<svg ${NS} viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs></defs>${SC[spec.scene](p,r,W,H,U)}${grain(U,W,H)}</svg>`;
}
const sceneAR=spec=>{const[W,H]=DIMS[spec.o||SCENES[spec.scene].o];return W/H};

function pinkedPath(w,h,seed,tooth=9){
  const r=mulberry(seed),pts=[],ins=5,nx=Math.max(4,Math.round((w-2*ins)/tooth)),ny=Math.max(4,Math.round((h-2*ins)/tooth)),j=()=>(r()-.5)*1.4,t=tooth*.55;
  for(let i=0;i<=nx;i++)pts.push([ins+(w-2*ins)*i/nx,ins+(i%2?t:0)+j()]);
  for(let i=1;i<=ny;i++)pts.push([w-ins-(i%2?t:0)+j(),ins+(h-2*ins)*i/ny]);
  for(let i=nx-1;i>=0;i--)pts.push([ins+(w-2*ins)*i/nx,h-ins-(i%2?t:0)+j()]);
  for(let i=ny-1;i>=1;i--)pts.push([ins+(i%2?t:0)+j(),ins+(h-2*ins)*i/ny]);
  return'M'+pts.map(p=>p[0].toFixed(1)+' '+p[1].toFixed(1)).join('L')+'Z';
}
const noiseF=(U,id,fq,oct,a,seed,col='0 0 0')=>{const[c0,c1,c2]=col.split(' ');return`<filter id="${U}${id}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${fq}" numOctaves="${oct}" seed="${seed}"/><feColorMatrix values="0 0 0 0 ${c0} 0 0 0 0 ${c1} 0 0 0 0 ${c2} 0 0 0 ${a} 0"/></filter>`};
const patDef=(U,id,w,h,inner,rot=0)=>`<pattern id="${U}${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse" patternTransform="rotate(${rot})">${inner}</pattern>`;
/* ---------- realistic textiles ---------------------------------------------------------------
   Each fabric is built as a HEIGHT MAP (threads, loops, pile, grain) plus an ALBEDO (thread colours), then lit from
   the top-left with diffuse + specular light, crevice shading, a soft fold, lens vignette and film grain, so it reads
   as a macro photograph of a cut swatch. Textures are cached and embedded in the SVG as JPEG. */
const _noiseCache=new Map();
function mkNoise(seed){
  if(_noiseCache.has(seed))return _noiseCache.get(seed);
  const r=mulberry(seed*131+7),p=new Uint8Array(512),g=new Float32Array(256),q=[...Array(256).keys()];
  for(let i=255;i>0;i--){const j=Math.floor(r()*(i+1));[q[i],q[j]]=[q[j],q[i]]}
  for(let i=0;i<512;i++)p[i]=q[i&255];for(let i=0;i<256;i++)g[i]=r();
  const f=t=>t*t*(3-2*t);
  const n=(x,y)=>{const xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,X=xi&255,Y=yi&255,a=g[p[p[X]+Y]],b=g[p[p[X+1]+Y]],c=g[p[p[X]+Y+1]],d=g[p[p[X+1]+Y+1]],u=f(xf),v=f(yf);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
  _noiseCache.set(seed,n);return n;
}
const fbm=(n,x,y,o=4)=>{let a=.5,s=0,t=0;for(let i=0;i<o;i++){s+=a*n(x,y);t+=a;x*=2.03;y*=2.03;a*=.5}return s/t};
const hsh=(i,k=0)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)};
const mixRGB=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
function boxBlur(a,W,H,r){
  const t=new Float32Array(a.length),o=new Float32Array(a.length),inv=1/(2*r+1);
  for(let y=0;y<H;y++){let acc=0;const row=y*W;for(let x=-r;x<=r;x++)acc+=a[row+Math.min(W-1,Math.max(0,x))];for(let x=0;x<W;x++){t[row+x]=acc*inv;acc+=a[row+Math.min(W-1,x+r+1)]-a[row+Math.max(0,x-r)]}}
  for(let x=0;x<W;x++){let acc=0;for(let y=-r;y<=r;y++)acc+=t[Math.min(H-1,Math.max(0,y))*W+x];for(let y=0;y<H;y++){o[y*W+x]=acc*inv;acc+=t[Math.min(H-1,y+r+1)*W+x]-t[Math.max(0,y-r)*W+x]}}
  return o;
}
function blobAt(c,cx,cy,rad,col,mixA,hgtA){
  const{W,H,hgt,R,G,B}=c,x0=Math.max(0,Math.floor(cx-rad*2)),x1=Math.min(W-1,Math.ceil(cx+rad*2)),y0=Math.max(0,Math.floor(cy-rad*2)),y1=Math.min(H-1,Math.ceil(cy+rad*2));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const f=Math.exp(-((x-cx)**2+(y-cy)**2)/(rad*rad)*1.4);if(f<.03)continue;const k=y*W+x,a=f*mixA;R[k]+=(col[0]-R[k])*a;G[k]+=(col[1]-G[k])*a;B[k]+=(col[2]-B[k])*a;hgt[k]+=f*hgtA*c.s}
}
function ringAt(c,cx,cy,rad,col){
  const{W,H,s,hgt,R,G,B}=c,e=rad+2.4*s,x0=Math.max(0,Math.floor(cx-e)),x1=Math.min(W-1,Math.ceil(cx+e)),y0=Math.max(0,Math.floor(cy-e)),y1=Math.min(H-1,Math.ceil(cy+e));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const f=Math.exp(-(((Math.hypot(x-cx,y-cy)-rad)/(.95*s))**2));if(f<.06)continue;const k=y*W+x;hgt[k]=Math.max(hgt[k],f*3.8*s);const a=f*.8;R[k]+=(col[0]-R[k])*a;G[k]+=(col[1]-G[k])*a;B[k]+=(col[2]-B[k])*a}
}
/* interlaced warp/weft threads: pat(i,j) true where the vertical (warp) thread is on top */
function weaveGen(c,o){
  const{W,H,s,n,hgt,R,G,B,Sp}=c,p=o.p*s,irr=(o.irr||0)*p*2;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const wx=x+(n(x/(34*s),y/(34*s))-.5)*irr,wy=y+(n(x/(34*s)+40.5,y/(34*s)+17.3)-.5)*irr,i=Math.floor(wx/p),j=Math.floor(wy/p),fx=wx/p-i,fy=wy/p-j;
    let h,col,al;
    if(o.pat(i,j)){const sn=n(i*3.7+.3,wy/(p*8)),th=1+(hsh(i,3)-.5)*.22+(sn-.5)*(o.slub||0);h=Math.pow(Math.sin(Math.PI*fx),.7)*(.55+.45*Math.pow(Math.sin(Math.PI*fy),.8))*th;col=o.warp(i,sn);al=.9+.2*sn}
    else{const sn=n(j*3.7+9.1,wx/(p*8)),th=1+(hsh(j,4)-.5)*.22+(sn-.5)*(o.slub||0);h=Math.pow(Math.sin(Math.PI*fy),.7)*(.55+.45*Math.pow(Math.sin(Math.PI*fx),.8))*th;col=o.weft(j,sn);al=.9+.2*sn}
    const f=1+(n(x*.9,y*.9)-.5)*(o.fib||.08)*2,k=y*W+x;
    hgt[k]=h*o.amp*s;R[k]=col[0]*al*f;G[k]=col[1]*al*f;B[k]=col[2]*al*f;Sp[k]=o.spec||.05;
  }
}
const WHITE=[243,239,230];
const FABGEN={
 linen:c=>weaveGen(c,{p:4.4,pat:(i,j)=>(i+j)&1,warp:(i,t)=>mixRGB(c.b,c.l,hsh(i,1)*.55),weft:(j,t)=>mixRGB(c.b,c.d,hsh(j,2)*.4),amp:2.8,slub:1.4,irr:.35,fib:.07,spec:.05}),
 tweed:c=>{const cols=[c.b,c.l,c.d,c.ac,mixRGB(c.b,[255,255,255],.35)],pk=(i,k)=>cols[Math.floor(hsh(i,k)*cols.length)];
   weaveGen(c,{p:3.6,pat:(i,j)=>((i+j)&3)<2,warp:i=>pk(i,5),weft:j=>pk(j,6),amp:2.8,slub:.5,irr:.2,fib:.12,spec:.03});
   const r=c.r;for(let q=0;q<c.W*c.H/(22*c.s*c.s);q++)blobAt(c,r()*c.W,r()*c.H,(.9+r()*1.4)*c.s,r()<.5?[250,244,230]:mixRGB(c.d,[0,0,0],.4),.8,.7)},
 denim:c=>weaveGen(c,{p:3.2,pat:(i,j)=>((i+2*j)&3)<3,warp:i=>mixRGB(c.d,c.b,.55+.3*hsh(i,7)),weft:j=>mixRGB(c.l,[245,245,240],.55),amp:2.5,slub:.7,irr:.25,fib:.1,spec:.04}),
 canvas:c=>weaveGen(c,{p:5.2,pat:(i,j)=>(i+j)&1,warp:i=>mixRGB(c.b,c.l,hsh(i,8)*.35),weft:j=>mixRGB(c.b,c.d,hsh(j,9)*.3),amp:3.3,slub:.4,irr:.18,fib:.07,spec:.03}),
 gingham:c=>weaveGen(c,{p:3.4,pat:(i,j)=>(i+j)&1,warp:i=>(Math.floor(i/8)&1)?c.b:WHITE,weft:j=>(Math.floor(j/8)&1)?c.b:WHITE,amp:2.3,slub:.25,irr:.15,fib:.07,spec:.04}),
 seer:c=>{const p=3.2;weaveGen(c,{p,pat:(i,j)=>(i+j)&1,warp:i=>(Math.floor(i/5)&1)?c.b:WHITE,weft:()=>WHITE,amp:2.2,slub:.3,irr:.1,fib:.07,spec:.04});
   const{W,H,s,n,hgt}=c,sw=p*s*5;for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(Math.floor(x/sw)&1)hgt[y*W+x]+=2.6*s*(.5+.5*Math.sin(2*Math.PI*(y/(7*s)+1.3*n(x/(6*s),y/(22*s)))))},
 cord:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,pw=7.5*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x+(n(y/(60*s),3.3)-.5)*.6*s)/pw,f=u-Math.floor(u),ridge=Math.pow(Math.sin(Math.PI*f),.55),k=y*W+x,al=(.76+.36*ridge)*(.94+.12*n(x*1.1,y*.35));hgt[k]=ridge*3.4*s+(n(x*.7,y*.2)-.5)*.8*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.25*ridge}},
 velvet:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,crush=fbm(n,x/(46*s),y/(46*s),3),dir=fbm(n,x/(30*s)+9,y/(30*s)+4,3),t=.86+.28*dir;hgt[k]=crush*11*s+(n(x*.8,y*.8)-.5)*.4*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.6}},
 silk:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,u=(x*.32+y*.16)/(62*s),v=(y*.9-x*.1)/(120*s),f=fbm(n,u,v,3),f2=fbm(n,u*2.3+5,v*2.3+3,2),t=.92+.16*f2;hgt[k]=f*36*s+f2*2*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=1}},
 boucle:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c,cols=[c.b,c.l,c.d,mixRGB(c.b,[255,250,240],.5)];
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,t=.82+.2*n(x/(2*s),y/(2*s));hgt[k]=.4*s*n(x/(2*s),y/(2*s));R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.04}
   for(let q=0,N=Math.round(W*H/(30*s*s));q<N;q++)ringAt(c,r()*W,r()*H,(1.4+r()*1.8)*s,cols[Math.floor(r()*4)])},
 knit:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,px=7*s,py=6*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=(x+(n(y/(40*s),1.7)-.5)*2.5*s)/px,fu=u-Math.floor(u),cl=Math.floor(u),v=y/py+Math.abs(fu-.5)*1.15,tri=1-Math.abs(2*(v-Math.floor(v))-1),ridge=Math.pow(Math.sin(Math.PI*fu),.5)*((cl&1)?1:.78),k=y*W+x,t=.8+.32*tri*ridge+(n(x*.8,y*.8)-.5)*.1,col=(cl&1)?c.b:mixRGB(c.b,c.l,.18);hgt[k]=(tri*.8+.2)*ridge*3.8*s;R[k]=col[0]*t;G[k]=col[1]*t;B[k]=col[2]*t;Sp[k]=.05}},
 leather:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c,cs=6.2*s,gx=Math.ceil(W/cs)+3,gy=Math.ceil(H/cs)+3,px=new Float32Array(gx*gy),py=new Float32Array(gx*gy),tn=new Float32Array(gx*gy);
   for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const q=j*gx+i;px[q]=(i-1+.15+.7*r())*cs;py[q]=(j-1+.15+.7*r())*cs;tn[q]=r()}
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const ci=Math.floor(x/cs)+1,cj=Math.floor(y/cs)+1;let f1=1e9,f2=1e9,t1=0;
     for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const q=(cj+dj)*gx+(ci+di),dist=Math.hypot(x-px[q],y-py[q]);if(dist<f1){f2=f1;f1=dist;t1=tn[q]}else if(dist<f2)f2=dist}
     const edge=Math.min(1,(f2-f1)/(.34*cs)),k=y*W+x,al=(.93+.14*t1)*(.86+.14*edge);hgt[k]=Math.pow(edge,.8)*1.7*s+(n(x/(3*s),y/(3*s))-.5)*.5*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.5+.5*edge}},
 lace:c=>{const{W,H,s,hgt,R,G,B,Sp}=c,p=10*s,big=56*s,thread=mixRGB(c.l,[255,251,242],.6),under=mixRGB(c.d,[0,0,0],.35);
   const flowerAt=(x,y)=>{const fx=((x/big)%1+1)%1-.5,fy=((y/big)%1+1)%1-.5,rr=Math.hypot(fx,fy)*big,th=Math.atan2(fy,fx);return Math.max(Math.max(0,1-Math.abs(rr-(15+8*Math.cos(6*th))*s)/(2.4*s)),Math.max(0,1-rr/(4.5*s)))};
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=(x+y)/p,b2=(x-y)/p,net=Math.max(0,1-Math.min(Math.abs(a-Math.round(a)),Math.abs(b2-Math.round(b2)))/.1),m=Math.max(net*.85,flowerAt(x,y),flowerAt(x+big/2,y+big/2)),col=mixRGB(under,thread,Math.min(1,m*1.25)),k=y*W+x;hgt[k]=m*3.2*s;R[k]=col[0];G[k]=col[1];B[k]=col[2];Sp[k]=.1*m}},
 jacquard:c=>{const{W,H,s,hgt,R,G,B,Sp}=c,pw=34*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const fx=((x/pw)%1+1)%1,fy=((y/pw)%1+1)%1,dm=Math.abs(fx-.5)+Math.abs(fy-.5),mot=(dm<.34&&dm>.2)||dm<.09||Math.hypot(fx,fy)<.06||Math.hypot(1-fx,1-fy)<.06,m2=(Math.floor(x/(1.8*s))+Math.floor(y/(1.8*s)))&1,k=y*W+x,t=mot?1.1:.96;hgt[k]=(mot?1.3:0)*s+(m2?.25:0)*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=mot?.15:.95}},
 felt:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,al=.9+.2*fbm(n,x/(1.2*s)+3,y/(1.2*s)+8,2);hgt[k]=(fbm(n,x/(1.7*s),y/(1.7*s),3)-.5)*2.2*s+(n(x/(9*s),y/(9*s))-.5)*1.4*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.02}
   for(let q=0,N=W*H/(26*s*s);q<N;q++){const x0=r()*W,y0=r()*H,a=r()*6.283,len=(3+r()*6)*s,ca=Math.cos(a),sa=Math.sin(a),lt=1+(r()-.5)*.3;for(let t=0;t<len;t++){const xx=Math.round(x0+ca*t),yy=Math.round(y0+sa*t);if(xx>=0&&xx<W&&yy>=0&&yy<H){const k=yy*W+xx;hgt[k]+=.35*s;R[k]*=lt;G[k]*=lt;B[k]*=lt}}}}
};
Object.assign(FABGEN,{
 gabardine:c=>weaveGen(c,{p:2.6,pat:(i,j)=>(((i-j)%3)+3)%3===0,warp:i=>mixRGB(c.b,c.l,hsh(i,11)*.28),weft:j=>mixRGB(c.b,c.d,hsh(j,12)*.28),amp:2.6,slub:.12,irr:.06,fib:.05,spec:.06}),
 crepe:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,f=fbm(n,x/(2.1*s),y/(2.1*s),3),g=fbm(n,x/(6*s)+9,y/(6*s)+4,2),t=.84+.3*f;hgt[k]=(f-.5)*3.4*s+(g-.5)*1.6*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.06}},
 sequin:c=>{const{W,H,s,hgt,R,G,B,Sp}=c,d=14*s,vs=d*.8;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const row=Math.floor(y/vs),off=(row&1)?d/2:0,col=Math.floor((x+off)/d),cx=(col+.5)*d-off,cy=(row+.5)*vs,dx=x-cx,dy=(y-cy)*1.25,rr=Math.hypot(dx,dy)/(d*.5),k=y*W+x,tl=hsh(row*131+col,5)-.5;
   if(rr<1){const dome=Math.sqrt(1-rr*rr);hgt[k]=dome*4.6*s+(dx/d)*tl*5*s;const t=.8+.35*dome+tl*.25,m=mixRGB(c.b,c.l,.35+.4*(1-rr));R[k]=m[0]*t;G[k]=m[1]*t;B[k]=m[2]*t;Sp[k]=1}else{hgt[k]=-.5*s;const m=mixRGB(c.d,[0,0,0],.5);R[k]=m[0];G[k]=m[1];B[k]=m[2];Sp[k]=0}}},
 hopsack:c=>weaveGen(c,{p:4.1,pat:(i,j)=>((i>>1)+(j>>1))&1,warp:i=>mixRGB(c.b,c.l,hsh(i,13)*.4),weft:j=>mixRGB(c.b,c.d,hsh(j,14)*.35),amp:3.1,slub:.8,irr:.2,fib:.09,spec:.04}),
 hessian:c=>weaveGen(c,{p:6.6,pat:(i,j)=>(i+j)&1,warp:i=>mixRGB(c.b,c.l,hsh(i,15)*.65),weft:j=>mixRGB(c.b,c.d,hsh(j,16)*.6),amp:3.8,slub:2.6,irr:.65,fib:.18,spec:.02}),
 waffle:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,cell=12*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const u=((x/cell)%1+1)%1,v=((y/cell)%1+1)%1,e=Math.min(u,1-u,v,1-v),ridge=1-Math.min(1,e*5.2),k=y*W+x,t=.82+.26*ridge+(n(x*.8,y*.8)-.5)*.1;hgt[k]=ridge*4.2*s+(n(x/(2*s),y/(2*s))-.5)*.6*s;R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.04}},
 terry:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,t=.8+.2*n(x/(1.5*s),y/(1.5*s));hgt[k]=.3*s*n(x/(2*s),y/(2*s));R[k]=c.b[0]*t;G[k]=c.b[1]*t;B[k]=c.b[2]*t;Sp[k]=.04}
   for(let q=0,N=Math.round(W*H/(12*s*s));q<N;q++)ringAt(c,r()*W,r()*H,(.9+r()*1.1)*s,r()<.5?c.l:c.b)},
 ticking:c=>weaveGen(c,{p:3,pat:(i,j)=>(i+j)&1,warp:i=>(Math.floor(i/7)%4===0)?mixRGB(c.b,c.d,.25):mixRGB(WHITE,c.l,.12),weft:()=>mixRGB(WHITE,c.l,.1),amp:2.4,slub:.3,irr:.12,fib:.07,spec:.04}),
 herring:c=>weaveGen(c,{p:3.4,pat:(i,j)=>{const d=(Math.floor(i/7)&1)?(i+j):(i-j);return((d%4)+4)%4<2},warp:i=>mixRGB(c.d,c.b,.5+.3*hsh(i,17)),weft:j=>mixRGB(c.l,[238,232,220],.35+.2*hsh(j,18)),amp:2.8,slub:.4,irr:.14,fib:.1,spec:.03}),
 grosgrain:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c,pw=5.6*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=y/pw,ridge=Math.pow(Math.sin(Math.PI*(f-Math.floor(f))),.5),k=y*W+x,al=(.78+.34*ridge)*(.95+.1*n(x*.9,y*.25));hgt[k]=ridge*3*s+(n(x/(1.2*s),y/(8*s))-.5)*.6*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.35*ridge}},
 foil:c=>{const{W,H,s,n,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,f=fbm(n,x/(26*s)+3,y/(26*s)+8,4),g=fbm(n,x/(7*s)+1,y/(7*s)+5,3),rid=Math.abs(f-.5)*2,t=.78+.3*(1-rid)+(g-.5)*.25;hgt[k]=(f-.5)*28*s+(g-.5)*3*s;R[k]=c.b[0]*t+(1-rid)*12;G[k]=c.b[1]*t+(1-rid)*12;B[k]=c.b[2]*t+(1-rid)*10;Sp[k]=1}},
 kraft:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,al=.9+.16*fbm(n,x/(1.4*s)+2,y/(1.4*s)+6,3)+.05*(n(x/(30*s),y/(30*s))-.5);hgt[k]=(fbm(n,x/(2*s),y/(2*s),2)-.5)*1.2*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.03}
   for(let q=0,N=W*H/(15*s*s);q<N;q++){const x0=r()*W,y0=r()*H,a=r()*6.283,len=(5+r()*10)*s,ca=Math.cos(a),sa=Math.sin(a),lt=r()<.35?.82:1.12;for(let t=0;t<len;t++){const xx=Math.round(x0+ca*t),yy=Math.round(y0+sa*t);if(xx>=0&&xx<W&&yy>=0&&yy<H){const k=yy*W+xx;hgt[k]+=.25*s;R[k]*=lt;G[k]*=lt;B[k]*=lt}}}
   for(let q=0,N=W*H/(900*s*s);q<N;q++)blobAt(c,r()*W,r()*H,(.6+r()*.8)*s,mixRGB(c.d,[40,25,10],.5),.8,0)},
 paper:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=y*W+x,al=.95+.07*fbm(n,x/(1.2*s)+2,y/(1.2*s)+6,3)+.03*(n(x/(40*s),y/(40*s))-.5);hgt[k]=(fbm(n,x/(1.6*s),y/(1.6*s),2)-.5)*.8*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.03}
   for(let q=0,N=W*H/(60*s*s);q<N;q++){const x0=r()*W,y0=r()*H,a=r()*6.283,len=(4+r()*7)*s,ca=Math.cos(a),sa=Math.sin(a),lt=r()<.5?.92:1.05;for(let t=0;t<len;t++){const xx=Math.round(x0+ca*t),yy=Math.round(y0+sa*t);if(xx>=0&&xx<W&&yy>=0&&yy<H){const k=yy*W+xx;R[k]*=lt;G[k]*=lt;B[k]*=lt}}}},
 board:c=>{const{W,H,s,n,r,hgt,R,G,B,Sp}=c,pw=6.8*s;for(let y=0;y<H;y++)for(let x=0;x<W;x++){const f=x/pw,ridge=Math.pow(Math.sin(Math.PI*(f-Math.floor(f))),.8),k=y*W+x,al=(.8+.32*ridge)*(.93+.1*fbm(n,x/(1.5*s),y/(5*s),2));hgt[k]=ridge*3.6*s+(n(x/(2*s),y/(2*s))-.5)*.6*s;R[k]=c.b[0]*al;G[k]=c.b[1]*al;B[k]=c.b[2]*al;Sp[k]=.03}
   for(let q=0,N=W*H/(40*s*s);q<N;q++){const x0=r()*W,y0=r()*H,a=r()*6.283,len=(4+r()*8)*s,ca=Math.cos(a),sa=Math.sin(a),lt=r()<.5?.88:1.08;for(let t=0;t<len;t++){const xx=Math.round(x0+ca*t),yy=Math.round(y0+sa*t);if(xx>=0&&xx<W&&yy>=0&&yy<H){const k=yy*W+xx;R[k]*=lt;G[k]*=lt;B[k]*=lt}}}},
 news:c=>{FABGEN.paper(c);const{W,H,s,r}=c;for(let q=0,N=W*H/(70*s*s);q<N;q++)blobAt(c,r()*W,r()*H,(.35+r()*.5)*s,[58,56,54],.5,0)}
});
const FABSTYLE={ /* rel: relief strength, spec/shin: sheen, ao: crevice darkening, fold: how much the swatch is not quite flat, rim: pile glow */
 linen:{rel:1.1,spec:.05,shin:10,ao:.6,fold:.7},tweed:{rel:1.2,spec:.03,shin:8,ao:.8,fold:.6},denim:{rel:1.2,spec:.04,shin:10,ao:.7,fold:.7},canvas:{rel:1.2,spec:.03,shin:8,ao:.7,fold:.6},
 gingham:{rel:1.1,spec:.04,shin:8,ao:.6,fold:.6},seer:{rel:1.2,spec:.05,shin:10,ao:.7,fold:.5},cord:{rel:1,spec:.12,shin:10,ao:.6,fold:.6},velvet:{rel:.3,spec:.25,shin:6,ao:.2,fold:0,rim:.45},
 silk:{rel:.55,spec:.9,shin:20,ao:.1,fold:0,rim:.2},boucle:{rel:1,spec:.04,shin:8,ao:1,fold:.5},knit:{rel:1.1,spec:.04,shin:8,ao:.8,fold:.6},leather:{rel:.9,spec:.5,shin:18,ao:.6,fold:.8},
 lace:{rel:1,spec:.05,shin:10,ao:.9,fold:.4},jacquard:{rel:.8,spec:.55,shin:22,ao:.5,fold:.5},felt:{rel:.9,spec:.02,shin:6,ao:.8,fold:.5},
 gabardine:{rel:1.1,spec:.06,shin:10,ao:.6,fold:.6},crepe:{rel:.9,spec:.06,shin:8,ao:.6,fold:.5},sequin:{rel:1.3,spec:.95,shin:28,ao:.4,fold:.25},hopsack:{rel:1.2,spec:.04,shin:8,ao:.7,fold:.6},
 hessian:{rel:1.3,spec:.02,shin:6,ao:.8,fold:.6},waffle:{rel:1.2,spec:.05,shin:8,ao:.8,fold:.5},terry:{rel:1,spec:.04,shin:8,ao:1,fold:.5},ticking:{rel:1.1,spec:.04,shin:8,ao:.6,fold:.6},
 herring:{rel:1.2,spec:.03,shin:8,ao:.8,fold:.6},grosgrain:{rel:.9,spec:.4,shin:16,ao:.5,fold:.4},foil:{rel:.8,spec:.95,shin:34,ao:.15,fold:0,rim:.08},kraft:{rel:.7,spec:.03,shin:6,ao:.5,fold:.9},
 paper:{rel:.5,spec:.03,shin:6,ao:.3,fold:1},board:{rel:1,spec:.04,shin:6,ao:.7,fold:.6},news:{rel:.5,spec:.03,shin:6,ao:.3,fold:1}
};
const _texCache=new Map();
function fabricTexture(spec,W,H){
  const key=`${spec.fab}|${spec.color}|${spec.seed}|${W}x${H}`;if(_texCache.has(key))return _texCache.get(key);
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');
  const N=W*H,s=W/340,n=mkNoise(spec.seed%997+3),r=mulberry(spec.seed*37+11);
  const c={W,H,s,n,r,hgt:new Float32Array(N),R:new Float32Array(N),G:new Float32Array(N),B:new Float32Array(N),Sp:new Float32Array(N),
    b:hex2rgb(spec.color),l:hex2rgb(adj(spec.color,0,-.05,.17)),d:hex2rgb(adj(spec.color,0,.02,-.17)),ac:hex2rgb(adj(spec.color,28,.06,.02))};
  (FABGEN[spec.fab]||FABGEN.linen)(c);
  const st=FABSTYLE[spec.fab]||{},{hgt,R,G,B,Sp}=c,fa=(st.fold==null?.7:st.fold)*6*s;
  if(fa)for(let y=0;y<H;y++)for(let x=0;x<W;x++)hgt[y*W+x]+=fa*(fbm(n,x/(80*s)+7.3,y/(100*s)+3.1,3)-.5);
  const bl=boxBlur(hgt,W,H,Math.max(2,Math.round(3*s))),rel=st.rel||1,Lx=-.5,Ly=-.62,Lz=.6,ln=Math.hypot(Lx,Ly,Lz),lx=Lx/ln,ly=Ly/ln,lz=Lz/ln;
  let hx=lx,hy=ly,hz=lz+1;const hl=Math.hypot(hx,hy,hz);hx/=hl;hy/=hl;hz/=hl;
  const img=g.createImageData(W,H),dd=img.data,shin=st.shin||14,sk=(st.spec==null?.05:st.spec)*255,aoK=(st.ao==null?.6:st.ao)*.18,rim=st.rim||0;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const k=y*W+x,xl=hgt[x>0?k-1:k],xr=hgt[x<W-1?k+1:k],yu=hgt[y>0?k-W:k],yd=hgt[y<H-1?k+W:k];
    const gx=(xr-xl)*.5*rel,gy=(yd-yu)*.5*rel,inv=1/Math.sqrt(gx*gx+gy*gy+1),nx=-gx*inv,ny=-gy*inv,nz=inv;
    const shade=.36+.64*Math.max(0,nx*lx+ny*ly+nz*lz)/lz,ao=1-Math.min(.45,Math.max(0,(bl[k]-hgt[k])/s*aoK));
    const sp=Math.pow(Math.max(0,nx*hx+ny*hy+nz*hz),shin)*sk*Sp[k]+(rim?rim*Math.pow(1-nz,1.6)*60:0);
    const ux=(x/W-.5)*2,uy=(y/H-.5)*2,m=shade*ao*(1-.16*(ux*ux+uy*uy)-.05*(ux*.7+uy*.7)),gr=(r()-.5)*7,j=k*4;
    dd[j]=R[k]*m+sp+gr;dd[j+1]=G[k]*m+sp+gr;dd[j+2]=B[k]*m+sp+gr;dd[j+3]=255;
  }
  g.putImageData(img,0,0);
  const url=cv.toDataURL('image/jpeg',.9);_texCache.set(key,url);if(_texCache.size>48)_texCache.delete(_texCache.keys().next().value);return url;
}
function fabricSVG(spec,w,h,px=640){
  w=Math.max(40,Math.round(w));h=Math.max(40,Math.round(h));
  const ar=Math.round(w/h*100)/100,L=Math.min(2000,Math.max(200,Math.round(px))),[TW,TH]=ar>=1?[L,Math.round(L/ar)]:[Math.round(L*ar),L];
  const U='f'+uid(),c=spec.color,d=adj(c,0,0,-.2),l=adj(c,0,-.04,.22),P=pinkedPath(w,h,spec.seed);
  return`<svg ${NS} viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><defs><clipPath id="${U}c"><path d="${P}"/></clipPath>
<filter id="${U}s" x="-10%" y="-10%" width="120%" height="130%"><feGaussianBlur in="SourceAlpha" stdDeviation="4" result="b1"/><feOffset in="b1" dy="5" result="o1"/><feFlood flood-color="#000" flood-opacity=".22"/><feComposite in2="o1" operator="in" result="s1"/><feGaussianBlur in="SourceAlpha" stdDeviation=".9" result="b2"/><feOffset in="b2" dy="1.2" result="o2"/><feFlood flood-color="#000" flood-opacity=".4"/><feComposite in2="o2" operator="in" result="s2"/><feMerge><feMergeNode in="s1"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="${U}r" x="-3%" y="-3%" width="106%" height="106%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${spec.seed%50+1}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="2.2" xChannelSelector="R" yChannelSelector="G"/></filter></defs>
<g filter="url(#${U}s)"><path d="${P}" fill="${c}"/></g>
<g filter="url(#${U}r)"><g clip-path="url(#${U}c)"><image href="${fabricTexture(spec,TW,TH)}" width="${w}" height="${h}" preserveAspectRatio="none"/></g></g>
<path d="${P}" fill="none" stroke="${l}" stroke-opacity=".5" stroke-width="1.2"/><path d="${P}" fill="none" stroke="${d}" stroke-opacity=".25" stroke-width=".6" transform="translate(.4 .6)"/></svg>`;
}

const OBJ={
 vase:(a,b,d)=>`<path d="M50 20c-2-12-8-16-12-18M50 20c3-10 10-14 15-14" stroke="${d}" fill="none" stroke-width="2" stroke-linecap="round"/><ellipse cx="38" cy="3" rx="4" ry="2.5" fill="${b}"/><ellipse cx="66" cy="6" rx="4" ry="2.5" fill="${b}"/><path d="M40 22h20l-1 10c14 8 16 28 6 42-3 5-6 9-8 9H42c-2 0-5-4-8-9-10-14-8-34 6-42z" fill="${a}"/><path d="M35 54q15 9 30 0v7q-15 9-30 0z" fill="${b}"/>`,
 chair:(a,b,d)=>`<rect x="24" y="22" width="52" height="40" rx="14" fill="${a}"/><rect x="12" y="46" width="20" height="30" rx="9" fill="${b}"/><rect x="68" y="46" width="20" height="30" rx="9" fill="${b}"/><rect x="26" y="54" width="48" height="22" rx="7" fill="${a}"/><path d="M28 78l-4 13M72 78l4 13" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`,
 lamp:(a,b,d)=>`<path d="M30 16h40l9 32H21z" fill="${a}"/><path d="M30 16h40l2 8H28z" fill="${b}" opacity=".6"/><rect x="48" y="48" width="4" height="30" fill="${d}"/><ellipse cx="50" cy="83" rx="17" ry="6" fill="${b}"/>`,
 plant:(a,b,d)=>`<path d="M34 64h32l-4 26H38z" fill="${b}"/><rect x="31" y="60" width="38" height="7" rx="2" fill="${adj(b,0,0,-.08)}"/><g fill="${a}"><ellipse cx="38" cy="42" rx="10" ry="21" transform="rotate(-32 38 42)"/><ellipse cx="62" cy="40" rx="10" ry="22" transform="rotate(28 62 40)"/><ellipse cx="50" cy="32" rx="9" ry="24"/></g><path d="M50 60V24M46 58l-9-14M54 58l9-16" stroke="${d}" stroke-width="1.5" fill="none"/>`,
 perfume:(a,b,d)=>`<rect x="28" y="40" width="44" height="46" rx="7" fill="${a}" opacity=".92"/><rect x="43" y="30" width="14" height="10" fill="${d}"/><rect x="38" y="16" width="24" height="14" rx="4" fill="${b}"/><rect x="36" y="54" width="28" height="16" rx="2" fill="#fff" opacity=".75"/><path d="M33 46v34" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/>`,
 bag:(a,b,d)=>`<path d="M34 40c0-24 32-24 32 0" stroke="${d}" fill="none" stroke-width="4.5"/><path d="M20 40h60l7 46H13z" fill="${a}"/><path d="M20 40h60l1 8H19z" fill="${b}" opacity=".5"/><rect x="43" y="50" width="14" height="9" rx="2" fill="${b}"/>`,
 sunglasses:(a,b,d)=>`<path d="M6 42h14M80 42h14" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M44 46q6-5 12 0" stroke="${d}" stroke-width="3" fill="none"/><path d="M14 38h30c2 0 3 2 3 4v6c0 10-8 16-18 16S11 58 11 48v-6c0-2 1-4 3-4z" fill="${d}"/><path d="M56 38h30c2 0 3 2 3 4v6c0 10-8 16-18 16S53 58 53 48v-6c0-2 1-4 3-4z" fill="${d}"/><path d="M17 44q6-3 12-1" stroke="#fff" stroke-width="2.5" opacity=".5" fill="none" stroke-linecap="round"/><path d="M59 44q6-3 12-1" stroke="#fff" stroke-width="2.5" opacity=".5" fill="none" stroke-linecap="round"/>`,
 camera:(a,b,d)=>`<path d="M34 28h14l4 7H34z" fill="${d}"/><rect x="10" y="34" width="80" height="48" rx="8" fill="${a}"/><rect x="10" y="34" width="80" height="14" rx="6" fill="${b}"/><circle cx="50" cy="60" r="19" fill="${d}"/><circle cx="50" cy="60" r="13" fill="${b}"/><circle cx="50" cy="60" r="6" fill="${d}"/><circle cx="76" cy="42" r="3" fill="#fff" opacity=".8"/>`,
 mug:(a,b,d)=>`<path d="M26 34h40v34c0 9-6 16-15 16H41c-9 0-15-7-15-16z" fill="${a}"/><path d="M66 42h6c9 0 9 20 0 20h-6" stroke="${a}" fill="none" stroke-width="6"/><ellipse cx="46" cy="34" rx="20" ry="4" fill="${d}" opacity=".7"/><path d="M38 24c-4-5 4-8 0-13M50 24c-4-5 4-8 0-13" stroke="${b}" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`,
 scissors:(a,b,d)=>`<path d="M44 52L78 10M56 52L22 10" stroke="${d}" stroke-width="5" stroke-linecap="round"/><path d="M44 52L74 14M56 52L26 14" stroke="${a}" stroke-width="2" stroke-linecap="round"/><circle cx="36" cy="72" r="13" fill="none" stroke="${b}" stroke-width="6"/><circle cx="64" cy="72" r="13" fill="none" stroke="${b}" stroke-width="6"/><circle cx="50" cy="50" r="3" fill="${d}"/><path d="M42 61L47 52M58 61L53 52" stroke="${d}" stroke-width="4" stroke-linecap="round"/>`,
 button:(a,b,d)=>`<circle cx="50" cy="50" r="36" fill="${a}"/><circle cx="50" cy="50" r="28" fill="none" stroke="${b}" stroke-width="3"/><g fill="${d}"><circle cx="42" cy="42" r="4.5"/><circle cx="58" cy="42" r="4.5"/><circle cx="42" cy="58" r="4.5"/><circle cx="58" cy="58" r="4.5"/></g><path d="M20 38a34 34 0 0 1 20-18" stroke="#fff" stroke-width="3" opacity=".5" fill="none" stroke-linecap="round"/>`,
 ribbon:(a,b,d)=>`<path d="M50 48L16 28C6 40 8 64 20 72z" fill="${a}"/><path d="M50 48L84 28C94 40 92 64 80 72z" fill="${a}"/><path d="M50 52L36 90L48 82L56 92L60 64z" fill="${b}"/><path d="M50 52L68 92L56 82L48 90L42 64z" fill="${b}" opacity=".85"/><rect x="42" y="38" width="16" height="22" rx="6" fill="${d}" opacity=".85"/>`,
 shell:(a,b,d)=>`<path d="M50 14C20 14 8 46 14 66c4 10 14 16 36 16s32-6 36-16c6-20-6-52-36-52z" fill="${a}"/><g stroke="${b}" stroke-width="2.6" fill="none"><path d="M50 82L50 18M50 82L28 22M50 82L72 22M50 82L16 36M50 82L84 36M50 82L12 52M50 82L88 52"/></g><path d="M38 84h24l-4 8H42z" fill="${d}" opacity=".7"/>`,
 key:(a,b,d)=>`<circle cx="30" cy="34" r="20" fill="none" stroke="${a}" stroke-width="9"/><circle cx="30" cy="34" r="6" fill="${b}" opacity=".5"/><path d="M44 48L84 88M70 74l8-8M78 82l8-8" stroke="${a}" stroke-width="8" stroke-linecap="round"/>`,
 book:(a,b,d)=>`<rect x="14" y="62" width="72" height="20" rx="3" fill="${b}"/><rect x="20" y="42" width="62" height="20" rx="3" fill="${a}"/><rect x="12" y="22" width="64" height="20" rx="3" fill="${d}"/><path d="M20 72h56M28 52h46M22 32h42" stroke="#fff" stroke-width="2" opacity=".5"/>`,
 candle:(a,b,d)=>`<path d="M50 10c8 10 7 18 0 22-7-4-8-12 0-22z" fill="${b}"/><path d="M50 18c3 4 2 8 0 9-2-1-3-5 0-9z" fill="#fff" opacity=".8"/><path d="M50 32v8" stroke="${d}" stroke-width="2"/><rect x="34" y="40" width="32" height="48" rx="5" fill="${a}"/><path d="M34 48q16 8 32 0" stroke="#fff" stroke-width="3" fill="none" opacity=".35"/>`,
 shoe:(a,b,d)=>`<path d="M14 24h14c4 14 14 26 34 32 14 4 24 10 24 20 0 6-4 10-10 10H64c-4 0-6-4-6-8-16-4-26-10-32-20L22 62c-4 0-8-4-8-8z" fill="${a}"/><path d="M14 24h14l2 8H14z" fill="${b}"/><path d="M18 74v12" stroke="${d}" stroke-width="4" stroke-linecap="round"/><path d="M60 58q12 4 22 14" stroke="#fff" stroke-width="2.5" opacity=".4" fill="none"/>`,
 hanger:(a,b,d)=>`<path d="M50 40V30a8 8 0 1 1 8-8" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M50 40L10 68c-4 3-2 8 3 8h74c5 0 7-5 3-8z" fill="none" stroke="${a}" stroke-width="5" stroke-linejoin="round"/><path d="M16 74h68" stroke="${b}" stroke-width="3" opacity=".7"/>`,
 branch:(a,b,d)=>`<path d="M14 90Q40 70 52 40T86 8" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="${a}"><ellipse cx="30" cy="70" rx="7" ry="13" transform="rotate(-50 30 70)"/><ellipse cx="50" cy="66" rx="7" ry="13" transform="rotate(40 50 66)"/><ellipse cx="46" cy="44" rx="7" ry="13" transform="rotate(-48 46 44)"/><ellipse cx="64" cy="38" rx="7" ry="13" transform="rotate(42 64 38)"/><ellipse cx="70" cy="18" rx="6" ry="12" transform="rotate(-40 70 18)"/><ellipse cx="86" cy="26" rx="6" ry="11" transform="rotate(50 86 26)"/></g>`
};
const objInner=(s)=>OBJ[s.obj](s.a,s.b,adj(s.a,0,0,-.35));
const objectSVG=s=>s&&s.drawn&&typeof drawnSVG==='function'?drawnSVG(s):s&&s.detail&&typeof detailSVG==='function'?detailSVG(s):`<svg ${NS} viewBox="0 0 100 100" class="obj">${objInner(s)}</svg>`; /* a little design (details.js) draws itself */

/* Topic packs (topics-*.js) plug extra generators in here instead of editing the switch statements below:
   EXTRA.pattern[kind](s,{r,U,bg,c1,c2}) returns the content of a 40x40 tile; EXTRA.bg[kind](s,{U,c,W,H}) returns the inner SVG of a 1200x800 backdrop;
   EXTRA.bgColors[id](prof,r,{light,dark,mid}) picks that backdrop's colours from the board. TOPICS holds the packs themselves (see app.js). */
const EXTRA={pattern:{},bg:{},bgColors:{}};
const TOPICS={};
function patternSVG(s,w,h){
  const U='p'+uid(),r=mulberry(s.seed||1),{bg,c1,c2}=s;let t='';
  switch(s.kind){
   case'stripes':t=`<rect width="40" height="40" fill="${bg}"/><rect x="4" width="9" height="40" fill="${c1}"/><rect x="24" width="9" height="40" fill="${c2}" opacity=".8"/>`;break;
   case'gingham':t=`<rect width="40" height="40" fill="${bg}"/><rect width="20" height="40" fill="${c1}" opacity=".5"/><rect width="40" height="20" fill="${c1}" opacity=".5"/>`;break;
   case'polka':t=`<rect width="40" height="40" fill="${bg}"/><circle cx="10" cy="10" r="5.5" fill="${c1}"/><circle cx="30" cy="30" r="5.5" fill="${c1}"/><circle cx="30" cy="10" r="2.4" fill="${c2}"/><circle cx="10" cy="30" r="2.4" fill="${c2}"/>`;break;
   case'houndstooth':t=`<rect width="40" height="40" fill="${bg}"/><rect width="20" height="20" fill="${c1}"/><rect x="20" y="20" width="20" height="20" fill="${c1}"/><polygon points="20,0 40,0 20,20" fill="${c1}"/><polygon points="0,20 20,20 0,40" fill="${c1}"/><polygon points="20,20 40,20 40,0" fill="${bg}" opacity=".0"/>`;break;
   case'floral':t=`<rect width="40" height="40" fill="${bg}"/><g fill="${c1}">${[0,72,144,216,288].map(a=>`<circle cx="${20+7*Math.cos(a*Math.PI/180)}" cy="${20+7*Math.sin(a*Math.PI/180)}" r="4.6"/>`).join('')}</g><circle cx="20" cy="20" r="3" fill="${c2}"/><ellipse cx="4" cy="4" rx="2.4" ry="5" fill="${c2}" opacity=".7" transform="rotate(-45 4 4)"/><ellipse cx="36" cy="36" rx="2.4" ry="5" fill="${c2}" opacity=".7" transform="rotate(-45 36 36)"/>`;break;
   case'geometric':t=`<rect width="40" height="40" fill="${bg}"/><polygon points="20,2 38,20 20,38 2,20" fill="${c1}"/><polygon points="20,11 29,20 20,29 11,20" fill="${c2}"/><polygon points="0,0 8,0 0,8" fill="${c2}" opacity=".6"/><polygon points="40,40 32,40 40,32" fill="${c2}" opacity=".6"/>`;break;
   case'terrazzo':t=`<rect width="40" height="40" fill="${bg}"/>`+Array.from({length:9},(_,i)=>{const x=r()*40,y=r()*40,rr=2+r()*4.5,c=i%2?c1:c2;return`<polygon points="${[0,1,2,3,4].map(k=>{const a=k*72+r()*40;const q=rr*(.6+r()*.6);return(x+q*Math.cos(a*Math.PI/180)).toFixed(1)+','+(y+q*Math.sin(a*Math.PI/180)).toFixed(1)}).join(' ')}" fill="${c}"/>`}).join('');break;
   case'waves':t=`<rect width="40" height="40" fill="${bg}"/>${[8,20,32].map((y,i)=>`<path d="M0 ${y} Q10 ${y-9} 20 ${y} T40 ${y}" stroke="${i%2?c2:c1}" stroke-width="3" fill="none"/>`).join('')}`;break;
   case'herringbone':t=`<rect width="40" height="40" fill="${bg}"/>${[2,14,26,38].map((y,i)=>`<path d="M0 ${y+10} L20 ${y} L40 ${y+10}" stroke="${i%2?c2:c1}" stroke-width="4.5" fill="none"/>`).join('')}`;break;
   case'checker':t=`<rect width="40" height="40" fill="${bg}"/><rect width="20" height="20" fill="${c1}"/><rect x="20" y="20" width="20" height="20" fill="${c1}"/>`;break;
   case'leaf':t=`<rect width="40" height="40" fill="${bg}"/><path d="M20 3C31 12 31 27 20 36 9 27 9 12 20 3Z" fill="${c1}"/><path d="M20 8V34" stroke="${c2}" stroke-width="1.5"/><path d="M0 40C6 36 8 30 4 26 0 28-2 34 0 40Z" fill="${c2}" opacity=".6"/><path d="M40 0C34 4 32 10 36 14 40 12 42 6 40 0Z" fill="${c2}" opacity=".6"/>`;break;
   case'scallop':t=`<rect width="40" height="40" fill="${bg}"/><g fill="none" stroke-width="2">${[[0,0],[20,0],[40,0],[10,20],[30,20],[0,40],[20,40],[40,40]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="10" stroke="${c1}"/><circle cx="${x}" cy="${y}" r="6" stroke="${c2}"/>`).join('')}</g>`;break;
   case'arches':t=`<rect width="40" height="40" fill="${bg}"/>${[0,20].map(x=>`<path d="M${x+2} 40V22a8 8 0 0 1 16 0V40z" fill="${c2}" opacity=".45" stroke="${c1}" stroke-width="2.4"/>`).join('')}`;break;
   case'motif':{const ph=(typeof PHOTOS!=='undefined'&&s.motif&&s.motif.photo)?PHOTOS.objects.find(p=>p.id===s.motif.photo):null;t=ph?`<rect width="40" height="40" fill="${bg}"/><image href="${ph.src}" x="3" y="3" width="15" height="15" preserveAspectRatio="xMidYMid meet"/><image href="${ph.src}" x="22" y="22" width="15" height="15" preserveAspectRatio="xMidYMid meet" transform="rotate(10 29.5 29.5)"/><circle cx="30" cy="9" r="1.6" fill="${c1}"/><circle cx="10" cy="31" r="1.6" fill="${c1}"/>`:`<rect width="40" height="40" fill="${bg}"/><g transform="translate(3 3) scale(.17)">${objInner(s.motif)}</g><g transform="translate(23 23) scale(.17) rotate(12 50 50)">${objInner(s.motif)}</g><circle cx="30" cy="9" r="1.6" fill="${c1}"/><circle cx="10" cy="31" r="1.6" fill="${c1}"/>`;break}
   case'tartan':t=`<rect width="40" height="40" fill="${bg}"/><rect y="4" width="40" height="9" fill="${c1}" opacity=".6"/><rect y="23" width="40" height="3.5" fill="${c2}" opacity=".75"/><rect x="4" width="9" height="40" fill="${c1}" opacity=".6"/><rect x="23" width="3.5" height="40" fill="${c2}" opacity=".75"/><rect y="31" width="40" height="1.2" fill="#fff" opacity=".6"/><rect x="31" width="1.2" height="40" fill="#fff" opacity=".6"/>`;break;
   case'lattice':t=`<rect width="40" height="40" fill="${bg}"/><path d="M0 20L20 0L40 20L20 40Z" fill="none" stroke="${c1}" stroke-width="2.6"/><g fill="${c2}"><circle cx="0" cy="20" r="2.8"/><circle cx="40" cy="20" r="2.8"/><circle cx="20" cy="0" r="2.8"/><circle cx="20" cy="40" r="2.8"/><circle cx="20" cy="20" r="1.8"/></g>`;break;
   case'halftone':t=`<rect width="40" height="40" fill="${bg}"/>${[0,1,2,3,4].map(j=>[0,1,2,3,4].map(i=>{const cx=4+i*8+((j&1)?4:0),cy=4+j*8,rr=(1+2.8*(((i+j)%5)/4)).toFixed(2);return`<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${c1}"/>`+((j&1)&&i===4?`<circle cx="${cx-40}" cy="${cy}" r="${rr}" fill="${c1}"/>`:'')}).join('')).join('')}`;break;
   case'memphis':t=`<rect width="40" height="40" fill="${bg}"/><path d="M3 9q3.5-6 7 0t7 0t7 0" stroke="${c1}" stroke-width="2.2" fill="none" stroke-linecap="round"/><polygon points="26,22 37,22 31.5,32" fill="${c2}"/><circle cx="9" cy="29" r="4.2" fill="${c1}"/><circle cx="24" cy="13" r="1.5" fill="${c2}"/><circle cx="34" cy="8" r="1.5" fill="${c2}"/><rect x="16" y="33" width="6" height="2.6" fill="${c2}" transform="rotate(-20 19 34)"/>`;break;
   case'sunburst':t=`<rect width="40" height="40" fill="${bg}"/>${Array.from({length:12},(_,i)=>{const a0=i*30*Math.PI/180,a1=(i*30+15)*Math.PI/180;return`<path d="M20 20L${(20+17*Math.cos(a0)).toFixed(1)} ${(20+17*Math.sin(a0)).toFixed(1)}L${(20+17*Math.cos(a1)).toFixed(1)} ${(20+17*Math.sin(a1)).toFixed(1)}Z" fill="${c1}"/>`}).join('')}<circle cx="20" cy="20" r="4.2" fill="${c2}"/>`;break;
   case'blocks':t=`<rect width="40" height="40" fill="${bg}"/><circle cx="11" cy="11" r="7" fill="${c1}"/><rect x="22" y="22" width="14" height="14" fill="${c2}"/><path d="M23 18a8 8 0 0 1 16 0z" fill="${c1}"/><rect x="3" y="26" width="12" height="3" fill="${c2}"/><rect x="3" y="32" width="12" height="3" fill="${c1}" opacity=".7"/>`;break;
   case'zigzag':t=`<rect width="40" height="40" fill="${bg}"/>${[10,30].map((y,i)=>`<path d="M0 ${y}l5-7 5 7 5-7 5 7 5-7 5 7 5-7 5 7" stroke="${i?c2:c1}" stroke-width="3.2" fill="none" stroke-linejoin="round"/>`).join('')}`;break;
   case'monogram':t=`<rect width="40" height="40" fill="${bg}"/><g fill="none" stroke="${c1}" stroke-width="1.8"><circle cx="14" cy="20" r="8"/><circle cx="26" cy="20" r="8"/></g><circle cx="20" cy="20" r="1.8" fill="${c2}"/><g fill="${c2}"><polygon points="0,0 4,0 0,4"/><polygon points="40,0 36,0 40,4"/><polygon points="0,40 4,40 0,36"/><polygon points="40,40 36,40 40,36"/></g>`;break;
   case'pinstripe':t=`<rect width="40" height="40" fill="${bg}"/>${[2,10,18,26,34].map((x,i)=>`<rect x="${x}" width="${i===2?1.6:.9}" height="40" fill="${i===2?c2:c1}" opacity="${i===2?.9:.75}"/>`).join('')}`;break;
   case'ikat':t=`<defs><filter id="${U}k" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.15"/></filter></defs><rect width="40" height="40" fill="${bg}"/><g filter="url(#${U}k)"><polygon points="20,1 39,20 20,39 1,20" fill="${c1}"/><polygon points="20,9 31,20 20,31 9,20" fill="${bg}"/><polygon points="20,14 26,20 20,26 14,20" fill="${c2}"/><rect x="0" y="18.5" width="4" height="3" fill="${c2}"/><rect x="36" y="18.5" width="4" height="3" fill="${c2}"/></g>`;break;
   case'paisley':t=`<rect width="40" height="40" fill="${bg}"/><g transform="rotate(-28 14 18)"><path d="M14 4C24 4 27 14 22 22C19 27 10 28 8 21C6 15 11 12 15 14C18 16 17 20 14 20" fill="${c1}"/><circle cx="14" cy="14" r="2" fill="${c2}"/></g><g transform="translate(22 20) rotate(150 8 8) scale(.62)"><path d="M14 4C24 4 27 14 22 22C19 27 10 28 8 21C6 15 11 12 15 14C18 16 17 20 14 20" fill="${c2}"/></g><circle cx="35" cy="6" r="1.4" fill="${c1}"/><circle cx="5" cy="35" r="1.4" fill="${c1}"/>`;break;
   case'argyle':t=`<rect width="40" height="40" fill="${bg}"/><polygon points="20,0 40,20 20,40 0,20" fill="${c1}"/><polygon points="20,12 28,20 20,28 12,20" fill="${c2}" opacity=".85"/><path d="M0 0L40 40M40 0L0 40" stroke="${c2}" stroke-width=".8" stroke-dasharray="2 1.6" fill="none"/><g fill="${c2}" opacity=".7"><polygon points="0,0 8,0 0,8"/><polygon points="40,0 32,0 40,8"/><polygon points="0,40 8,40 0,32"/><polygon points="40,40 32,40 40,32"/></g>`;break;
   case'shibori':t=`<defs><filter id="${U}k" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation=".9"/></filter></defs><rect width="40" height="40" fill="${bg}"/><g fill="none" stroke="${c1}" filter="url(#${U}k)"><circle cx="20" cy="20" r="15" stroke-width="3"/><circle cx="20" cy="20" r="9" stroke-width="2.4"/><circle cx="20" cy="20" r="3.4" stroke-width="2" fill="${c1}"/></g><g fill="${c2}" opacity=".5" filter="url(#${U}k)"><circle cx="0" cy="0" r="5"/><circle cx="40" cy="0" r="5"/><circle cx="0" cy="40" r="5"/><circle cx="40" cy="40" r="5"/></g>`;break;
   case'blockprint':t=`<rect width="40" height="40" fill="${bg}"/><g transform="translate(20 20)" fill="${c1}">${[0,90,180,270].map(a=>`<ellipse cx="0" cy="-7" rx="4" ry="6.5" transform="rotate(${a})"/>`).join('')}</g><circle cx="20" cy="20" r="2.6" fill="${c2}"/><g fill="${c2}" opacity=".85"><circle cx="3" cy="3" r="2"/><circle cx="37" cy="3" r="2"/><circle cx="3" cy="37" r="2"/><circle cx="37" cy="37" r="2"/></g>`;break;
   case'damask':t=`<rect width="40" height="40" fill="${bg}"/><path d="M20 3C27 9 27 14 20 20 13 14 13 9 20 3ZM20 20C27 26 27 31 20 37 13 31 13 26 20 20ZM3 20C9 13 14 13 20 20 14 27 9 27 3 20ZM37 20C31 13 26 13 20 20 26 27 31 27 37 20Z" fill="${c1}"/><circle cx="20" cy="20" r="2.6" fill="${c2}"/><g fill="${c2}" opacity=".8"><circle cx="0" cy="0" r="3"/><circle cx="40" cy="0" r="3"/><circle cx="0" cy="40" r="3"/><circle cx="40" cy="40" r="3"/></g>`;break;
   case'ogee':t=`<rect width="40" height="40" fill="${bg}"/><path d="M20 0C27 8 27 12 40 20 27 28 27 32 20 40 13 32 13 28 0 20 13 12 13 8 20 0Z" fill="none" stroke="${c1}" stroke-width="2.4"/><circle cx="20" cy="20" r="3" fill="${c2}"/><g fill="${c2}"><circle cx="0" cy="0" r="2"/><circle cx="40" cy="0" r="2"/><circle cx="0" cy="40" r="2"/><circle cx="40" cy="40" r="2"/></g>`;break;
   case'quatrefoil':t=`<rect width="40" height="40" fill="${bg}"/><g fill="none" stroke="${c1}" stroke-width="2.2"><circle cx="14" cy="14" r="7.5"/><circle cx="26" cy="14" r="7.5"/><circle cx="14" cy="26" r="7.5"/><circle cx="26" cy="26" r="7.5"/></g><rect x="17.2" y="17.2" width="5.6" height="5.6" fill="${c2}" transform="rotate(45 20 20)"/>`;break;
   case'leopard':t=`<rect width="40" height="40" fill="${bg}"/>`+Array.from({length:7},(_,i)=>{const x=(i%3)*14+4+r()*6,y=Math.floor(i/3)*14+4+r()*6,a=r()*180;return`<g transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"><ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="3.4" fill="${c1}"/><ellipse cx="${(x+.5).toFixed(1)}" cy="${y.toFixed(1)}" rx="2.6" ry="1.5" fill="${c2}"/></g>`}).join('');break;
   case'windowpane':t=`<rect width="40" height="40" fill="${bg}"/><path d="M0 20H40M20 0V40" stroke="${c1}" stroke-width="1.5"/><path d="M0 6H40M0 34H40M6 0V40M34 0V40" stroke="${c2}" stroke-width=".7" opacity=".75"/>`;break;
   default:t=EXTRA.pattern[s.kind]?EXTRA.pattern[s.kind](s,{r,U,bg,c1,c2}):`<rect width="40" height="40" fill="${bg}"/>`;
  }
  const k=s.scale||1;
  return`<svg ${NS} viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" preserveAspectRatio="none"><defs>${patDef(U,'t',40,40,t).replace('patternTransform="rotate(0)"',`patternTransform="scale(${k})"`)}</defs><rect width="100%" height="100%" fill="url(#${U}t)"/></svg>`;
}

function bgSVG(s){
  const U='b'+uid(),c=s.colors,W=1200,H=800;let inner='';
  switch(s.kind){
   case'solid':inner=`<rect width="${W}" height="${H}" fill="${c[0]}"/>`;break;
   case'gradient':inner=`<defs><linearGradient id="${U}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${U}a)"/>`;break;
   case'paper':inner=`<defs>${noiseF(U,'n',.8,3,.9,5)}${noiseF(U,'m',.04,2,.8,7)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".07"/><rect width="${W}" height="${H}" filter="url(#${U}m)" opacity=".05"/>`;break;
   case'linen':inner=`<defs>${patDef(U,'p',4,4,`<rect width="4" height="1.2" fill="${adj(c[0],0,0,-.08)}" opacity=".4"/><rect width="1.2" height="4" fill="#fff" opacity=".35"/>`)}${noiseF(U,'n','.9 .04',2,1.4,3)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#${U}p)"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".25"/>`;break;
   case'wash':inner=`<defs><filter id="${U}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="55"/></filter></defs><rect width="${W}" height="${H}" fill="${c[0]}"/><g filter="url(#${U}b)" opacity=".75"><ellipse cx="260" cy="200" rx="300" ry="190" fill="${c[1]}"/><ellipse cx="900" cy="260" rx="280" ry="200" fill="${c[2]||c[1]}"/><ellipse cx="620" cy="650" rx="360" ry="190" fill="${c[3]||c[1]}"/></g>`;break;
   case'grid':inner=`<defs>${patDef(U,'p',40,40,`<path d="M40 0H0V40" fill="none" stroke="${c[1]}" stroke-opacity=".35" stroke-width="1"/>`)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#${U}p)"/>`;break;
   case'dots':inner=`<defs>${patDef(U,'p',26,26,`<circle cx="13" cy="13" r="2.2" fill="${c[1]}" opacity=".5"/>`)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#${U}p)"/>`;break;
   case'dusk':inner=`<defs><linearGradient id="${U}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient>${noiseF(U,'n',.8,2,1,2,'1 1 1')}</defs><rect width="${W}" height="${H}" fill="url(#${U}a)"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".12"/>`;break;
   case'plaster':inner=`<defs>${noiseF(U,'n',.9,3,.9,4)}${noiseF(U,'m',.011,3,1.1,9)}${noiseF(U,'q',.03,2,.9,2,'1 1 1')}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" filter="url(#${U}m)" opacity=".13"/><rect width="${W}" height="${H}" filter="url(#${U}q)" opacity=".1"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".06"/>`;break;
   case'kraft':inner=`<defs>${noiseF(U,'n','.9 .5',3,1,5)}${noiseF(U,'m',.03,2,.8,8)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".16"/><rect width="${W}" height="${H}" filter="url(#${U}m)" opacity=".1"/>`;break;
   case'halftone':{const dots=[];for(let j=0;j<20;j++)for(let i=0;i<30;i++){const rr=Math.max(0,.4+8.6*(1-j/19)*(.6+.4*Math.sin(i*.21)));if(rr<.6)continue;dots.push(`<circle cx="${i*40+((j&1)?20:0)}" cy="${j*40+10}" r="${rr.toFixed(1)}"/>`)}inner=`<rect width="${W}" height="${H}" fill="${c[0]}"/><g fill="${c[1]}" opacity=".55">${dots.join('')}</g>`;break}
   case'weave':inner=`<defs>${patDef(U,'p',6,6,`<rect width="6" height="6" fill="${c[0]}"/><rect width="3" height="3" fill="${c[1]}" opacity=".16"/><rect x="3" y="3" width="3" height="3" fill="${c[1]}" opacity=".16"/><rect x="3" width="3" height="3" fill="#fff" opacity=".12"/>`)}${noiseF(U,'n','.6 .03',2,1.2,3)}</defs><rect width="${W}" height="${H}" fill="${c[0]}"/><rect width="${W}" height="${H}" fill="url(#${U}p)"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".18"/>`;break;
   case'sweep':inner=`<defs><linearGradient id="${U}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".62" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></linearGradient><radialGradient id="${U}r" cx=".5" cy=".28" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${noiseF(U,'n',.8,2,1,2,'1 1 1')}</defs><rect width="${W}" height="${H}" fill="url(#${U}a)"/><rect width="${W}" height="${H}" fill="url(#${U}r)"/><rect width="${W}" height="${H}" filter="url(#${U}n)" opacity=".05"/>`;break;
  }
  if(!inner&&EXTRA.bg[s.kind])inner=EXTRA.bg[s.kind](s,{U,c,W,H});
  return`<svg ${NS} viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${inner}</svg>`;
}

/* ---------- layout engine ---------------------------------------------
   Layouts only ever change x / y / size. Every item keeps its aspect ratio (nothing is cropped, stretched, added, removed or replaced)
   and its own rotation. Sizes stay in proportion to what is on the page now: a big photo stays bigger than a small logo. Free space is
   found around whatever has to stay put (text, locked items, tiny decoration) and the images are packed into it.
   arrange(kind, items, seed, o)
     items: [{id, ar, wt, w, h, x, y}]   ar = width / height; wt = importance by type; w, h, x, y = the current rectangle (optional)
     o: {area:{x,y,w,h}, obstacles:[{x,y,w,h}], shuffle, mirror, quick, allowTilt}
   returns [{id, x, y, w, h, r}]                                                                                                  */
const AREA={x:48,y:48,w:1104,h:704};
const LAYOUTS=[
 {k:'grid',name:'Clean grid',desc:'Tidy rows, order kept, nothing cropped'},
 {k:'mosaic',name:'Mosaic',desc:'Tight and aligned, sizes kept in proportion'},
 {k:'hero',name:'Hero collage',desc:'One big lead image, the rest layered around it'},
 {k:'masonry',name:'Columns',desc:'Tall and short pieces stack in aligned columns'},
 {k:'collage',name:'Layered collage',desc:'Dense and overlapping, cut-outs pinned on top'},
 {k:'airy',name:'Airy',desc:'Generous space around every piece'}
];
const fit=(ar,bw,bh)=>{let w=bw,h=w/ar;if(h>bh){h=bh;w=h*ar}return{w,h}};
const laySum=a=>a.reduce((s,x)=>s+x,0);
const layOverlap=(a,b)=>a.x<b.x+b.w-.01&&b.x<a.x+a.w-.01&&a.y<b.y+b.h-.01&&b.y<a.y+a.h-.01;
const layInflate=(r,d)=>({x:r.x-d,y:r.y-d,w:r.w+2*d,h:r.h+2*d});
function layClip(r,A){const x0=Math.max(r.x,A.x),y0=Math.max(r.y,A.y),x1=Math.min(r.x+r.w,A.x+A.w),y1=Math.min(r.y+r.h,A.y+A.h);return x1>x0&&y1>y0?{x:x0,y:y0,w:x1-x0,h:y1-y0}:null}
function layMerge(rs){ /* rectangles that overlap become one, so there are fewer, bigger obstacles */
  const list=rs.map(r=>({...r}));let again=true;
  while(again){again=false;
    outer:for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){
      if(layOverlap(list[i],list[j])){const a=list[i],b=list[j],x0=Math.min(a.x,b.x),y0=Math.min(a.y,b.y),x1=Math.max(a.x+a.w,b.x+b.w),y1=Math.max(a.y+a.h,b.y+b.h);list[i]={x:x0,y:y0,w:x1-x0,h:y1-y0};list.splice(j,1);again=true;break outer}}}
  return list;
}
/* the biggest empty rectangles of the area once the obstacles are taken out (up to three, none overlapping) */
function layFree(area,obstacles,gap,minSide=70){
  let obs=layMerge(obstacles.map(o=>layClip(layInflate(o,gap/2),area)).filter(Boolean));
  obs.sort((a,b)=>b.w*b.h-a.w*a.h);if(obs.length>22)obs=obs.slice(0,22);
  const uniq=v=>{const seen=new Map();v.forEach(x=>{const k=Math.round(x*10);if(!seen.has(k))seen.set(k,x)});return[...seen.values()].sort((a,b)=>a-b)}; /* the exact edge values are kept, so a region can sit flush against an obstacle */
  const ux=uniq([area.x,area.x+area.w,...obs.flatMap(o=>[o.x,o.x+o.w])]),uy=uniq([area.y,area.y+area.h,...obs.flatMap(o=>[o.y,o.y+o.h])]);
  const blockers=obs.slice(),out=[],total=area.w*area.h;
  for(let k=0;k<3;k++){
    let best=null,bestV=0,bestA=0;
    for(let i=0;i<ux.length;i++)for(let j=i+1;j<ux.length;j++){
      const w=ux[j]-ux[i];if(w<minSide)continue;
      for(let a=0;a<uy.length;a++)for(let b=a+1;b<uy.length;b++){
        const h=uy[b]-uy[a];if(h<minSide)continue;
        const v=w*h*Math.pow(Math.min(w,h)/Math.max(w,h),.35);if(v<=bestV)continue; /* roomy and squarish beats long and thin */
        const r={x:ux[i],y:uy[a],w,h};if(blockers.some(o=>layOverlap(r,o)))continue;
        best=r;bestV=v;bestA=w*h}}
    if(!best||(k>0&&bestA<.12*total))break;
    out.push(best);blockers.push(best);
  }
  return out.length?out:(obs.length&&minSide>30?layFree(area,obstacles,gap,30):[area]);
}
/* Slicing floor plans: every layout is a tree of "side by side" and "one above the other" cuts. With the aspect ratios kept, such a tree
   tiles a block exactly (no waste between pictures), so a random search over trees finds tight, aligned layouts in which each picture's
   size stays proportional to its size on the page now. */
function layMosaic(items,R,rng,quick,mode){
  const n=items.length;
  if(n===1){const f=fit(items[0].ar,R.w,R.h);return[{id:items[0].id,x:R.x+(R.w-f.w)/2,y:R.y+(R.h-f.h)/2,w:f.w,h:f.h}]}
  const Rar=R.w/R.h,ar=items.map(i=>i.ar),tg=items.map(i=>Math.max(1e-6,i.tg));
  const annot=t=>{if(t.i!==undefined){t.A=ar[t.i];return t.A}const a=annot(t.a),b=annot(t.b);t.A=t.c==='v'?a+b:a*b/(a+b);return t.A};
  const place=(t,x,y,w,h,out)=>{
    if(t.i!==undefined){out[t.i]=[x,y,w,h];return}
    if(t.c==='v'){const wa=t.a.A*h;place(t.a,x,y,wa,h,out);place(t.b,x+wa,y,w-wa,h,out)}
    else{const ha=w/t.a.A;place(t.a,x,y,w,ha,out);place(t.b,x,y+ha,w,h-ha,out)}};
  const block=t=>{const A=annot(t);return A>=Rar?{W:R.w,H:R.w/A}:{W:R.h*A,H:R.h}};
  const cost=t=>{
    const{W,H}=block(t),out=new Array(n);place(t,0,0,W,H,out);
    let tot=0,tt=0;for(let k=0;k<n;k++){tot+=out[k][2]*out[k][3];tt+=tg[k]}
    const K=tot/tt;let m=0,m2=0;for(let k=0;k<n;k++){const e=Math.log(out[k][2]*out[k][3]/(tg[k]*K));m+=e;m2+=e*e}
    m/=n;m2/=n;return(1-W*H/(R.w*R.h))*2.4+(m2-m*m);
  };
  const randTree=order=>{
    const rec=(lo,hi)=>{
      if(hi-lo===1)return{i:order[lo]};
      const k=lo+1+Math.floor(rng()*(hi-lo-1)),a=rec(lo,k),b=rec(k,hi);annot(a);annot(b);
      const pv=Math.abs(Math.log((a.A+b.A)/Rar)),ph=Math.abs(Math.log(a.A*b.A/(a.A+b.A)/Rar));
      return{c:(pv<ph)===(rng()<.8)?'v':'h',a,b}};
    return rec(0,order.length)};
  const clone=t=>t.i!==undefined?{i:t.i}:{c:t.c,a:clone(t.a),b:clone(t.b)};
  const collect=(t,acc)=>{acc.push(t);if(t.i===undefined){collect(t.a,acc);collect(t.b,acc)}return acc};
  const mutate=t0=>{
    const t=clone(t0),nodes=collect(t,[]),leaves=nodes.filter(x=>x.i!==undefined),inner=nodes.filter(x=>x.i===undefined),m=rng();
    if(m<.4&&leaves.length>1){const a=leaves[Math.floor(rng()*leaves.length)],b=leaves[Math.floor(rng()*leaves.length)],x=a.i;a.i=b.i;b.i=x}
    else if(m<.75&&inner.length){const x=inner[Math.floor(rng()*inner.length)];x.c=x.c==='v'?'h':'v'}
    else if(inner.length){const x=inner[Math.floor(rng()*inner.length)],s=x.a;x.a=x.b;x.b=s}
    return t};
  /* rows mode: the order is kept and only the row breaks are searched, so the result is justified rows (a "grid") judged by the same cost */
  const rowsTree=sizes=>{let k=0;const rows=sizes.map(sz=>{let t={i:k++};for(let q=1;q<sz;q++)t={c:'v',a:t,b:{i:k++}};return t});const t=rows.reduce((a,b)=>({c:'h',a,b}));t.sizes=sizes;return t};
  const randSizes=()=>{const k=1+Math.floor(rng()*Math.min(n,7)),cuts=shuffled(Array.from({length:n-1},(_,i)=>i+1),rng).slice(0,k-1).sort((a,b)=>a-b),sizes=[];let prev=0;cuts.concat([n]).forEach(c=>{sizes.push(c-prev);prev=c});return sizes};
  const mutSizes=t=>{const z=t.sizes.slice(),m=rng(),i=Math.floor(rng()*z.length);
    if(m<.55&&z.length>1){const j=Math.min(z.length-1,i+1),d=rng()<.5?1:-1;if(z[i]+d>=1&&z[j]-d>=1&&i!==j){z[i]+=d;z[j]-=d}}
    else if(m<.8&&z.length>1){const j=Math.min(z.length-1,i+1);if(i!==j){z[i]+=z[j];z.splice(j,1)}}
    else if(z[i]>1){const a=1+Math.floor(rng()*(z[i]-1));z.splice(i,1,a,z[i]-a)}
    return rowsTree(z)};
  let best=null;const tries=quick?22:80,steps=quick?30:70;
  for(let q=0;q<tries;q++){
    let t=mode==='rows'?rowsTree(randSizes()):randTree(shuffled(items.map((_,i)=>i),rng)),c=cost(t);
    for(let s=0;s<steps;s++){const t2=mode==='rows'?mutSizes(t):mutate(t),c2=cost(t2);if(c2<c){t=t2;c=c2}}
    if(!best||c<best.c)best={t,c}}
  const{W,H}=block(best.t),out=new Array(n);place(best.t,R.x+(R.w-W)/2,R.y+(R.h-H)/2,W,H,out);
  return out.map((r,k)=>({id:items[k].id,x:r[0],y:r[1],w:r[2],h:r[3]}));
}
/* columns of one width; each picture goes under the shortest column */
function layMasonry(items,R,gap,rng,keepOrder){
  const n=items.length;let best=null;
  for(let c=2;c<=Math.min(5,Math.max(2,Math.ceil(n/2)));c++){
    const cw=(R.w-(c-1)*gap)/c;
    for(let trial=0;trial<(keepOrder?1:30);trial++){
      const seq=trial===0?items.slice():shuffled(items.slice(),rng),cols=Array.from({length:c},()=>({y:0,list:[]}));
      seq.forEach(it=>{const col=cols.reduce((b,x)=>x.y<b.y?x:b,cols[0]),h=cw/it.ar;col.list.push({it,h});col.y+=h+gap});
      const sum=cols.map(x=>laySum(x.list.map(e=>e.h))),s=Math.min(1,...cols.map((x,i)=>x.list.length?(R.h-(x.list.length-1)*gap)/sum[i]:1)),
        hs=cols.map((x,i)=>sum[i]*s+Math.max(0,x.list.length-1)*gap),H=Math.max(...hs),Hm=Math.min(...hs),score=Math.abs(Math.log(H/R.h))*.5+(H-Hm)/H*1.2+(s<1?(1-s)*.8:0);
      if(!best||score<best.score)best={score,c,cw,cols,H,s}}}
  const{c,cw,cols,H,s}=best,out=[],x0=R.x+(R.w-(c*cw*s+(c-1)*gap))/2,y0=R.y+(R.h-H)/2;
  cols.forEach((col,ci)=>{let y=y0;col.list.forEach(e=>{out.push({id:e.it.id,x:x0+ci*(cw*s+gap),y,w:cw*s,h:e.h*s});y+=e.h*s+gap})});
  return out;
}
/* hand the items out between regions in proportion to area (the biggest items to the biggest region first) */
function layShare(items,regions){
  const tot=laySum(items.map(i=>i.tg))||1,areaSum=laySum(regions.map(r=>r.w*r.h)),cap=regions.map(r=>r.w*r.h/areaSum*tot),used=regions.map(()=>0),groups=regions.map(R=>({R,its:[]}));
  items.slice().sort((a,b)=>b.tg-a.tg).forEach(it=>{let bi=0,bv=-Infinity;cap.forEach((c,i)=>{const v=c-used[i];if(v>bv){bv=v;bi=i}});groups[bi].its.push(it);used[bi]+=it.tg});
  return groups;
}
/* Layered collage: the way a mood board is really made. Items are dropped one by one onto a raster of the free area, biggest first and cut-outs last.
   Each goes where it covers the most bare page, overlaps its neighbours a little, lines up with an edge, and never hides more than a third of
   anything; cut-outs are pinned across the edges and corners of photos. This is run at several overall sizes and the best result is kept.
   items: [{id, ar, tg, w, h, x0, y0, cutout, rigid, prot}] (tg = wanted area, w/h = current size, x0/y0 = where it is now, prot = the parts that are TEXT,
   as fractions of the item: a caption that travels with its picture). Text is never covered: nothing is laid over a caption, and a caption itself may only touch
   another picture at a corner. A unit with a caption keeps its size, so it is placed first; one that fits nowhere stays where it is and the rest go around it.
   Returns [{id, x, y, w, h, r, z}]. */
const ovArea=(a,b,pad)=>{pad=pad||0;const ix=Math.min(a.x+a.w,b.x+b.w+pad)-Math.max(a.x,b.x-pad),iy=Math.min(a.y+a.h,b.y+b.h+pad)-Math.max(a.y,b.y-pad);return ix>0&&iy>0?ix*iy:0};
const protRects=(it,x,y,w,h)=>(it.prot||[]).map(p=>({x:x+p.fx*w,y:y+p.fy*h,w:p.fw*w,h:p.fh*h}));
function layCollage(items,area,obstacles,rng,o){
  o=o||{};const n=items.length;if(!n)return[];
  const C=Math.max(4,Math.max(area.w,area.h)/100),nx=Math.max(1,Math.ceil(area.w/C)),ny=Math.max(1,Math.ceil(area.h/C)),W1=nx+1;
  const blocked=new Uint8Array(nx*ny),pad=(o.pad||0)+C*.6;
  obstacles.forEach(ob=>{const i0=Math.max(0,Math.floor((ob.x-pad-area.x)/C)),i1=Math.min(nx,Math.ceil((ob.x+ob.w+pad-area.x)/C)),j0=Math.max(0,Math.floor((ob.y-pad-area.y)/C)),j1=Math.min(ny,Math.ceil((ob.y+ob.h+pad-area.y)/C));for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)blocked[j*nx+i]=1});
  let freeCells=0;for(let k=0;k<nx*ny;k++)if(!blocked[k])freeCells++;
  freeCells=Math.max(1,freeCells);
  const prefix=(fn)=>{const ps=new Float32Array((nx+1)*(ny+1));for(let j=0;j<ny;j++){let row=0;for(let i=0;i<nx;i++){row+=fn(i,j);ps[(j+1)*W1+i+1]=ps[j*W1+i+1]+row}}return ps};
  const rect=(ps,i0,j0,i1,j1)=>ps[j1*W1+i1]-ps[j0*W1+i1]-ps[j1*W1+i0]+ps[j0*W1+i0];
  const bps=prefix((i,j)=>blocked[j*nx+i]);
  const LIM=.27,tol=.012*Math.max(area.w,area.h);
  const freeArea=freeCells*C*C,wTotal=items.reduce((s,i)=>s+Math.max(1e-6,i.tg),0);
  const pp=(o.pad||0)*.6,order=items.map((it,idx)=>idx).sort((a,b)=>(items[b].rigid?1:0)-(items[a].rigid?1:0)||(items[a].cutout?1:0)-(items[b].cutout?1:0)||items[b].tg-items[a].tg);
  const maxW=area.w*.78,maxH=area.h*.82;
  function run(K){
    const cover=new Uint8Array(nx*ny),placed=[];let ups=prefix((i,j)=>blocked[j*nx+i]?0:1),viol=0;
    const hero=o.hero?order[0]:-1;
    order.forEach(idx=>{
      const it=items[idx];let w,h;
      if(it.rigid){w=it.w;h=it.h}
      else{let A=Math.max(1e-6,it.tg)/wTotal*K*freeArea*(idx===hero?1.9:1);let ar=it.ar;w=Math.sqrt(A*ar);h=w/ar;
        const base=it.w&&it.h?Math.sqrt(it.w*it.h):0,cur=Math.sqrt(w*h);if(base){const lo=(it.cutout?.6:.5)*base,hi=(it.cutout?1.22:1.65)*base;if(cur<lo){const f=lo/cur;w*=f;h*=f}else if(cur>hi){const f=hi/cur;w*=f;h*=f}}
        if(w>maxW){h*=maxW/w;w=maxW}if(h>maxH){w*=maxH/h;h=maxH}}
      w=Math.min(w,area.w);h=Math.min(h,area.h);
      /* candidate positions: a lattice, plus lines that continue or abut an edge of something already there */
      const cands=[],nxs=11,nys=8;
      for(let a=0;a<=nxs;a++)for(let b=0;b<=nys;b++)cands.push([area.x+(area.w-w)*a/nxs,area.y+(area.h-h)*b/nys]);
      placed.forEach(q=>{const xs=[q.x,q.x+q.w-w,q.x+q.w,q.x-w,q.x+(q.w-w)/2],ys=[q.y,q.y+q.h-h,q.y+q.h,q.y-h,q.y+(q.h-h)/2];
        xs.forEach(x=>ys.forEach(y=>{if(!it.cutout||rng()<.5)cands.push([x,y])}));
        if(it.cutout){[[q.x,q.y],[q.x+q.w,q.y],[q.x,q.y+q.h],[q.x+q.w,q.y+q.h]].forEach(([cx,cy])=>{for(let t=0;t<3;t++)cands.push([cx-w*(.25+.5*rng()),cy-h*(.25+.5*rng())])})}});
      for(let t=0;t<40;t++)cands.push([area.x+rng()*(area.w-w),area.y+rng()*(area.h-h)]);
      let best=[],bestS=-1e9;
      for(let attempt=0;attempt<9&&!best.length;attempt++){
      if(attempt){if(it.rigid)break;w*=.88;h*=.88;cands.length=0;
        for(let a=0;a<=nxs;a++)for(let b=0;b<=nys;b++)cands.push([area.x+(area.w-w)*a/nxs,area.y+(area.h-h)*b/nys]);
        for(let t=0;t<60;t++)cands.push([area.x+rng()*(area.w-w),area.y+rng()*(area.h-h)])}
      for(const[cx,cy0]of cands){
        let x=cx,y=cy0;if(x<area.x-.5||y<area.y-.5||x+w>area.x+area.w+.5||y+h>area.y+area.h+.5)continue;
        x=Math.min(Math.max(x,area.x),area.x+area.w-w);y=Math.min(Math.max(y,area.y),area.y+area.h-h);
        const i0=Math.round((x-area.x)/C),i1=Math.max(i0+1,Math.round((x+w-area.x)/C)),j0=Math.round((y-area.y)/C),j1=Math.max(j0+1,Math.round((y+h-area.y)/C)),cells=(i1-i0)*(j1-j0);
        if(i1>nx||j1>ny)continue;
        if(rect(bps,i0,j0,i1,j1)>0)continue;
        const cand={x,y,w,h},mine=protRects(it,x,y,w,h);
        if(placed.some(q=>q.prot.some(t=>ovArea(cand,t,pp)>0)))continue;                 /* never over a caption that is already down */
        if(mine.length&&placed.some(q=>mine.some(t=>ovArea(t,q,0)>t.w*t.h*.08)))continue;  /* its own caption touches a neighbour at a corner at most */
        const fresh=rect(ups,i0,j0,i1,j1)/cells;
        let ovSum=0,ovPhoto=0,pen=0,al=0;
        for(const q of placed){
          const ix=Math.min(x+w,q.x+q.w)-Math.max(x,q.x),iy=Math.min(y+h,q.y+q.h)-Math.max(y,q.y);
          if(ix>0&&iy>0){const ov=ix*iy,fNew=ov/(w*h),fOld=ov/(q.w*q.h);
            if(it.cutout){if(!q.cut){ovPhoto+=fNew;const hid=q.hid+fOld;if(hid>LIM)pen+=(hid-LIM)*9}else if(Math.max(fNew,fOld)>.22)pen+=(Math.max(fNew,fOld)-.22)*7}
            else{const hid=q.hid+fOld;ovSum+=fNew;if(hid>LIM)pen+=(hid-LIM)*9;if(fNew>.5)pen+=(fNew-.5)*5}}
          if(al<1){if(Math.abs(x-q.x)<tol)al+=.3;if(Math.abs(x+w-q.x-q.w)<tol)al+=.3;if(Math.abs(y-q.y)<tol)al+=.3;if(Math.abs(y+h-q.y-q.h)<tol)al+=.3;if(Math.abs(x-q.x-q.w)<tol||Math.abs(x+w-q.x)<tol)al+=.2;if(Math.abs(y-q.y-q.h)<tol||Math.abs(y+h-q.y)<tol)al+=.2}}
        let s=(it.cutout?.9:3.4)*fresh-pen+Math.min(al,1)*1.3;
        if(it.cutout)s-=Math.abs(Math.min(ovPhoto,.9)-.3)*2.6;else s-=Math.abs(Math.min(ovSum,.8)-.06)*1.4;
        if(idx===hero){const mx=(x+w/2-area.x)/area.w;s-=Math.abs(mx-(o.heroSide||.3))*1.2}
        s+=rng()*.35;
        if(s>bestS){bestS=s;best=[x,y,pen]}
      }
      }
      let stay=false;
      if(!best.length){viol+=2;stay=true;w=it.w||w;h=it.h||h;best=[it.x0!=null?it.x0:area.x,it.y0!=null?it.y0:area.y,1]} /* nowhere free: it stays where it is (never dropped at random onto text), and the rest go around it */
      const[x,y,pen]=best;viol+=pen>.2?pen:0;
      placed.forEach(q=>{const ix=Math.min(x+w,q.x+q.w)-Math.max(x,q.x),iy=Math.min(y+h,q.y+q.h)-Math.max(y,q.y);if(ix>0&&iy>0&&!q.cut||(ix>0&&iy>0&&it.cutout))q.hid+=ix*iy/(q.w*q.h)});
      placed.push({idx,id:it.id,x,y,w,h,cut:!!it.cutout,hid:0,prot:stay?[{x,y,w,h}]:protRects(it,x,y,w,h)});
      const i0=Math.max(0,Math.round((x-area.x)/C)),i1=Math.min(nx,Math.round((x+w-area.x)/C)),j0=Math.max(0,Math.round((y-area.y)/C)),j1=Math.min(ny,Math.round((y+h-area.y)/C));
      for(let j=j0;j<j1;j++)for(let i=i0;i<i1;i++)cover[j*nx+i]=1;
      ups=prefix((i,j)=>blocked[j*nx+i]||cover[j*nx+i]?0:1);
    });
    let covered=0;for(let k=0;k<nx*ny;k++)if(!blocked[k]&&cover[k])covered++;
    const cov=covered/freeCells,hidEx=placed.reduce((s,q)=>s+Math.max(0,q.hid-LIM),0),sumA=placed.reduce((s,q)=>s+q.w*q.h,0),ovl=Math.max(0,sumA/freeArea-cov);
    return{placed,score:4*cov-7*hidEx-viol*1.5-Math.max(0,ovl-.28)*3,cov,hidEx};
  }
  let best=null;
  (o.quick?[1.25,1.08,.94]:[1.4,1.28,1.18,1.09,1.0,.92,.84]).forEach(K=>{const r=run(K);if(!best||r.score>best.score)best=r});
  const rank=new Map();best.placed.forEach((q,i)=>rank.set(q.idx,i));
  return best.placed.map(q=>{const it=items[q.idx],tilt=o.tilt&&it.cutout&&!it.rigid?(rng()-.5)*2*(o.tiltMax||7):0;
    return{id:q.id,x:q.x,y:q.y,w:q.w,h:q.h,r:tilt,z:q.cut?1000+rank.get(q.idx):rank.get(q.idx)}});
}
function arrange(kind,items,seed=1,o={}){
  if(!items.length)return[];
  const rng=mulberry(seed*7919+3);let area=o.area||AREA,obstacles=(o.obstacles||[]).slice();
  const gap0=clamp(Math.min(area.w,area.h)*.018,6,24),gap=gap0*(kind==='airy'?1.8:kind==='collage'?.25:1),quick=!!o.quick;
  const flipX=r=>({...r,x:2*area.x+area.w-r.x-r.w});
  if(o.mirror)obstacles=obstacles.map(flipX);
  const beta={grid:.5,mosaic:.9,hero:1,masonry:.7,collage:.9,airy:.75}[kind]||.9;
  let list=items.map(it=>({...it,tg:Math.pow(it.w&&it.h?it.w*it.h:14400*(it.wt||1),beta)}));
  const band=area.h/5,read=(a,b)=>(Math.round(((a.y||0)-area.y)/band)-Math.round(((b.y||0)-area.y)/band))||((a.x||0)-(b.x||0));
  if(o.shuffle)list=shuffled(list,rng);else if(kind==='grid'||kind==='masonry')list.sort(read);else list.sort((a,b)=>b.tg-a.tg);
  if(kind==='collage'||kind==='hero'){
    const its=list.map(it=>{const at=o.mirror&&it.x!=null?flipX({x:it.x,y:it.y,w:it.w,h:it.h}):it;
      return{id:it.id,ar:it.ar,tg:it.tg,w:it.w,h:it.h,x0:at.x,y0:at.y,cutout:!!it.cutout,rigid:!!it.rigid,prot:(it.prot||[]).map(p=>o.mirror?{...p,fx:1-p.fx-p.fw}:p)}});
    let r=layCollage(its,area,obstacles,rng,{hero:kind==='hero',heroSide:rng()<.5?.28:.72,tilt:o.tilt,tiltMax:o.tiltMax,quick,pad:gap0/2});
    if(o.mirror)r=r.map(flipX);
    /* a tilted cut-out takes a little more room than its frame: if its turned corners would reach text (or a caption), it stays straight */
    const byId=new Map(items.map(it=>[it.id,it])),caps=r.flatMap(p=>protRects(byId.get(p.id)||{},p.x,p.y,p.w,p.h)),text=(o.obstacles||[]).concat(caps);
    r=r.map(p=>{if(!p.r)return p;const t=Math.abs(p.r)*Math.PI/180,c=Math.cos(t),sn=Math.sin(t),bw=p.w*c+p.h*sn,bh=p.w*sn+p.h*c,bb={x:p.x+p.w/2-bw/2,y:p.y+p.h/2-bh/2,w:bw,h:bh};
      return text.some(q=>ovArea(bb,q,2)>0)?{...p,r:0}:p});
    return r.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),w:+p.w.toFixed(2),h:+p.h.toFixed(2),r:o.mirror?-p.r:p.r,z:p.z}));
  }
  const tidy=(ls,obs)=>{
  const regions=layFree(area,obs,gap0),groups=layShare(ls,regions);
  let res=[];
  groups.forEach(g=>{
    if(!g.its.length)return;
    const its=g.its,R=g.R;let part;
    if(kind==='grid')part=layMosaic(o.shuffle?its:ls.filter(x=>its.includes(x)),R,rng,quick,'rows');
    else if(kind==='masonry')part=layMasonry(o.shuffle?its:ls.filter(x=>its.includes(x)),R,gap,rng,!o.shuffle);
    else part=layMosaic(its,R,rng,quick);
    if(kind==='grid'||kind==='mosaic'||kind==='airy'){ /* gutters: every tile gives up half a gap on each side, shape kept */
      part=part.map(r=>{const s=Math.max(.2,Math.min((r.w-gap)/r.w,(r.h-gap)/r.h));return{id:r.id,x:r.x+r.w*(1-s)/2,y:r.y+r.h*(1-s)/2,w:r.w*s,h:r.h*s}})}
    if(kind==='airy'){const cx=R.x+R.w/2,cy=R.y+R.h/2,k=.9;part=part.map(r=>({id:r.id,w:r.w*k,h:r.h*k,x:cx+(r.x+r.w/2-cx)*k-r.w*k/2,y:cy+(r.y+r.h/2-cy)*k-r.h*k/2}))}
    /* never blow the group up to more than ~1.8 times the size things have on the page now */
    const cur=new Map(its.map(i=>[i.id,i])),ratios=part.map(p=>{const i=cur.get(p.id);return i&&i.w&&i.h?Math.sqrt(p.w*p.h/(i.w*i.h)):null}).filter(v=>v!=null).sort((a,b)=>a-b),med=ratios.length?ratios[Math.floor(ratios.length/2)]:1;
    if(med>1.8){const f=1.8/med,cx=R.x+R.w/2,cy=R.y+R.h/2;part=part.map(r=>({id:r.id,w:r.w*f,h:r.h*f,x:cx+(r.x+r.w/2-cx)*f-r.w*f/2,y:cy+(r.y+r.h/2-cy)*f-r.h*f/2}))}
    res=res.concat(part);
  });
  return res};
  /* a picture with a caption keeps its size (its text must not shrink or spill onto anything): it goes where its whole unit fits, centred in its place;
     one that fits nowhere stays where it is and the others are laid out around it */
  let stay=[],res=[];
  for(let pass=0;pass<4;pass++){
    const ls=list.filter(it=>!stay.includes(it)),obs=obstacles.concat(stay.map(it=>{const q={x:it.x,y:it.y,w:it.w,h:it.h};return o.mirror?flipX(q):q})),bad=[];
    res=ls.length?tidy(ls,obs):[];
    res=res.map(p=>{const it=ls.find(i=>i.id===p.id);if(!it||!it.rigid)return p;if(p.w>=it.w-.5&&p.h>=it.h-.5)return{...p,x:p.x+(p.w-it.w)/2,y:p.y+(p.h-it.h)/2,w:it.w,h:it.h};bad.push(it);return p});
    if(!bad.length)break;
    stay=stay.concat(bad);if(pass===3)res=res.filter(p=>!bad.some(b=>b.id===p.id));
  }
  if(o.mirror)res=res.map(flipX);
  res=res.concat(stay.filter(it=>it.x!=null).map(it=>({id:it.id,x:it.x,y:it.y,w:it.w,h:it.h})));
  return res.map(p=>({id:p.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),w:+p.w.toFixed(2),h:+p.h.toFixed(2),r:p.r||0}));
}

/* ---------- export helpers: Adobe Swatch Exchange (.ase) and a store-only ZIP ---------- */
const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'item';
const swatchName=hex=>`Muse ${colourName(hex)} ${hex.replace('#','').toUpperCase()}`;
/* .ase layout (all big-endian): "ASEF", u16 major, u16 minor, u32 blockCount, then blocks of
   u16 type, u32 payloadLength, payload.  0xC001 group start, 0x0001 colour, 0xC002 group end.
   Colour payload: u16 nameLen(incl. null), UTF-16BE name + null, "RGB ", 3 x float32, u16 colourType (2 = normal). */
function makeASE(groups){
  const body=[];let blocks=0;
  const u16=n=>[(n>>8)&255,n&255],u32=n=>[(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255];
  const f32=v=>{const d=new DataView(new ArrayBuffer(4));d.setFloat32(0,v,false);return[...new Uint8Array(d.buffer)]};
  const nm=s=>{const o=u16(s.length+1);for(let i=0;i<s.length;i++)o.push(...u16(s.charCodeAt(i)));o.push(0,0);return o};
  const block=(type,payload)=>{blocks++;body.push(...u16(type),...u32(payload.length),...payload)};
  groups.forEach(g=>{
    block(0xC001,nm(g.name));
    [...new Set(g.colors.map(c=>c.toUpperCase()))].forEach(hex=>{const[r,gg,b]=hex2rgb(hex);block(0x0001,[...nm(swatchName(hex)),82,71,66,32,...f32(r/255),...f32(gg/255),...f32(b/255),...u16(2)])});
    block(0xC002,[]);
  });
  return new Uint8Array([65,83,69,70,...u16(1),...u16(0),...u32(blocks),...body]);
}
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u8=>{let c=0xFFFFFFFF;for(let i=0;i<u8.length;i++)c=CRC_T[(c^u8[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0};
function zipStore(files){ /* files: [{name, data:Uint8Array}] -> Blob (no compression; PNG/JPG are already compressed) */
  const enc=new TextEncoder(),chunks=[],cd=[];let off=0;
  const d=new Date(),dt=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1),dd=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate();
  files.forEach(f=>{
    const nm=enc.encode(f.name),crc=crc32(f.data),sz=f.data.length,lh=new DataView(new ArrayBuffer(30)),ch=new DataView(new ArrayBuffer(46));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,dt,true);lh.setUint16(12,dd,true);lh.setUint32(14,crc,true);lh.setUint32(18,sz,true);lh.setUint32(22,sz,true);lh.setUint16(26,nm.length,true);lh.setUint16(28,0,true);
    chunks.push(new Uint8Array(lh.buffer),nm,f.data);
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,dt,true);ch.setUint16(14,dd,true);ch.setUint32(16,crc,true);ch.setUint32(20,sz,true);ch.setUint32(24,sz,true);ch.setUint16(28,nm.length,true);ch.setUint32(42,off,true);
    cd.push(new Uint8Array(ch.buffer),nm);off+=30+nm.length+sz;
  });
  const cdSize=cd.reduce((a,c)=>a+c.length,0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
  return new Blob([...chunks,...cd,new Uint8Array(end.buffer)],{type:'application/zip'});
}

/* ---------- references: Harvard / APA 7 / MLA 9 (pure functions) ----------
   A source looks like {platform:'pinterest'|'website'|'photo'|'own'|'other'|'library'|'generated', publisher, creator, title, url, site, year, accessed:'YYYY-MM-DD',
   and for library photos: author, provider, sourceUrl, license, licenseUrl}. Formats follow the common patterns; students should check their own guide. */
const REF_STYLES=[['harvard','Harvard'],['apa','APA 7'],['mla','MLA 9']];
const MONTHS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const MONTHS_MLA=['Jan.','Feb.','Mar.','Apr.','May','June','July','Aug.','Sept.','Oct.','Nov.','Dec.'];
function fmtDate(iso,style){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(iso||'');if(!m)return'';const d=+m[3],mo=+m[2]-1;return style==='mla'?`${d} ${MONTHS_MLA[mo]} ${m[1]}`:`${d} ${MONTHS[mo]} ${m[1]}`}
function refWho(s){return s.creator||s.author||s.publisher||s.site||'Unknown'}
/* how complete a reference is: 'full' (who + title + a link, or a library / own work entry), 'part' (title and one of who / link) or 'thin' (nothing to say where it came from) */
function refQuality(s){
  if(!s)return'thin';
  if(s.platform==='library'||s.platform==='generated'||s.platform==='own')return'full';
  const who=!!(s.creator||s.author||s.publisher||s.site),link=!!(s.url||s.sourceUrl)&&!(s.platform==='pinterest'&&!/\/pin\/|(^|\/\/)pin\.it\//i.test(s.url||'')),title=!!s.title;
  if(who&&link&&title)return'full';
  if(title&&(who||link))return'part';
  return'thin';
}
const refComplete=s=>refQuality(s)!=='thin';
/* What can be worked out about an image from the file itself: its name, the details embedded in it, and (Mac) the web address macOS recorded when
   it was downloaded. This fills a reference in without asking; anything the person types wins over it. info: {name, from:[urls], xmp:{author,title,rights,url,desc,date}, created, modified} */
const SITE_NAMES=[[/pinterest\.|pinimg\.com|(^|[./])pin\.it/i,'Pinterest'],[/instagram\./i,'Instagram'],[/tumblr\./i,'Tumblr'],[/behance\./i,'Behance'],[/unsplash\./i,'Unsplash'],[/pexels\./i,'Pexels'],[/flickr\./i,'Flickr'],[/wikimedia\.|wikipedia\./i,'Wikimedia Commons'],[/gettyimages\./i,'Getty Images'],[/shutterstock\./i,'Shutterstock'],[/stock\.adobe\./i,'Adobe Stock'],[/google\./i,'Google Images']];
const GENERIC_NAME=/^(images?|download(ed)?|unnamed|untitled|screenshot|screen ?shot|img|dsc|photo|pic|picture|file|new|copy|index|thumb(nail)?)(\s|$|\d)/i;
function refHost(u){try{return new URL(u).hostname.replace(/^www\./,'')}catch(e){return''}}
function refSite(urls){const all=urls.join(' ');for(const[re,n]of SITE_NAMES)if(re.test(all))return n;return refHost(urls[0]||'')}
function refPickUrl(urls){
  const clean=u=>u.replace(/[?#].*$/,''),isImg=u=>/\.(jpe?g|png|gif|webp|svg|avif|bmp|tiff?)$/i.test(clean(u)),isHome=u=>/^https?:\/\/[^/]+\/?$/.test(clean(u))&&/google\.|bing\.|duckduckgo\.|yahoo\./i.test(u);
  const pages=urls.filter(u=>!isHome(u)),pin=pages.find(u=>/pinterest\.[a-z.]+\/pin\//i.test(u));
  if(pin)return clean(pin);
  const page=pages.find(u=>!isImg(u));if(page)return clean(page);
  return pages[0]?clean(pages[0]):'';
}
function refNameToTitle(n,keepGeneric){
  let t=String(n||'');try{t=decodeURIComponent(t)}catch(e){}
  t=t.replace(/\.[a-z0-9]{2,5}$/i,'').replace(/[_+]+/g,' ').replace(/-+/g,' ').replace(keepGeneric?/$^/:/\s*\(\d+\)\s*$/,'').replace(/\s+copy(\s*\d+)?$/i,'').replace(/\b\d{2,5}\s*x\s*\d{2,5}\b/g,'').replace(/@\dx/g,'').replace(/\b[0-9a-f]{12,}\b/gi,'').replace(/\s+/g,' ').trim();
  if(!t||(GENERIC_NAME.test(t)&&!keepGeneric))return'';
  return t.charAt(0).toUpperCase()+t.slice(1);
}
function autoSource(info){
  info=info||{};const x=info.xmp||{},urls=(info.from||[]).filter(u=>/^https?:/i.test(u)),url=refPickUrl(urls)||x.url||'',site=(urls.length||url)?refSite(urls.length?urls:[url]):'',pin=site==='Pinterest';
  return{platform:pin?'pinterest':(url?'website':'other'),auto:true,creator:x.author||'',publisher:pin?'Pinterest':'',site,title:x.title||refNameToTitle(info.name)||refNameToTitle(info.name,true),url,
    year:((x.date||'').match(/^\d{4}/)||[''])[0],accessed:info.created||info.modified||new Date().toISOString().slice(0,10),rights:x.rights||''};
}
function formatRef(s,style='harvard'){
  const e=esc,yr=s.year?e(s.year):'n.d.',who=e(refWho(s)),title=e(s.title||'Untitled image'),url=e(s.url||s.sourceUrl||''),dmy=fmtDate(s.accessed,'dmy'),mla=fmtDate(s.accessed,'mla');
  const prov=e(s.provider||s.site||''),pinnedBy=s.platform==='pinterest'&&s.creator&&s.publisher&&s.creator!==s.publisher?` Pinned by ${e(s.publisher)}.`:'';
  const lic=s.license?` Licence: ${e(s.license)}${s.licenseUrl?` (${e(s.licenseUrl)})`:''}.`:'',thin=refQuality(s)==='thin',showProv=prov&&prov!==who;
  const avail=url?` Available at: ${url}${dmy?` (Accessed: ${dmy})`:''}.`:'',noSrc=thin?' Source not recorded.':'';
  let t='';
  if(style==='apa'){
    if(s.platform==='pinterest')t=`${who}. (${yr}). <i>${title}</i> [Image attached]. Pinterest.${pinnedBy} ${url}`;
    else if(s.platform==='library')t=`${who}. (${yr}). <i>${title}</i> [${s.kind==='object'?'Museum object':'Photograph'}]. ${prov}. ${url}${s.license?` (${e(s.license)})`:''}`;
    else if(s.platform==='photo')t=`${who}. (${yr}). <i>${title}</i> [Photograph]. ${url}`;
    else if(s.platform==='own')t=`Own work. (${yr}). <i>${title}</i> [Photograph].`;
    else t=`${who}. (${yr}). <i>${title}</i> [Image]. ${showProv?prov+'. ':''}${url}${noSrc}`;
  }else if(style==='mla'){
    const cont=s.platform==='pinterest'?'Pinterest':(s.platform==='library'?prov:(prov&&prov!==who?prov:''));
    if(s.platform==='own')t=`Own work. "${title}." ${yr==='n.d.'?'':yr+'.'}`;
    else t=`${who}. "${title}." ${cont?`<i>${cont}</i>, `:''}${yr==='n.d.'?'':yr+(url?', ':'.')}${url}${url?'.':''}${pinnedBy}${s.platform==='library'&&s.license?' '+e(s.license)+'.':''}${url&&mla?` Accessed ${mla}.`:''}${noSrc}`;
  }else{
    if(s.platform==='pinterest')t=`${who} (${yr}) <i>${title}</i> [Pinterest].${pinnedBy}${avail}${noSrc}`;
    else if(s.platform==='library')t=`${who} (${yr}) <i>${title}</i> [${s.kind==='object'?'Museum object':'Photograph'}]. ${prov}. Available at: ${url}${dmy?` (Accessed: ${dmy})`:''}.${lic}`;
    else if(s.platform==='photo')t=`${who} (${yr}) <i>${title}</i> [Photograph].${avail}`;
    else if(s.platform==='own')t=`Own work (${yr}) <i>${title}</i>.`;
    else t=`${who} (${yr}) <i>${title}</i> [Online image].${showProv?' '+prov+'.':''}${avail}${noSrc}`;
  }
  if(s.modified&&s.platform==='library')t+=' Colours adjusted from the original.';
  return t.replace(/\s+/g,' ').replace(/\.\./g,'.').replace(/\.\s*\./g,'.').replace(/\s+\./g,'.').replace(/,\s*\./g,'.').trim();
}
const refPlain=h=>h.replace(/<[^>]+>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
function normalisePinUrl(u){u=(u||'').trim();const m=/pinterest\.[a-z.]+\/pin\/(\d+)/i.exec(u);return m?`https://www.pinterest.com/pin/${m[1]}/`:u}

/* One line per suggestion saying what it is FOR in the chosen discipline. */
const DISC_KEY={fashion:'f',fbranding:'b',textiles:'t',interiors:'i',comms:'c'};
const USE={
 fabric:{
  gabardine:{f:'Trench coats, chinos and tailored trousers'},
  crepe:{f:'Fluid dresses, blouses and scarves'},
  sequin:{f:'Eveningwear and statement pieces'},
  hopsack:{i:'Textured upholstery and cushions'},
  hessian:{i:'Natural wall coverings and rustic accents'},
  waffle:{t:'Honeycomb weave for towels and throws'},
  terry:{t:'Looped pile weave'},
  ticking:{t:'Narrow warp stripe on a plain ground'},
  herring:{t:'Twill reversing direction in bands'},
  grosgrain:{b:'Ribbon, bag handles and hat bands'},
  foil:{b:'Hot-foil stamping and gift wrap'},
  kraft:{c:'Packaging, mailers and recycled print stocks'},
  paper:{c:'Uncoated stock for editorial layouts'},
  board:{c:'Corrugated packaging and shipping boxes'},
  news:{c:'Newsprint for zines, collage and retro layouts'},
  silk:{f:'Eveningwear, blouses and linings',b:'Scarves, tissue and linings',t:'Satin weave in filament silk'},
  tweed:{f:'Jackets, skirts and coats',t:'Twill weave with flecked yarns',i:'Upholstery and cushions'},
  denim:{f:'Jeans, jackets and workwear',t:'3/1 twill with an indigo warp',c:'Rugged, honest texture for layouts'},
  velvet:{f:'Evening coats and trousers',b:'Gift boxes and display plinths',t:'Cut-pile weave, crushed finish',i:'Sofas and drapes'},
  leather:{f:'Bags, belts and shoes',b:'Tags, wallets and packaging',t:'Grained surface, tanned hide',i:'Armchairs and desk tops',c:'Embossed covers and cases'},
  lace:{f:'Bridal, lingerie and trims',t:'Openwork net with raised motifs'},
  knit:{f:'Knitwear and jersey',t:'Rib and stocking stitch',i:'Throws and pouffes'},
  cord:{f:'Trousers and jackets',t:'Ridged wale pile weave',i:'Sofas and cushions',c:'Ridged print-finish idea'},
  jacquard:{f:'Brocade jackets and linings',b:'Monogram linings and ribbon',t:'Pattern woven in, tone on tone',i:'Curtains and cushions',c:'Pattern as texture'},
  gingham:{f:'Shirts and summer dresses',t:'Yarn-dyed check'},
  linen:{f:'Shirts, dresses and summer tailoring',b:'Garment bags and swing tags',t:'Plain weave in slubby flax yarn',i:'Curtains and light upholstery',c:'Book cloth and set dressing'},
  canvas:{b:'Tote and shopping bags',t:'Heavy plain weave',i:'Blinds and loose covers',c:'Matte, paper-like surface'},
  felt:{b:'Swing tags and pouches',t:'Pressed fibre, not woven',i:'Acoustic panels and rugs',c:'Soft, matte props'},
  boucle:{b:'Statement packaging inserts',t:'Looped, nubby yarn',i:'Chairs and sofas',c:'Soft tactile background'},
  seer:{f:'Summer shirts, dresses and shorts',t:'Puckered stripe in cotton'}
 },
 object:{
  typewriter:{c:'Copy-led layouts and writing campaigns'},
  camera:{c:'Photography and documentary storytelling'},
  telephone:{c:'Call-to-action and contact cue'},
  horn:{c:'Announcement and launch motif'},
  bell:{c:'Alert and reminder motif'},
  inkwell:{c:'Writing, letters and lettering'},
  globe:{c:'Global reach and travel campaigns'},
  box:{b:'Gift box and packaging reference'},
  ring:{b:'Monogram and signet-mark cue'},
  thimble:{t:'Sewing tool for process boards'},
  shuttle:{t:'Weaving tool: warp and weft'},
  pillow:{t:'Bobbin lace making'},
  sewingbox:{t:'Notions and thread storage'},
  pincushion:{t:'Pins and needlework detail'},
  frame:{t:'Embroidery and stitch samples'},
  gloves:{f:'Accessory for the styling edit'},
  brooch:{f:'Jewellery and lapel detail'},
  purse:{f:'Small leather goods and evening bags'},
  parasol:{f:'Seasonal accessory with lace detail'},
  stool:{i:'Occasional seating'},
  table:{i:'Furniture: side and console tables'},
  bag:{f:'Accessory: day-to-evening bag',b:'Shopping bag and product shape',c:'Merch tote and packaging mock-up'},
  shoe:{f:'Footwear shape and heel reference'},
  necklace:{f:'Jewellery for styling and trims',b:'Jewellery line and hang-tag cue',t:'Bead and chain rhythm as a stripe'},
  glasses:{f:'Eyewear for the styling edit',b:'Campaign prop',c:'Prop for editorial layouts'},
  fan:{f:'Vintage accessory with painted detail',b:'Heritage motif for prints',t:'Painted panels and border motifs'},
  button:{f:'Trim: closure and detailing',b:'Hardware and logo-stamp cue',t:'Rosette form for dot and star repeats',c:'Call-to-action motif'},
  scissors:{f:'Tailoring tool for process boards',t:'Making tool for process boards',c:'Cut-and-paste craft campaigns'},
  mirror:{f:'Dressing-room prop, ornate frame',b:'Fitting-room and window prop',t:'Ornate frame, symmetrical motif',i:'Reflects light and frames a wall'},
  perfume:{f:'Fragrance tie-in for the collection',b:'Fragrance and packaging reference',t:'Filigree detail for lace and trims'},
  candle:{b:'Boutique ambience, scented candle',i:'Ambient light and mantel styling'},
  book:{b:'Lookbook and brand-book cue',i:'Shelf styling and colour blocks',c:'Editorial and publishing cue'},
  key:{b:'Monogram and hardware motif',t:'Silhouette for novelty prints',c:'Icon for access, reveal and launch'},
  vase:{t:'Painted porcelain: floral motif source',i:'Décor for shelf and tabletop'},
  teapot:{t:'Enamel and painted motifs to draw from',i:'Kitchen and dining display'},
  mug:{t:'Transfer-print scenes as repeat sources',i:'Tabletop styling',c:'Merch and product mock-up'},
  chair:{i:'Seating: shape and upholstery'},
  lamp:{i:'Lighting: shade and glow'},
  clock:{i:'Statement piece for a mantel',c:'Time-based campaign icon'}
 },
 pattern:{
  halftone:{c:'Print-screen texture for posters'},
  memphis:{c:'Playful shapes for social tiles'},
  sunburst:{c:'Rays for retro badges and backgrounds'},
  blocks:{c:'Bauhaus-style layout blocks'},
  zigzag:{c:'High-energy edge and divider'},
  monogram:{b:'Monogram print for tissue and linings'},
  pinstripe:{b:'Fine stripe for tissue and bags'},
  ikat:{t:'Resist-dyed warp, soft-edged motif'},
  paisley:{t:'Teardrop motif for scarves and shawls'},
  argyle:{t:'Diamond intarsia for knitwear'},
  shibori:{t:'Tie-dye resist rings'},
  blockprint:{t:'Hand block-printed flower repeat'},
  damask:{i:'Wallpaper and curtains'},
  ogee:{i:'Trellis wallpaper and rugs'},
  quatrefoil:{i:'Tile, rug and cushion repeat'},
  leopard:{f:'Animal print for coats and scarves'},
  windowpane:{f:'Tailored check for suits and shirting'},
  motif:{f:'Your own accessory as a printed repeat for linings and scarves',b:'Your object as a brand monogram for tissue paper and linings',t:'A repeat drawn from an object on your board; export a seamless tile',i:'Your object as a wallpaper or rug repeat',c:'A graphic repeat from your own object for backgrounds and packaging'},
  houndstooth:{f:'Tailoring print for coats and suits',t:'Broken-check twill'},
  herringbone:{f:'Suiting weave for jackets and trousers',t:'Broken-twill weave',i:'Parquet or tile layout'},
  gingham:{f:'Shirts and summer dresses',t:'Yarn-dyed check'},
  stripes:{f:'Breton tops and shirting',b:'Bag and ribbon stripe',t:'Warp-stripe repeat',i:'Wallpaper and awning stripe',c:'Bold bands for banners'},
  floral:{f:'Dresses and blouses',t:'Print repeat, half-drop ready',i:'Curtains and cushions'},
  tartan:{f:'Kilts, skirts and scarves',t:'Plaid with overchecks'},
  polka:{f:'Vintage dresses and scarves',b:'Playful accent pattern',t:'Spot print',c:'Playful sticker and packaging dots'},
  checker:{f:'Streetwear and knit intarsia',t:'Block check',i:'Floor tile layout',c:'Retro grid for posters'},
  leaf:{f:'Resort and summer prints',b:'Botanical identity for tissue paper',t:'Botanical print',i:'Botanical wallpaper'},
  arches:{b:'Monogram-style repeat for linings',t:'Bold geometric print',i:'Wallpaper or tile repeat',c:'Gateway shapes for layouts'},
  geometric:{b:'Brand pattern for tissue and boxes',t:'Jacquard-ready motif',i:'Rug and tile pattern',c:'Background for social tiles'},
  scallop:{b:'Soft edge motif for packaging',t:'Fish-scale motif',i:'Tile and headboard shape',c:'Badge and label edge'},
  lattice:{b:'Heritage trellis for linings',t:'Trellis jacquard',i:'Trellis wallpaper'},
  terrazzo:{b:'Modern surface for displays',t:'Speckle print',i:'Floor and worktop surface',c:'Speckle texture for backgrounds'},
  waves:{t:'Ombré wave print',i:'Soft wall-mural motif',c:'Motion lines for headers'}
 },
 picture:{
  fashion:{f:'Styled accessories, editorial flat lay',b:'Campaign flat lay and accessories',c:'Editorial style reference'},
  wardrobe:{f:'The rail: how pieces hang together',t:'Garment end-use for the cloth'},
  textile:{f:'Fabric drape and sheen',b:'Material and drape for lookbooks',t:'Drape and hand of the cloth'},
  city:{f:'Urban street mood for the collection',c:'Urban imagery for campaigns'},
  floral:{f:'Seasonal print inspiration',b:'Soft brand mood, packaging flowers',t:'Print and motif inspiration',i:'Arrangements and soft colour'},
  forest:{f:'Autumn palette and texture',t:'Natural dye and leaf colours',i:'Biophilic greens and wood'},
  studio:{b:'Still-life product styling',i:'Tabletop and shelf styling',c:'Clean product-shot styling'},
  poster:{b:'Typography and layout reference',c:'Layout and typography reference'},
  dunes:{b:'Minimal, sun-washed brand world',i:'Warm, calm colour scheme'},
  window:{b:'Boutique interior and light',i:'Room, light and layout'},
  weave:{t:'Weave structure and colour'},
  abstract:{t:'Colour blocking for colourways',c:'Bold colour and graffiti energy'},
  sea:{i:'Cool, airy colour scheme'}
 }
};

/* ---------- recolour -----------------------------------------------------------------
   Suggestions (never the user's own images) can be brought into the page's palette: cloth and backdrops
   take a new colour, patterns become shades of one colour, and cut-out photos have their MAIN colour
   swapped while their shading and other colours are kept. */
const RC_PRESETS=[['Pink','#E8809F'],['Red','#C9403A'],['Orange','#E0803A'],['Yellow','#E3BE3F'],['Green','#5E9A5E'],['Teal','#3E9A9A'],['Blue','#4A6FC4'],['Purple','#8B5FBF']];
const angDiff=(a,b)=>{let d=(a-b)%360;if(d>180)d-=360;if(d<-180)d+=360;return d};
const smooth01=(e0,e1,x)=>{const t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)};
function shadesOf(hex){const[h,s]=toHSL(hex),ss=clamp(s,.28,.85);return{bg:hsl(h,ss*.32,.93),c1:hsl(h,ss,.5),c2:hsl(h,ss*.9,.27)}}
function shadesLadder(hex,n){const[h,s]=toHSL(hex),ss=clamp(s,.25,.8),L=[.92,.62,.34,.78];return Array.from({length:n},(_,i)=>hsl(h,i?ss:ss*.3,L[i%4]))}
let _h=0,_s=0,_l=0,_r=0,_g=0,_b=0;
function _rgbHsl(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;_l=(mx+mn)/2;if(!d){_h=0;_s=0;return}_s=_l>.5?d/(2-mx-mn):d/(mx+mn);_h=(mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4)*60}
function _hslRgb(h,s,l){h=((h%360)+360)%360;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;let r,g,b;if(h<60){r=c;g=x;b=0}else if(h<120){r=x;g=c;b=0}else if(h<180){r=0;g=c;b=x}else if(h<240){r=0;g=x;b=c}else if(h<300){r=x;g=0;b=c}else{r=c;g=0;b=x}_r=(r+m)*255;_g=(g+m)*255;_b=(b+m)*255}
/* tint = {c: target colour, k: amount 0..1, m: 'swap' | 'tint' | undefined (auto: swap when the item has a clear main colour)} */
const _rcPrep=new Map();
function rcPrepare(key,im){ /* one-off per photo: pixels in hue/saturation/lightness plus the item's main colours, so every later recolour is quick */
  let P=_rcPrep.get(key);if(P)return P;
  const W=im.naturalWidth,H=im.naturalHeight,N=W*H,cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
  const px=cx.getImageData(0,0,W,H).data,hs=new Float32Array(N*3);
  for(let j=0,i=0;j<N;j++,i+=4){_rgbHsl(px[i],px[i+1],px[i+2]);hs[j*3]=_h;hs[j*3+1]=_s;hs[j*3+2]=_l}
  /* main colours: colourful, mid-tone, opaque pixels vote by hue; area counts most, saturation only a little */
  const bins=new Float32Array(36),cnt=new Float32Array(36),bx=new Float32Array(36),by=new Float32Array(36),bs=new Float32Array(36),bl=new Float32Array(36);let opaque=0;
  for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){const j=y*W+x;if(px[j*4+3]<128)continue;opaque++;const h=hs[j*3],s=hs[j*3+1],l=hs[j*3+2];if(s<.14||l<.12||l>.9)continue;const w=Math.sqrt(s)*(1-.6*Math.abs(2*l-1)),b=Math.floor(h/10)%36,a=h*Math.PI/180;bins[b]+=w;cnt[b]++;bs[b]+=w*s;bl[b]+=w*l;bx[b]+=w*Math.cos(a);by[b]+=w*Math.sin(a)}
  const sm=new Float32Array(36);for(let b=0;b<36;b++)sm[b]=bins[(b+35)%36]+2*bins[b]+bins[(b+1)%36];
  const taken=new Uint8Array(36),clusters=[];
  for(let n=0;n<3;n++){let pk=-1,pw=0;for(let b=0;b<36;b++)if(!taken[b]&&sm[b]>pw){pw=sm[b];pk=b}if(pk<0)break;
    let wx=0,wy=0,ws=0,wl=0,ww=0,nn=0;for(let o=-2;o<=2;o++){const b=(pk+o+36)%36;wx+=bx[b];wy+=by[b];ws+=bs[b];wl+=bl[b];ww+=bins[b];nn+=cnt[b]}
    for(let o=-3;o<=3;o++)taken[(pk+o+36)%36]=1;
    if(ww<=0)break;const c={h0:(Math.atan2(wy,wx)*180/Math.PI+360)%360,s0:ws/ww,l0:wl/ww,cov:nn/Math.max(1,opaque)};
    clusters.push(c)}
  clusters.sort((p,q)=>q.cov-p.cov);for(let i=clusters.length-1;i>0;i--)if(clusters[i].cov<.04||clusters[i].cov<.2*clusters[0].cov)clusters.splice(i,1); /* the colour covering the most area comes first */
  P={W,H,N,px,hs,cv,cx,clusters};_rcPrep.set(key,P);if(_rcPrep.size>8)_rcPrep.delete(_rcPrep.keys().next().value);return P;
}
function recolorImage(im,tint,mime,key){
  const P=rcPrepare(key||im.src.slice(-64),im),{W,H,N,px,hs,cx,cv,clusters}=P,k=clamp(tint.k==null?1:tint.k,0,1),[ht,stRaw,lt]=toHSL(tint.c),stT=clamp(stRaw,.14,.95);
  const C=clusters[Math.min(tint.from||0,clusters.length-1)]||{h0:0,s0:.5,l0:.5,cov:0};
  /* swap: turn the hues near the chosen main colour (soft edge) and keep the shading; tint: colourise everything a little */
  const swap=tint.m==='swap'||(tint.m!=='tint'&&C.cov>=.08&&C.s0>=.22),h0=C.h0,sh=angDiff(ht,h0),sR=clamp(stT/Math.max(.08,C.s0),.6,2.2),dl=lt-C.l0,out=new Uint8ClampedArray(px),others=clusters.filter(c=>c!==C).map(c=>c.h0);
  for(let j=0,i=0;j<N;j++,i+=4){
    if(!px[i+3])continue;const h=hs[j*3],s=hs[j*3+1],l=hs[j*3+2];
    if(swap){const dh=Math.abs(angDiff(h,h0));let nd=1e9;for(const o of others){const d=Math.abs(angDiff(h,o));if(d<nd)nd=d} /* a pixel nearer another main colour belongs to that colour */
      const wp=(1-smooth01(25,60,dh))*smooth01(-8,8,nd-dh)*smooth01(.06,.22,s)*k;if(wp<.004)continue;_hslRgb(h+sh*wp,clamp(s*(1+(sR-1)*wp),0,1),clamp(l+dl*wp*.75,0,1));out[i]=_r;out[i+1]=_g;out[i+2]=_b}
    else{const amt=k*(1-.45*Math.abs(2*l-1));if(amt<.004)continue;_hslRgb(ht,Math.max(s*.55,stT*.8),clamp(l+(lt-.5)*.2,0,1));out[i]=px[i]+(_r-px[i])*amt;out[i+1]=px[i+1]+(_g-px[i+1])*amt;out[i+2]=px[i+2]+(_b-px[i+2])*amt}
  }
  cx.putImageData(new ImageData(out,W,H),0,0);
  return cv.toDataURL(mime==='image/jpeg'?'image/jpeg':'image/png',.92);
}
/* one colour through the same 'tint' maths (used when a recoloured photo's palette feeds the page analysis) */
function tintHex(hex,tint){const k=clamp(tint.k==null?1:tint.k,0,1),[ht,st0,lt]=toHSL(tint.c),stT=clamp(st0,.14,.95),[r,g,b]=hex2rgb(hex);_rgbHsl(r,g,b);const s=_s,l=_l,amt=k*(1-.45*Math.abs(2*l-1));_hslRgb(ht,Math.max(s*.55,stT*.8),clamp(l+(lt-.5)*.2,0,1));return rgb2hex(r+(_r-r)*amt,g+(_g-g)*amt,b+(_b-b)*amt)}
