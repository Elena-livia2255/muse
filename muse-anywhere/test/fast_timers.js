/* A page in a hidden browser pane gets its timers slowed to about one tick a second (and no animation frames at all), which makes the long
   tests crawl. This replaces setTimeout / clearTimeout, for waits up to 5 s, with a version driven by MessageChannel messages, which are not
   slowed. It keeps the tests quick whether or not the pane is on screen. Load it into test/index.html before running a test:
   (0,eval)(await (await fetch('/test/fast_timers.js')).text()) */
(function(){
  if(window.__fastTimers)return;window.__fastTimers=true;
  const real={st:window.setTimeout.bind(window),ct:window.clearTimeout.bind(window)},live=new Set(),queue=[],ch=new MessageChannel();let n=1e7;
  ch.port1.onmessage=()=>{
    const now=performance.now(),q=queue.splice(0);
    for(const e of q){
      if(!live.has(e.id))continue;
      if(now>=e.at){live.delete(e.id);try{e.fn.apply(null,e.args)}catch(err){real.st(()=>{throw err},0)}}else queue.push(e);
    }
    if(queue.length)ch.port2.postMessage(0);
  };
  window.setTimeout=function(fn,ms){
    const args=Array.prototype.slice.call(arguments,2);ms=Math.max(0,+ms||0);
    if(typeof fn!=='function'||ms>5000)return real.st.apply(null,[fn,ms].concat(args));
    const id=++n;live.add(id);queue.push({id,fn,args,at:performance.now()+ms});ch.port2.postMessage(0);return id;
  };
  window.clearTimeout=function(id){if(live.has(id))live.delete(id);else real.ct(id)};
})();
