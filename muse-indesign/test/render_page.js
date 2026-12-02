/* Draws the stand-in InDesign spread (photos, frames, little designs, cut-outs, text) onto a canvas, so a layout can be LOOKED at.
   Load into test/index.html:  (0,eval)(await (await fetch('/test/render_page.js')).text())
   Then:  await showMockPage()   puts a picture of the spread over the page (click it to dismiss), ready for a screenshot. */
window.renderMockPage=async function(scale){
  scale=scale||1.45;
  const W=Math.round(842*scale),H=Math.round(595*scale),cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const g=cv.getContext('2d');g.fillStyle='#fbfaf7';g.fillRect(0,0,W,H);
  const img=src=>new Promise(res=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>res(null);im.src=src});
  const B=it=>{const b=it._gb||it.geometricBounds; /* the frame itself; it is drawn turned */return{x:b[1]*scale,y:b[0]*scale,w:(b[3]-b[1])*scale,h:(b[2]-b[0])*scale}};
  const colour=c=>{if(!c||c.name==='None')return null;if(c.name==='Paper')return '#ffffff';if(c.value)return 'rgb('+c.value.join(',')+')';const m=/#([0-9a-f]{6})/i.exec(c.name);return m?'#'+m[1]:(c.name==='Black'?'#000':'#999')};
  async function draw(it){
    const b=B(it);if(!(b.w>0&&b.h>0))return;
    g.save();g.translate(b.x+b.w/2,b.y+b.h/2);if(it.rotationAngle)g.rotate(-it.rotationAngle*Math.PI/180);
    if(it.members){for(const m of it.members){g.restore();g.save();await draw(m)}g.restore();return}
    if(it.photo){const isObj=PHOTOS.objects.some(q=>q.id===it.photo),p=[...PHOTOS.pictures,...PHOTOS.objects].find(q=>q.id===it.photo),im=p&&await img(p.src);
      if(im&&isObj){const k=Math.min(b.w/im.naturalWidth,b.h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;g.drawImage(im,-dw/2,-dh/2,dw,dh)}
      else if(im){const k=Math.max(b.w/im.naturalWidth,b.h/im.naturalHeight),sw=b.w/k,sh=b.h/k;g.drawImage(im,(im.naturalWidth-sw)/2,(im.naturalHeight-sh)/2,sw,sh,-b.w/2,-b.h/2,b.w,b.h)}
      else{g.fillStyle='#bbb';g.fillRect(-b.w/2,-b.h/2,b.w,b.h)}}
    else if(it._placed){const d=MOCK.FS.get(String(it._placed).replace(/\\/g,'/')),ext=String(it._placed).split('.').pop().toLowerCase(),im=d&&await img('data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+d);
      if(im){const k=Math.min(b.w/im.naturalWidth,b.h/im.naturalHeight),dw=im.naturalWidth*k,dh=im.naturalHeight*k;g.drawImage(im,-dw/2,-dh/2,dw,dh)}}
    else if(it.kind==='TextFrame'){g.fillStyle='#d9d4cb';const n=Math.max(1,Math.floor(b.h/9));for(let i=0;i<n;i++)g.fillRect(-b.w/2,-b.h/2+i*9+2,b.w*(i===n-1?.6:1),3.5)}
    else{const f=colour(it.fillColor),s=colour(it.strokeColor);
      if(f){g.fillStyle=f;g.fillRect(-b.w/2,-b.h/2,b.w,b.h)}
      if(s&&it.strokeWeight>0){g.strokeStyle=s;g.lineWidth=Math.max(1,it.strokeWeight*scale);g.strokeRect(-b.w/2,-b.h/2,b.w,b.h)}}
    g.restore();
  }
  for(const it of MOCK.items())await draw(it);
  return cv;
};
window.showMockPage=async function(scale,crop){ /* crop = [x, y, w, h] in points: show just that part, larger */
  let cv=await renderMockPage(scale);
  if(crop){const k=scale||1.45,c2=document.createElement('canvas');c2.width=Math.round(crop[2]*k);c2.height=Math.round(crop[3]*k);c2.getContext('2d').drawImage(cv,crop[0]*k,crop[1]*k,crop[2]*k,crop[3]*k,0,0,c2.width,c2.height);cv=c2}
  let el=document.getElementById('__mockshot');if(el)el.remove();
  el=document.createElement('div');el.id='__mockshot';el.style.cssText='position:fixed;left:0;top:0;right:0;bottom:0;z-index:99999;background:#777;display:flex;align-items:center;justify-content:center;overflow:auto';
  const im=document.createElement('img');im.src=cv.toDataURL('image/png');im.style.cssText='max-width:100%;max-height:100%;box-shadow:0 2px 20px rgba(0,0,0,.4)';el.appendChild(im);el.onclick=()=>el.remove();document.body.appendChild(el);return{w:cv.width,h:cv.height};
};
