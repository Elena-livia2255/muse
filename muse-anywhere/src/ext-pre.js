'use strict';
/* =====================================================================
   MUSE for Chrome and Edge: loaded first. The panel is Muse's own screens without the simulated host application around them
   (html.ext, see ext.css). If anything breaks, the exact message shows in a strip at the bottom instead of a half-working panel.
   ===================================================================== */
window.MUSE_PLUGIN = true;   /* no sample pictures on a new board */
window.MUSE_EXT = true;
document.documentElement.classList.add('ext');
(function () {
  const shown = new Set();
  function fault(text) {
    text = String(text); if (shown.has(text)) return; shown.add(text);
    const go = () => {
      let b = document.getElementById('xfault');
      if (!b) {
        b = document.createElement('div'); b.id = 'xfault';
        b.innerHTML = '<button type="button" id="xfaultHide">Hide</button><b>Muse hit a problem.</b> Please send Claude the text below.<pre id="xfaultText"></pre>';
        document.body.appendChild(b);
        document.getElementById('xfaultHide').addEventListener('click', () => b.remove());
      }
      const t = document.getElementById('xfaultText'); t.textContent = [...shown].slice(-5).join('\n');
    };
    if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  }
  window.museFault = fault;
  addEventListener('error', e => { if (e && e.message) fault(e.message + (e.filename ? ' (' + String(e.filename).split('/').pop() + ':' + e.lineno + ')' : '')); });
  addEventListener('unhandledrejection', e => { const r = e && e.reason; console.warn('Muse:', r); });
})();
