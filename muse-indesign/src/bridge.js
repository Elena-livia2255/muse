'use strict';
/* =====================================================================
   MUSE for InDesign: the panel's line to InDesign.
   Inside InDesign this uses the CEP bridge (window.__adobe_cep__ and window.cep). test/mock.js stands in for both, so the
   whole panel can be exercised in an ordinary browser.
   ===================================================================== */
const Host=(function(){
  const CS=window.__adobe_cep__||null,FS=window.cep&&window.cep.fs,B64=(window.cep&&window.cep.encoding&&window.cep.encoding.Base64)||'Base64';
  const H={live:!!(CS&&FS)};
  /* CEP hands folders over as file:// URLs. On a Mac that is file:///Users/me/... (keep the leading slash). On Windows it is
     file:///C:/Users/me/... (drop all three slashes, or the drive letter ends up behind a stray slash and nothing can be found).
     Everything the panel uses is kept with forward slashes; InDesign answers with C:\folder\file on Windows, so fwd() tidies those. */
  const strip=p=>{p=decodeURI(p);return /^file:\/\/\/[A-Za-z]:/.test(p)?p.replace(/^file:\/\/\//,''):p.replace(/^file:\/\//,'')};
  const fwd=p=>String(p).replace(/\\/g,'/');
  H.fwd=fwd;
  H.sys=kind=>fwd(strip(CS.getSystemPath(kind)));                  // 'userData', 'extension', ...
  H.eval=src=>new Promise(res=>CS.evalScript(src,res));
  /* Muse.call(name, jsonArgs) in InDesign always answers with one JSON string */
  /* the text sent to InDesign is kept to plain ASCII (every other character becomes a \uXXXX escape), so names with accents or
     emoji, and the odd line-separator character, cannot upset ExtendScript's parser */
  const ascii=s=>s.replace(/[\u007f-\uffff]/g,c=>'\\u'+('0000'+c.charCodeAt(0).toString(16)).slice(-4));
  H.call=async(name,args)=>{
    const raw=await H.eval('Muse.call('+ascii(JSON.stringify(name))+','+ascii(JSON.stringify(JSON.stringify(args||{})))+')');
    try{const r=JSON.parse(raw);if(r&&typeof r==='object'&&'ok' in r)return r}catch(e){}
    return{ok:false,error:/EvalScript error/i.test(String(raw))?'InDesign could not run that step. Is a dialog open in InDesign?':'InDesign did not answer as expected ('+String(raw).slice(0,100)+')'};
  };
  /* make sure the ExtendScript half is loaded (the manifest loads it too; this covers a reload) */
  H.load=async expect=>{
    const have=async()=>String(await H.eval('typeof Muse'))==='object'?String(await H.eval('Muse.version')):null;
    let v=await have();
    if(v&&(!expect||v===expect))return true;       // InDesign keeps the host script from when it started: an older copy is loaded again
    const ext=H.sys('extension').replace(/\\/g,'/');
    await H.eval('$.evalFile(File('+JSON.stringify(ext+'/jsx/host.jsx')+'))');
    v=await have();return !!v&&(!expect||v===expect);
  };
  /* files: the panel writes the pictures it prepares and reads the previews InDesign exports, in a temp folder */
  H.ensureDir=p=>{ /* every level in turn: /Users/me/... on a Mac, C:/Users/me/... on Windows (the drive letter stays in front, with no slash before it) */
    const m=/^([A-Za-z]:)?(.*)$/.exec(fwd(p));let cur=m[1]||'';
    for(const s of m[2].split('/').filter(Boolean)){cur+='/'+s;const st=FS.stat(cur);if(!st||st.err!==0)FS.makedir(cur)}
  };
  H.b64=u8=>{let s='';const n=0x8000;for(let i=0;i<u8.length;i+=n)s+=String.fromCharCode.apply(null,u8.subarray(i,i+n));return btoa(s)};
  H.writeBytes=(path,u8)=>{path=fwd(path);const r=FS.writeFile(path,H.b64(u8),B64);if(r&&r.err)throw new Error('Muse could not write a temporary file ('+r.err+') at '+path);return path};
  H.readBase64=path=>{path=fwd(path);const r=FS.readFile(path,B64);if(!r||r.err)throw new Error('Muse could not read '+path);return r.data};
  H.clean=dir=>{dir=fwd(dir);try{const l=FS.readdir(dir);if(l&&!l.err)l.data.forEach(n=>FS.deleteFile(dir+'/'+n))}catch(e){}};
  /* InDesign keeps ⌘C ⌘V ⌘X ⌘A ⌘Z for itself. While the cursor is in one of Muse's text boxes, ask it to pass them on, so copy and
     paste work there; when the cursor leaves, hand them back, so the shortcuts keep working on your document. Best effort. */
  H.keys=()=>{
    if(!CS||typeof CS.registerKeyEventsInterest!=='function')return;
    const set=v=>{try{CS.registerKeyEventsInterest(v)}catch(e){}};
    const codes=[67,86,88,65,90],on=JSON.stringify(codes.map(k=>({keyCode:k,metaKey:true})).concat(codes.map(k=>({keyCode:k,ctrlKey:true})))),off='[]';
    const text=t=>!!t&&(t.tagName==='TEXTAREA'||(t.tagName==='INPUT'&&/^(text|search|url|email|number|)$/i.test(t.type||'')));
    addEventListener('focusin',e=>{if(text(e.target))set(on)});
    addEventListener('focusout',e=>{if(text(e.target))set(off)});
  };
  return H;
})();
