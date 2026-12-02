/* A stand-in for InDesign, so the real panel code and the real host.jsx can be exercised in an ordinary browser.
   It mimics only what host.jsx uses: one document with one A4-landscape spread, frames with labels, place / resize / move / export,
   a Swatches list, layers, selection and Undo grouping. It cannot prove InDesign's own behaviour; it proves our logic and protocol. */
(function(){
  const enumLike=()=>new Proxy({}, {get:(_,k)=>String(k)});
  ['PageSideOptions','MeasurementUnits','ScriptLanguage','UndoModes','LocationOptions','FitOptions','ExportFormat','JPEGOptionsQuality','CoordinateSpaces','AnchorPoint','ResizeMethods','ColorModel','ColorSpace'].forEach(n=>window[n]=enumLike());

  /* ?win=1 makes the stand-in behave like Windows as far as paths go: file:///C:/... URLs from CEP, backslash paths from InDesign (fsName),
     either slash accepted by the file system, and a slash in front of the drive letter ("/C:/...") is not a path. */
  const WIN=/[?&]win=1\b/.test(location.search);
  const K=p=>WIN?String(p).replace(/\\/g,'/'):String(p);                    // the key a path is stored under
  const badPath=p=>WIN&&/^\/[A-Za-z]:/.test(K(p));                          // "/C:/Users/..." does not exist on Windows
  const nat=p=>WIN?K(p).replace(/\//g,'\\'):String(p);                     // what InDesign calls fsName: backslashes on Windows
  const parent=p=>K(p).replace(/\/[^/]*$/,'');
  const FS=new Map(),DIRS=new Set(WIN?['C:','C:/Users','C:/Users/Test User','C:/Users/Test User/AppData','C:/Users/Test User/AppData/Roaming']:['/mock']),log=[];   // in-memory file system for cep.fs, and a log of what the host did
  const base=p=>String(p).replace(/\\/g,'/').split('/').pop();
  window.File=function(p){if(!(this instanceof File))return new File(p);this.fsName=nat(p);Object.defineProperty(this,'exists',{get:()=>!badPath(p)&&FS.has(K(p))});this.created=new Date(2026,10,3);this.modified=new Date(2026,10,3);
    const zi=/^(.*):Zone\.Identifier$/.exec(String(p));   // Windows keeps where a download came from in this stream
    const png=/\.png$/i.test(String(p));
    this.open=()=>!!zi||png;this.close=()=>true;
    this.read=n=>{if(png){const name=base(p),ct=(window.MOCK&&MOCK.alpha&&MOCK.alpha[name])?6:2;return String.fromCharCode(137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,1,0,0,0,1,0,8,ct,0,0,0)}if(!zi)return'';const u=(window.MOCK&&MOCK.whereFrom&&MOCK.whereFrom[base(zi[1])])||[];return'[ZoneTransfer]\r\nZoneId=3\r\n'+(u[1]?'ReferrerUrl='+u[1]+'\r\n':'')+(u[0]?'HostUrl='+u[0]+'\r\n':'')}};
  File.fs=WIN?'Windows':'Macintosh';
  window.Folder=function(p){if(!(this instanceof Folder))return new Folder(p);this.fsName=nat(p);Object.defineProperty(this,'exists',{get:()=>!badPath(p)&&DIRS.has(K(p))});this.create=()=>{if(badPath(p)||!DIRS.has(parent(p)))return false;DIRS.add(K(p));return true}};
  window.$={evalFile(){const x=new XMLHttpRequest();x.open('GET','jsx/host.jsx',false);x.send();(0,eval)(x.responseText);return true}};   // loading the host script again, as InDesign would

  window.cep={encoding:{Base64:'Base64'},fs:{
    writeFile:(p,d)=>{if(badPath(p)||!DIRS.has(parent(p)))return{err:2};FS.set(K(p),d);return{err:0}},
    readFile:p=>!badPath(p)&&FS.has(K(p))?{err:0,data:FS.get(K(p))}:{err:2},
    stat:p=>!badPath(p)&&(FS.has(K(p))||DIRS.has(K(p)))?{err:0,data:{}}:{err:2},
    makedir:p=>{if(badPath(p)||!DIRS.has(parent(p)))return{err:2};DIRS.add(K(p));return{err:0}},
    readdir:p=>badPath(p)||!DIRS.has(K(p))?{err:2}:({err:0,data:[...FS.keys()].filter(k=>k.startsWith(K(p)+'/')).map(base)}),
    deleteFile:p=>{if(badPath(p))return{err:2};FS.delete(K(p));return{err:0}}}};

  let nid=100;
  const layers=[{name:'Layer 1',locked:false,visible:true}];
  layers.add=function(p){const l={name:p.name,locked:false,visible:true,move(){log.push('layer.move '+p.name)}};this.push(l);return l};
  const spread={index:0,pages:[{bounds:[0,0,595,842],marginPreferences:{left:36,right:36,top:36,bottom:36},side:'RIGHT_HAND'}],pageItems:[]};
  Object.defineProperty(spread,'allPageItems',{get:()=>{const a=[];spread.pageItems.forEach(it=>{a.push(it);(it.members||[]).forEach(m=>a.push(m))});return window.MOCK&&MOCK.stackReversed?a.reverse():a}});
  function mk(o){
    const it={id:nid++,_gb:o.b.slice(),rotationAngle:o.rot||0,locked:!!o.locked,itemLayer:o.layer||layers[0],visible:o.visible!==false,label:o.label||'',_l:{},photo:o.photo||null,
      allGraphics:o.photo?[{itemLink:{name:(o.fileName||o.photo+'.jpg'),filePath:nat((WIN?'C:':'')+'/Users/me/Links/'+(o.fileName||o.photo+'.jpg')),status:'NORMAL',linkXmp:o.xmp||{}},parent:{name:o.photo+'.jpg'},effectivePpi:[144,144],geometricBounds:o.b.slice()}]:[],kind:o.kind||'Rectangle',_noScale:!!o.noScale};
    /* like InDesign, the bounds of a turned item are the box that encloses it; _gb holds the frame itself before turning */
    Object.defineProperty(it,'geometricBounds',{configurable:true,get(){const g=it._gb,a=(it.rotationAngle||0)*Math.PI/180;if(!a)return g.slice();const cx=(g[1]+g[3])/2,cy=(g[0]+g[2])/2,w=g[3]-g[1],h=g[2]-g[0],c=Math.abs(Math.cos(a)),sn=Math.abs(Math.sin(a)),bw=w*c+h*sn,bh=w*sn+h*c;return[cy-bh/2,cx-bw/2,cy+bh/2,cx+bw/2]},set(v){it._gb=v.slice()}});
    it.constructor={name:o.cls||(o.kind==='TextFrame'?'TextFrame':'Rectangle')};
    it.fillColor={name:o.fill||'None'};it.strokeColor={name:o.stroke||'None'};it.strokeWeight=o.strokeWeight||0;if(o.contents!==undefined)it.contents=o.contents;
    it.extractLabel=k=>it._l[k]||'';it.insertLabel=(k,v)=>{it._l[k]=v};
    it.exportFile=(fmt,file)=>{const ph=it.photo&&PHOTOS.pictures.find(p=>p.id===it.photo);FS.set(K(file.fsName),ph?ph.src.split(',')[1]:'/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==');log.push('export '+it.id)};
    it.place=f=>{if(!f.exists)throw new Error('missing file '+f.fsName);it.allGraphics=[{itemLink:{name:base(f.fsName),filePath:f.fsName,status:'NORMAL'},parent:{name:base(f.fsName)},effectivePpi:[300,300]}];it._placed=f.fsName;log.push('place '+it.id+' '+base(f.fsName));return[it.allGraphics[0]]};
    it.fit=m=>{log.push('fit '+it.id+' '+m)};
    it.transform=(sp,from,m)=>{if(m.counterclockwiseRotationAngle){it.rotationAngle=(it.rotationAngle||0)+m.counterclockwiseRotationAngle;log.push('rotate '+it.id);return}
      const g=it._gb,cx=(g[1]+g[3])/2,cy=(g[0]+g[2])/2,sx=m.horizontalScaleFactor,sy=m.verticalScaleFactor,w=(g[3]-g[1])*sx,h=(g[2]-g[0])*sy;
      it._gb=[cy-h/2,cx-w/2,cy+h/2,cx+w/2];const gr=it.allGraphics[0];
      if(gr&&MOCK.scaleMode!=='frameOnly'&&!it._noScale){gr.effectivePpi=[gr.effectivePpi[0]/sx,gr.effectivePpi[1]/sy]}   /* frameOnly / _noScale: the frame changes, the picture does not */
      log.push('transform '+it.id+' '+sx.toFixed(3))};
    it.resize=(sp,from,method,v)=>{const g=it._gb,cx=(g[1]+g[3])/2,cy=(g[0]+g[2])/2,w=(g[3]-g[1])*v[0],h=(g[2]-g[0])*v[1];it._gb=[cy-h/2,cx-w/2,cy+h/2,cx+w/2];log.push('resize '+it.id)};
    it.move=(to,by)=>{const g=it._gb;it._gb=[g[0]+by[1],g[1]+by[0],g[2]+by[1],g[3]+by[0]];log.push('move '+it.id)};
    it.sendBackward=()=>{const i=spread.pageItems.indexOf(it);if(i>0){const t=spread.pageItems[i-1];spread.pageItems[i-1]=it;spread.pageItems[i]=t}log.push('back '+it.id)};
    it.bringToFront=()=>{const i=spread.pageItems.indexOf(it);if(i>=0){spread.pageItems.splice(i,1);spread.pageItems.push(it)}log.push('front '+it.id)};
    it.sendToBack=ref=>{const a=spread.pageItems,i=a.indexOf(it);if(i<0)return;a.splice(i,1);const j=ref?a.indexOf(ref):-1;if(j>=0)a.splice(j,0,it);else a.unshift(it);log.push('toback '+it.id+(ref?' behind '+ref.id:''))};
    /* MOCK.stackReversed reports the stacking order the other way round (front first), to prove Muse never assumes which end is the front */
    Object.defineProperty(it,'index',{get:()=>{const i=spread.pageItems.indexOf(it);return window.MOCK&&MOCK.stackReversed?spread.pageItems.length-1-i:i}});
    it.remove=()=>{const i=spread.pageItems.indexOf(it);if(i>=0)spread.pageItems.splice(i,1);log.push('remove '+it.id)};
    return it;
  }
  const add=(layer,a,b,props)=>{const it=mk({b:props.geometricBounds,layer});Object.assign(it,{fillColor:props.fillColor||it.fillColor,strokeColor:props.strokeColor||it.strokeColor,strokeWeight:props.strokeWeight||0,contents:props.contents});spread.pageItems.push(it);return it};
  spread.rectangles={add};
  spread.textFrames={add:(layer,a,b,props)=>{const it=add(layer,a,b,props);it.kind='TextFrame';return it}};
  spread.groups={add:items=>{const g=mk({b:[Math.min(...items.map(i=>i.geometricBounds[0])),Math.min(...items.map(i=>i.geometricBounds[1])),Math.max(...items.map(i=>i.geometricBounds[2])),Math.max(...items.map(i=>i.geometricBounds[3]))],kind:'Group'});items.forEach(i=>{const k=spread.pageItems.indexOf(i);if(k>=0)spread.pageItems.splice(k,1)});g.members=items;g.constructor={name:'Group'};g.itemLayer=items[0].itemLayer;spread.pageItems.push(g);return g}};
  const colors=[];
  const doc={name:'Moodboard.indd',id:42,spreads:[spread],layoutWindows:[{activeSpread:spread}],layers,activeLayer:layers[0],selection:[],_l:{},viewPreferences:{},
    swatches:{item:n=>({name:n})},
    colors:{itemByName:n=>{const c=colors.find(x=>x.name===n);return c||{isValid:false,name:n}},add:p=>{const c={isValid:true,name:p.name,value:p.colorValue};colors.push(c);return c}},
    get pageItems(){return spread.pageItems},
    extractLabel:k=>doc._l[k]||'',insertLabel:(k,v)=>{doc._l[k]=v}};
  const undoLog=[];
  window.app={name:'Adobe InDesign (mock)',version:'19.2',documents:{length:1,0:doc},activeDocument:doc,activeWindow:{activeSpread:spread},transformationMatrices:{add:p=>({horizontalScaleFactor:p.horizontalScaleFactor||1,verticalScaleFactor:p.verticalScaleFactor||1,counterclockwiseRotationAngle:p.counterclockwiseRotationAngle||0})},
    scriptPreferences:{measurementUnit:'POINTS'},jpegExportPreferences:{},
    doScript:(fn,lang,args,mode,name)=>{if(typeof fn==='string')return mockAppleScript(fn);undoLog.push(name);fn()},select:items=>{doc.selection=items.slice();log.push('select')}};

  /* the AppleScript the host sends to read macOS's "where from" record: answer for the files listed in MOCK.whereFrom (by file name) */
  function mockAppleScript(src){
    let out='';const re=/set p to "([^"]*)"/g;let m;
    while((m=re.exec(src))){const path=m[1].replace(/\\\\/g,'\\'),name=base(path),urls=(window.MOCK&&MOCK.whereFrom&&MOCK.whereFrom[name])||[];
      out+='@@'+path+'@@['+urls.map((u,i)=>'  '+i+' => "'+u+'"').join('')+']@@END@@'}
    return out}
  window.__adobe_cep__={evalScript:(src,cb)=>{let r;try{r=(0,eval)(src.replace(/(^|[^\w.])\$\.evalFile/g,'$1window.$.evalFile'))}catch(e){r='EvalScript error.'}setTimeout(()=>cb(String(r)),0)},getSystemPath:k=>WIN?'file:///C:/Users/Test%20User/AppData/Roaming'+(k==='extension'?'/Adobe/CEP/extensions/com.muse.moodboard':''):'file:///mock/'+k};

  /* the real ExtendScript half, evaluated against this stand-in */
  const x=new XMLHttpRequest();x.open('GET','jsx/host.jsx',false);x.send();(0,eval)(x.responseText);

  /* what a person could do in InDesign while Muse is open */
  window.MOCK={WIN,scaleMode:'content',whereFrom:{},app,doc,spread,FS,log,undoLog,items:()=>spread.pageItems,
    addImage:(photo,b,extra)=>{const it=mk({b,photo,...extra});spread.pageItems.push(it);return it},
    addText:(b,contents,extra)=>{const it=mk({b,kind:'TextFrame',contents,...extra});spread.pageItems.push(it);return it},
    addShape:(b,extra)=>{const it=mk({b,fill:'Black',...extra});spread.pageItems.push(it);return it},
    addLine:(b,extra)=>{const it=mk({b,cls:'GraphicLine',stroke:'Black',strokeWeight:2,...extra});spread.pageItems.push(it);return it},
    select:items=>{doc.selection=items.slice()},
    reset:()=>{MOCK.stackReversed=false;spread.pageItems.length=0;doc.selection=[];log.length=0;undoLog.length=0;colors.length=0;doc._l={};FS.forEach((v,k)=>{if(k.indexOf('/Muse/')>=0)FS.delete(k)})}};
  /* a sample page: four of the user's own images */
  [['wardrobe-1',[70,60,250,330]],['fashion-1',[70,380,260,590]],['forest-1',[300,90,520,330]],['fashion-3',[300,380,500,590]]].forEach(([p,b])=>MOCK.addImage(p,b));
})();
