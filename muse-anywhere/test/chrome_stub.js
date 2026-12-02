/* Stand-ins for what the side panel uses from Chrome (chrome.storage, chrome.tabs, chrome.windows, chrome.permissions) and for the
   clipboard and file downloads, so the real panel code can be exercised in an ordinary page. They prove our logic, not Chrome's.
   ?nostorage=1  runs without chrome.storage (the panel must fall back to its own storage).
   STUB.denyCapture = true  makes the first screenshot fail until permission is asked for. */
(function(){
  const q=new URLSearchParams(location.search),mem={};
  const STUB=window.STUB={clip:[],downloads:[],requests:0,denyCapture:false,granted:false,title:'Basketball jersey mood board - Canva',captures:0,mem};
  const page=()=>{ /* a pretend design page: grey app toolbars round a design in team colours */
    const c=document.createElement('canvas');c.width=1200;c.height=760;const x=c.getContext('2d');
    x.fillStyle='#e9e9ec';x.fillRect(0,0,1200,760);
    x.fillStyle='#ffffff';x.fillRect(180,100,840,560);
    [['#c8102e',220,140,300,220],['#1d428a',560,140,220,300],['#fdb927',220,400,260,200],['#111111',820,140,160,460],['#c8102e',520,470,260,150]].forEach(([f,a,b,w,h])=>{x.fillStyle=f;x.fillRect(a,b,w,h)});
    return c.toDataURL('image/jpeg',.9)};
  const store={get(k,cb){const v=typeof k==='string'?{[k]:mem[k]}:{...mem};if(cb)setTimeout(()=>cb(v),0);return Promise.resolve(v)},
    set(o,cb){Object.assign(mem,JSON.parse(JSON.stringify(o)));if(cb)setTimeout(cb,0);return Promise.resolve()}};
  window.chrome={runtime:{id:'muse-test',lastError:null},
    ...(q.get('nostorage')?{}:{storage:{local:store}}),
    windows:{getCurrent:()=>Promise.resolve({id:1})},
    tabs:{query:()=>Promise.resolve([{id:7,title:STUB.title,url:'https://www.canva.com/design/abc'}]),
      captureVisibleTab:(w,o)=>{STUB.captures++;if(STUB.denyCapture&&!STUB.granted)return Promise.reject(new Error('Missing activeTab permission'));return Promise.resolve(page())},
      onActivated:{addListener(){}}},
    permissions:{request:o=>{STUB.requests++;STUB.granted=true;return Promise.resolve(true)},contains:()=>Promise.resolve(STUB.granted)},
    sidePanel:{setPanelBehavior:()=>Promise.resolve()}};
  Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
    write:async items=>{const out=[];for(const it of items){const o={};for(const t of it.types)o[t]=await it.getType(t);out.push(o)}STUB.clip.push(out)},
    writeText:async t=>{STUB.clip.push([{'text/plain':new Blob([t],{type:'text/plain'})}])}}});
  const click=HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click=function(){if(this.download){STUB.downloads.push({name:this.download,href:this.href});return}return click.call(this)};
})();
