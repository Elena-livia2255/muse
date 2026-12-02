/* =====================================================================
   MUSE for InDesign: loaded first, before anything else.
   If something in the panel breaks (a browser feature that InDesign's panel engine lacks, a typo, a failed step), say so on screen
   with the exact message, instead of leaving a half-working panel. window.museLog(text) keeps a note for the "Copy report" button;
   window.museFault(text) also shows the red strip. Plain old JavaScript on purpose: this file must run even where the rest cannot.
   ===================================================================== */
(function(){
  var LOG=window.MUSE_LOG=[],shown={};
  function two(n){return('0'+n).slice(-2)}
  function stamp(){var d=new Date();return two(d.getHours())+':'+two(d.getMinutes())+':'+two(d.getSeconds())}
  function note(text){text=String(text);LOG.push(stamp()+'  '+text);if(LOG.length>40)LOG.shift()}
  function strip(){
    var b=document.getElementById('museFault');
    if(!b){
      b=document.createElement('div');b.id='museFault';
      b.setAttribute('style','position:fixed;left:0;right:0;bottom:0;z-index:100000;max-height:45vh;overflow:auto;background:#7a1620;color:#fff;'+
        'font:12px/1.4 -apple-system,Helvetica,Arial,sans-serif;padding:8px 12px;border-top:2px solid #ff9aa5');
      b.innerHTML='<button type="button" id="museFaultHide" style="float:right;margin-left:8px;background:#fff;color:#7a1620;border:0;border-radius:6px;padding:2px 9px;font:600 11px -apple-system,Helvetica,Arial,sans-serif;cursor:pointer">Hide</button>'+
        '<b>Muse hit a problem.</b> Please send Claude the text below (select it and copy, or use Me &gt; Copy report).'+
        '<div id="museFaultText" style="margin-top:4px;white-space:pre-wrap;word-break:break-word;font:11px/1.35 Menlo,monospace;-webkit-user-select:text;user-select:text"></div>';
      (document.body||document.documentElement).appendChild(b);
      document.getElementById('museFaultHide').addEventListener('click',function(){var x=document.getElementById('museFault');if(x&&x.parentNode)x.parentNode.removeChild(x)});
    }
    var t=document.getElementById('museFaultText');
    if(t)t.textContent=LOG.filter(function(x){return x.indexOf('Panel engine:')<0}).slice(-6).join('\n');
  }
  function fault(text){
    text=String(text);if(shown[text])return;shown[text]=1;note(text);
    if(document.body)strip();else document.addEventListener('DOMContentLoaded',strip);
  }
  window.museLog=note;window.museFault=fault;
  window.addEventListener('error',function(e){
    var m=e&&e.message||'';if(/ResizeObserver loop/i.test(m))return;
    var f=String(e&&e.filename||'').split('/').pop();
    fault((m||'Error')+(f?' ('+f+':'+(e.lineno||0)+':'+(e.colno||0)+')':''));
  });
  window.addEventListener('unhandledrejection',function(e){var r=e&&e.reason;fault('Unhandled: '+String(r&&r.message||r))});
  note('Panel engine: '+navigator.userAgent);
})();
