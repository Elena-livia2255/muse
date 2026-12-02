/* =====================================================================
   MUSE for InDesign: host side (ExtendScript, so ES3 only: no let/const, arrow functions, JSON, forEach).
   The panel talks to InDesign only through  Muse.call(name, jsonArgs)  and always gets back one JSON string:
   {"ok":true,"data":...}  or  {"ok":false,"error":"..."}.

   Rules this file keeps (Muse is an assistant, you stay in control):
   - It never deletes, replaces, crops or recolours an item that you placed. It reads them (and exports a small
     preview JPEG of each for analysis) and, only when you press Shuffle or pick a layout, moves and scales them.
   - It only creates, replaces or removes items that it made itself. Those carry a script label ("muse"), live on
     their own layers ("Muse", "Muse backdrop") and can be deleted in InDesign like anything else.
   - Every change it makes is one step in InDesign's own Undo (Edit > Undo "Muse: ...").
   ===================================================================== */
var Muse = (function () {
    var M = {};
    var KEY = 'muse';          // script label on items Muse made: JSON {v,type,data,tags,label}
    var DOCKEY = 'museDoc';    // script label on the document: this project's settings (discipline, vibe, preferences)
    var SRCKEY = 'museSrc';    // script label on your own images: credit details you typed in the References tab
    var LAYER = 'Muse', BGLAYER = 'Muse backdrop';
    M.version = '0.3.1';

    /* ---------- JSON (ExtendScript has none) ---------- */
    function q(s) {
        return '"' + String(s).replace(/[\\"\u0000-\u001f\u2028\u2029]/g, function (c) {
            if (c === '\\') return '\\\\';
            if (c === '"') return '\\"';
            if (c === '\n') return '\\n';
            if (c === '\r') return '\\r';
            if (c === '\t') return '\\t';
            var h = c.charCodeAt(0).toString(16);
            while (h.length < 4) h = '0' + h;
            return '\\u' + h;
        }) + '"';
    }
    function ser(v) {
        var t = typeof v, i, out, k;
        if (v === null || v === undefined) return 'null';
        if (t === 'boolean') return v ? 'true' : 'false';
        if (t === 'number') return isFinite(v) ? String(Math.round(v * 1000) / 1000) : 'null';
        if (t === 'string') return q(v);
        if (v instanceof Array) {
            out = [];
            for (i = 0; i < v.length; i++) out.push(ser(v[i]));
            return '[' + out.join(',') + ']';
        }
        out = [];
        for (k in v) if (v.hasOwnProperty(k)) out.push(q(k) + ':' + ser(v[k]));
        return '{' + out.join(',') + '}';
    }
    function parse(s) { return eval('(' + s + ')'); }   // the string only ever comes from the Muse panel
    function num(x) { var n = Number(x); return isNaN(n) ? 0 : n; }

    /* ---------- document helpers ---------- */
    function needDoc() {
        if (app.documents.length === 0) throw new Error('Open an InDesign document first.');
        return app.activeDocument;
    }
    function withPoints(fn) {   // coordinates in points while we work; the document's own ruler units are never touched
        var sp = app.scriptPreferences, old = sp.measurementUnit;
        sp.measurementUnit = MeasurementUnits.POINTS;
        try { return fn(); } finally { sp.measurementUnit = old; }
    }
    function inUndo(name, fn) {   // one Undo step for everything inside
        var result, err = null, ran = false;
        try {
            app.doScript(function () {
                ran = true;
                try { result = fn(); } catch (e) { err = e; }
            }, ScriptLanguage.JAVASCRIPT, [], UndoModes.ENTIRE_SCRIPT, name);
        } catch (e2) {
            if (!ran) return fn();      // this InDesign would not take a function: still do the work, just without the grouped Undo
            throw e2;
        }
        if (err) throw err;
        return result;
    }
    function spreadOf(doc) {
        try { if (app.activeWindow && app.activeWindow.activeSpread) return app.activeWindow.activeSpread; } catch (e) {}
        try { if (doc.layoutWindows.length) return doc.layoutWindows[0].activeSpread; } catch (e2) {}
        return doc.spreads[0];
    }
    function spreadRect(sp) {   // the pages of the spread as one rectangle, in the same coordinates as geometricBounds
        var i, b, y1 = 1e9, x1 = 1e9, y2 = -1e9, x2 = -1e9;
        for (i = 0; i < sp.pages.length; i++) {
            b = sp.pages[i].bounds;
            y1 = Math.min(y1, num(b[0])); x1 = Math.min(x1, num(b[1])); y2 = Math.max(y2, num(b[2])); x2 = Math.max(x2, num(b[3]));
        }
        return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
    }
    function labelOf(obj, key) { try { return String(obj.extractLabel(key)); } catch (e) { return ''; } }
    function isMuse(it) { return labelOf(it, KEY) !== ''; }
    function findItem(doc, id) {
        var items = spreadOf(doc).pageItems, i;
        for (i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
        items = doc.pageItems;
        for (i = 0; i < items.length; i++) if (items[i].id === id) return items[i];
        return null;
    }
    function activeLayerOf(doc) { try { return doc.activeLayer; } catch (e) { return null; } }
    function restoreLayer(doc, l) { try { if (l) doc.activeLayer = l; } catch (e) {} }
    function layerFor(doc, name, atBottom) {
        var l = null, i;
        for (i = 0; i < doc.layers.length; i++) if (doc.layers[i].name === name) { l = doc.layers[i]; break; }
        if (!l) {
            l = doc.layers.add({ name: name });
            if (atBottom) { try { l.move(LocationOptions.AT_END); } catch (e) {} }
        }
        try { l.visible = true; } catch (e2) {}
        if (!atBottom) { try { if (l.locked) l.locked = false; } catch (e3) {} }
        return l;
    }
    function linkInfo(it) {
        try { var l = it.allGraphics[0].itemLink; return { name: String(l.name), path: String(l.filePath), status: String(l.status) }; } catch (e) {}
        try { return { name: String(it.allGraphics[0].parent.name), path: '', status: 'embedded' }; } catch (e2) {}
        return { name: 'Image', path: '', status: '' };
    }
    function hidden(it) {   // not visible on the page (hidden item, or on a hidden layer)
        try { if (it.visible === false) return true; } catch (e) {}
        try { if (it.itemLayer.visible === false) return true; } catch (e2) {}
        return false;
    }
    /* Stacking. PageItem.index is only comparable between items of the same kind, and the documentation does not say which end is the front, so Muse reads the
       spread's own list of all its items in stacking order (allPageItems) and never assumes which end is the front: it works that out by bringing an item to the front
       and seeing which way it moved, or by checking that a change flipped the order of two items. */
    var zmap = null;
    function stackMap(sp) {   // id -> position in the spread's stacking list
        var m = {}, arr, i;
        try { arr = sp.allPageItems; } catch (e) { return m; }
        for (i = 0; i < arr.length; i++) { try { m[arr[i].id] = i; } catch (e2) {} }
        return m;
    }
    function stackPos(sp, it) {
        var m = stackMap(sp), id = -1;
        try { id = it.id; } catch (e) {}
        return m[id] === undefined ? -1 : m[id];
    }
    function frontSign(sp, it) {   // +1 if bringing an item to the front raises its position in that list, -1 if it lowers it, 0 if it cannot tell
        var p0 = stackPos(sp, it), p1;
        try { it.bringToFront(); } catch (e) { return 0; }
        p1 = stackPos(sp, it);
        return (p0 < 0 || p1 < 0 || p0 === p1) ? 0 : (p1 > p0 ? 1 : -1);
    }
    function sideOf(sp, it, ref) {   // -1 / +1: which side of the other item it is in the list (0 when unknown)
        var p = stackPos(sp, it), q = stackPos(sp, ref);
        return (p < 0 || q < 0) ? 0 : (p < q ? -1 : 1);
    }
    function sendBehind(sp, it, target) {   // directly behind another item. True when it is behind it (checked), or when InDesign gave no way to check
        var s0 = sideOf(sp, it, target), s1;
        try { it.sendToBack(target); } catch (e) { try { it.sendToBack(); } catch (e2) {} }
        if (!s0) return true;
        s1 = sideOf(sp, it, target);
        if (s1 && s1 !== s0) return true;                                  // the order of the two flipped: it is behind the picture now
        try { it.sendToBack(); } catch (e3) {}                             // otherwise: behind everything on its layer
        s1 = sideOf(sp, it, target);
        return !!s1 && s1 !== s0;
    }
    function describe(it, r) {
        var meta = labelOf(it, KEY), kind, gb, locked = false, lk = null, srcLabel = '', rot = 0;
        if (hidden(it)) return null;
        if (meta !== '') kind = 'muse';
        else {
            var n = 0;
            try { n = it.allGraphics.length; } catch (e) {}
            if (n < 1) return null;                 // text frames, lines, empty frames: Muse leaves them alone
            kind = 'image';
            lk = linkInfo(it);
            srcLabel = labelOf(it, SRCKEY);
        }
        gb = it.geometricBounds;
        try { locked = !!it.locked; } catch (e1) {}
        try { if (it.itemLayer.locked) locked = true; } catch (e2) {}
        try { rot = num(it.rotationAngle); } catch (e3) {}
        return {
            id: it.id, kind: kind, meta: meta, src: srcLabel,
            name: lk ? lk.name : String(it.label || 'Muse'), lk: lk ? (lk.name + '|' + lk.path + '|' + lk.status) : '',
            x: num(gb[1]) - r.x, y: num(gb[0]) - r.y, w: num(gb[3]) - num(gb[1]), h: num(gb[2]) - num(gb[0]), rot: rot, locked: locked,
            zi: (zmap && zmap[it.id] !== undefined) ? zmap[it.id] : -1
        };
    }
    function selectedIds(doc) {
        var out = [], sel, i, s, t;
        try { sel = doc.selection; } catch (e) { return out; }
        for (i = 0; i < sel.length; i++) {
            s = sel[i]; t = s;
            try {
                var cn = s.constructor.name;
                if (cn === 'Image' || cn === 'PDF' || cn === 'EPS' || cn === 'ImportedPage' || cn === 'PICT' || cn === 'WMF') t = s.parent;
            } catch (e2) {}
            try { out.push(t.id); } catch (e3) {}
        }
        return out;
    }
    function swatchFor(doc, hex, prefix) {
        var name = prefix + ' ' + hex.toUpperCase(), c = doc.colors.itemByName(name);
        if (!c.isValid) {
            c = doc.colors.add({
                name: name, model: ColorModel.PROCESS, space: ColorSpace.RGB,
                colorValue: [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]
            });
        }
        return c;
    }
    function ppiOf(it) {   // pixels per inch of the first picture in the frame: it halves when the picture is drawn twice as big
        try { return num(it.allGraphics[0].effectivePpi[0]); } catch (e) { return 0; }
    }
    function scaleBy(it, f) {
        var m = app.transformationMatrices.add({ horizontalScaleFactor: f, verticalScaleFactor: f });
        it.transform(CoordinateSpaces.PARENT_COORDINATES, AnchorPoint.CENTER_ANCHOR, m);
    }
    function scaleItem(it, s) {   // uniform scale about the centre as a real transformation, so the picture scales with its frame
        var before = ppiOf(it), after, expect;
        scaleBy(it, s);
        if (before > 0 && Math.abs(s - 1) >= 0.05) {   // a picture drawn s times bigger has 1 / s the pixels per inch
            after = ppiOf(it); expect = before / s;
            if (!(after > 0 && Math.abs(after - expect) / expect < 0.04)) {   // the frame changed but the picture did not: put the frame back exactly
                scaleBy(it, 1 / s);
                return false;
            }
        }
        return true;
    }
    function probeScale(it) {   // can this InDesign scale a picture together with its frame? Try on one frame and put it straight back
        if (!scaleItem(it, 1.25)) return false;
        scaleItem(it, 1 / 1.25);
        return true;
    }
    function rotateBy(it, deg) {   // about the centre, as a real transformation: picture and frame turn together
        var m = app.transformationMatrices.add({ counterclockwiseRotationAngle: deg });
        it.transform(CoordinateSpaces.PARENT_COORDINATES, AnchorPoint.CENTER_ANCHOR, m);
    }
    function moveTo(it, x, y) {   // translate so the top-left corner of its bounds lands on x, y (no scaling: used for captions)
        var gb = it.geometricBounds, dx = x - num(gb[1]), dy = y - num(gb[0]);
        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) it.move(undefined, [dx, dy]);
    }
    function setFrame(it, x, y, w, h) {   // scale about the centre, then move. 'scaled', 'moved' (the picture would not scale with its frame, so it was only moved) or 'same'
        var gb = it.geometricBounds, cw = num(gb[3]) - num(gb[1]), s = cw > 0 ? w / cw : 1, dx, dy, state = 'same';
        if (s > 0 && Math.abs(s - 1) > 0.002) state = scaleItem(it, s) ? 'scaled' : 'moved';
        gb = it.geometricBounds;
        dx = (x + w / 2) - (num(gb[1]) + num(gb[3])) / 2;
        dy = (y + h / 2) - (num(gb[0]) + num(gb[2])) / 2;
        if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) it.move(undefined, [dx, dy]);
        return state;
    }
    function placeImpl(doc, a) {   // a: file, x,y,w,h (points, relative to the spread), label, meta, backdrop, lock
        var sp = spreadOf(doc), r = spreadRect(sp), prev = activeLayerOf(doc), layer = layerFor(doc, a.backdrop ? BGLAYER : LAYER, !!a.backdrop);
        var none = doc.swatches.item('None'), f = File(a.file), rect;
        if (!f.exists) throw new Error('Muse could not find the picture it prepared (' + a.file + ').');
        rect = sp.rectangles.add(layer, undefined, undefined, {
            geometricBounds: [r.y + a.y, r.x + a.x, r.y + a.y + a.h, r.x + a.x + a.w],
            fillColor: none, strokeColor: none, strokeWeight: 0
        });
        rect.place(f);
        rect.fit(a.backdrop ? FitOptions.FILL_PROPORTIONALLY : FitOptions.PROPORTIONALLY);
        rect.fit(FitOptions.CENTER_CONTENT);
        rect.label = a.label || 'Muse';
        rect.insertLabel(KEY, a.meta);
        if (a.rot && Math.abs(a.rot) > 0.05) { try { rotateBy(rect, a.rot); } catch (e) {} }   // little designs are pinned at a slight angle
        if (a.lock) rect.locked = true;
        restoreLayer(doc, prev);
        return rect.id;
    }
    /* A frame is one or two rectangles (a colour block, a polaroid border, an offset outline) made as a Muse item on the SAME layer as the picture it
       goes behind, and placed directly behind that picture, so it shows above the page and above any background of yours, and under everything else. */
    function swatchOrNone(doc, hex, none) {
        if (!hex) return none;
        if (hex === 'paper') return doc.swatches.item('Paper');
        return swatchFor(doc, hex, 'Muse');
    }
    function frameImpl(doc, sp, r, f) {   // f: {of, rects:[{x,y,w,h,fill,stroke,weight}], meta, label} in points relative to the spread
        var img = findItem(doc, f.of), layer, locked = false, none = doc.swatches.item('None'), rects = [], i, rc, rect, item;
        if (!img) throw new Error('That image is no longer on the page.');
        layer = img.itemLayer;
        try { locked = !!layer.locked; } catch (e0) {}
        if (locked) throw new Error('The layer that image is on is locked, so Muse cannot put a frame behind it.');
        for (i = 0; i < f.rects.length; i++) {
            rc = f.rects[i];
            rect = sp.rectangles.add(layer, undefined, undefined, {
                geometricBounds: [r.y + rc.y, r.x + rc.x, r.y + rc.y + rc.h, r.x + rc.x + rc.w],
                fillColor: swatchOrNone(doc, rc.fill, none), strokeColor: swatchOrNone(doc, rc.stroke, none), strokeWeight: rc.stroke ? (rc.weight || 1) : 0
            });
            rects.push(rect);
        }
        item = rects.length > 1 ? sp.groups.add(rects) : rects[0];
        item.label = f.label || 'Muse frame';
        item.insertLabel(KEY, f.meta);
        if (!sendBehind(sp, item, img)) {   // never leave a frame in front of a picture: take it away again
            try { item.remove(); } catch (e3) {}
            throw new Error('InDesign would not put the frame behind that picture, so Muse left it out.');
        }
        return item.id;
    }

    /* ---------- actions the panel can ask for ---------- */
    M.ping = function () {
        var info = { host: String(app.name), version: String(app.version), muse: M.version, docs: app.documents.length, hasDoc: app.documents.length > 0 };
        if (info.hasDoc) { info.doc = String(app.activeDocument.name); }
        return info;
    };

    function isInk(it) {   // has something you can see: a fill or a stroke
        var n = '', k = '', w = 0;
        try { n = String(it.fillColor.name); } catch (e) {}
        try { k = String(it.strokeColor.name); w = num(it.strokeWeight); } catch (e2) {}
        return (n !== '' && n !== 'None') || (k !== '' && k !== 'None' && w > 0);
    }
    function describeOther(it, r) {   // everything that is not a picture: text, lines, shapes, groups. They stay where they are; the layouts go around them
        var cn = '', gb, k, txt = '';
        if (hidden(it)) return null;
        try { cn = it.constructor.name; } catch (e1) {}
        if (cn === 'TextFrame') {
            try { txt = String(it.contents); } catch (e2) {}
            if (!/\S/.test(txt)) return null;     // an empty text frame shows nothing
            k = 'text';
        } else if (cn === 'GraphicLine') k = 'line';
        else if (cn === 'Group') k = 'group';
        else { if (!isInk(it)) return null; k = 'shape'; }
        gb = it.geometricBounds;
        return { id: it.id, zi: (zmap && zmap[it.id] !== undefined) ? zmap[it.id] : -1, k: k, x: num(gb[1]) - r.x, y: num(gb[0]) - r.y, w: num(gb[3]) - num(gb[1]), h: num(gb[2]) - num(gb[0]), t: k === 'text' ? txt.substr(0, 600) : '', n: k === 'text' ? txt.length : 0 };
    }
    function pageAreas(sp, r) {   // the inside of each page's margins (and the pages), relative to the spread rectangle
        var out = [], i, pg, b, mp, l = 0, rt = 0, t = 0, bt = 0, swap;
        for (i = 0; i < sp.pages.length; i++) {
            pg = sp.pages[i]; b = pg.bounds; l = rt = t = bt = 0;
            try {
                mp = pg.marginPreferences; l = num(mp.left); rt = num(mp.right); t = num(mp.top); bt = num(mp.bottom);
                try { if (pg.side === PageSideOptions.LEFT_HAND) { swap = l; l = rt; rt = swap; } } catch (e0) {}
            } catch (e) {}
            out.push({
                page: { x: num(b[1]) - r.x, y: num(b[0]) - r.y, w: num(b[3]) - num(b[1]), h: num(b[2]) - num(b[0]) },
                inner: { x: num(b[1]) + l - r.x, y: num(b[0]) + t - r.y, w: (num(b[3]) - num(b[1])) - l - rt, h: (num(b[2]) - num(b[0])) - t - bt }
            });
        }
        return out;
    }

    M.list = function () {   // the open spread: your images, Muse's own items, what stays put, the margins, the page text, what is selected, saved settings
        var doc = needDoc();
        return withPoints(function () {
            var sp = spreadOf(doc), r = spreadRect(sp), items = sp.pageItems, out = [], others = [], texts = [], i, rec, key = '', pa, area, o;
            zmap = stackMap(sp);
            try { key = String(doc.name) + '#' + String(doc.id); } catch (e) { key = String(doc.name); }
            for (i = 0; i < items.length; i++) {
                rec = out.length < 400 ? describe(items[i], r) : null;
                if (rec) { out.push(rec); continue; }
                if (labelOf(items[i], KEY) !== '' || others.length >= 150) continue;
                o = describeOther(items[i], r);
                if (o) { others.push({ id: o.id, zi: o.zi, k: o.k, n: o.n, x: o.x, y: o.y, w: o.w, h: o.h }); if (o.t && texts.length < 30) texts.push(o.t); }
            }
            pa = pageAreas(sp, r);
            area = { x: 1e9, y: 1e9, w: 0, h: 0 };
            (function () {
                var x1 = 1e9, y1 = 1e9, x2 = -1e9, y2 = -1e9, j, a;
                for (j = 0; j < pa.length; j++) {
                    a = pa[j].inner; x1 = Math.min(x1, a.x); y1 = Math.min(y1, a.y); x2 = Math.max(x2, a.x + a.w); y2 = Math.max(y2, a.y + a.h);
                }
                area = pa.length ? { x: x1, y: y1, w: x2 - x1, h: y2 - y1 } : { x: 0, y: 0, w: r.w, h: r.h };
            })();
            zmap = null;
            return {
                hasDoc: true,
                doc: { key: key, name: String(doc.name) },
                spread: r, spreadIndex: (function () { try { return sp.index; } catch (e) { return 0; } })(),
                area: area, pages: pa, others: others, texts: texts,
                items: out, sel: selectedIds(doc), meta: labelOf(doc, DOCKEY)
            };
        });
    };

    M.thumb = function (a) {   // a small JPEG preview of one of your frames (read only), for colour and mood analysis
        var doc = needDoc(), it = findItem(doc, a.id), f, folder, pr, old = {}, ppi, w, h, gb;
        if (!it) throw new Error('That image is no longer on the page.');
        folder = Folder(a.dir);
        if (!folder.exists) folder.create();
        f = File(a.dir + '/thumb_' + a.id + '.jpg');
        return withPoints(function () {
            gb = it.geometricBounds; w = Math.max(1, num(gb[3]) - num(gb[1])); h = Math.max(1, num(gb[2]) - num(gb[0]));
            ppi = Math.max(20, Math.min(144, Math.round(72 * (a.max || 640) / Math.max(w, h))));
            pr = app.jpegExportPreferences;
            try { old.res = pr.exportResolution; old.q = pr.jpegQuality; old.aa = pr.antiAlias; } catch (e) {}
            var made = false, why = '', lk, ext;
            try {
                try { pr.exportResolution = ppi; } catch (e1) {}
                try { pr.antiAlias = true; } catch (e2) {}
                try { pr.jpegQuality = JPEGOptionsQuality.MEDIUM; } catch (e3) {}
                it.exportFile(ExportFormat.JPG, f, false);
                made = f.exists;
            } catch (e0) {
                why = String(e0 && e0.message ? e0.message : e0);
            } finally {
                try { if (old.res !== undefined) pr.exportResolution = old.res; } catch (e4) {}
                try { if (old.q !== undefined) pr.jpegQuality = old.q; } catch (e5) {}
                try { if (old.aa !== undefined) pr.antiAlias = old.aa; } catch (e6) {}
            }
            if (made) return { path: f.fsName, ppi: ppi };
            lk = linkInfo(it);   // fallback: the linked picture itself, when it is a kind a browser can read
            ext = lk.path.replace(/^.*\./, '').toLowerCase();
            if (lk.path && (ext === 'jpg' || ext === 'jpeg' || ext === 'png') && File(lk.path).exists) return { path: lk.path, ppi: 0, direct: true };
            throw new Error('InDesign could not make a preview of that image' + (why ? ' (' + why + ')' : '') + '.');
        });
    };

    M.place = function (a) {   // a new frame with the picture Muse prepared; the frame is a Muse item (labelled, on the "Muse" layer)
        var doc = needDoc();
        return inUndo(a.undo || 'Muse: Add', function () {
            return withPoints(function () { return { id: placeImpl(doc, a) }; });
        });
    };

    M.replace = function (a) {   // swap the picture inside a Muse item (Replace, Recolour). Never works on your own images
        var doc = needDoc();
        return inUndo(a.undo || 'Muse: Replace', function () {
            return withPoints(function () {
                var it = findItem(doc, a.id), sp, r, rot = 0, f = File(a.file);
                if (!it) throw new Error('That item is no longer on the page.');
                if (!isMuse(it)) throw new Error('Muse only replaces things it added. Your own images are never changed.');
                if (!f.exists) throw new Error('Muse could not find the picture it prepared.');
                sp = spreadOf(doc); r = spreadRect(sp);
                try { rot = num(it.rotationAngle); } catch (e) {}
                if (a.w && Math.abs(rot) < 0.01) it.geometricBounds = [r.y + a.y, r.x + a.x, r.y + a.y + a.h, r.x + a.x + a.w];
                it.place(f);
                it.fit(FitOptions.PROPORTIONALLY);
                it.fit(FitOptions.CENTER_CONTENT);
                if (a.meta) it.insertLabel(KEY, a.meta);
                if (a.label) it.label = a.label;
                return { id: it.id };
            });
        });
    };

    M.apply = function (a) {   // Shuffle and layouts: move and scale the listed frames (never rotates, crops, adds or removes)
        var doc = needDoc(), moved = 0, scaled = 0, skipped = [], notScaled = [], refused = '';
        inUndo(a.undo || 'Muse: Rearrange', function () {
            withPoints(function () {
                var r = spreadRect(spreadOf(doc)), i, it, t, st, probed = false, list = [], gb, cw;
                for (i = 0; i < a.items.length; i++) {
                    t = a.items[i]; it = findItem(doc, t.id);
                    if (!it) { skipped.push(t.id); continue; }
                    try { if (it.locked) { skipped.push(t.id); continue; } } catch (e) {}
                    list.push({ it: it, t: t });
                }
                /* before changing anything: does this InDesign scale a picture together with its frame? Try it once and put it straight back */
                for (i = 0; i < list.length && !probed; i++) {
                    gb = list[i].it.geometricBounds; cw = num(gb[3]) - num(gb[1]);
                    if (cw > 0 && Math.abs(list[i].t.w / cw - 1) > 0.002) {
                        probed = true;
                        if (!probeScale(list[i].it)) {
                            refused = 'In this document InDesign scales a frame without its picture, which would crop your images. Muse stopped before changing anything.';
                            return;
                        }
                    }
                }
                for (i = 0; i < list.length; i++) {
                    t = list[i].t; it = list[i].it;
                    try {
                        if (t.move) { moveTo(it, r.x + t.x, r.y + t.y); moved++; continue; }
                        /* turn first (about the centre): InDesign's bounds of a turned item are the box that encloses it, so the box is sized and placed
                           at the angle it will keep, and a tilted cut-out fits the room the layout gave it */
                        if (t.rotTo !== undefined) { cw = num(it.rotationAngle); if (Math.abs(t.rotTo - cw) > 0.05) rotateBy(it, t.rotTo - cw); }
                        else if (t.r && Math.abs(t.r) > 0.05) rotateBy(it, t.r);
                        st = setFrame(it, r.x + t.x, r.y + t.y, t.w, t.h);
                        moved++;
                        if (st === 'scaled') scaled++; else if (st === 'moved') notScaled.push(t.id);
                    } catch (e2) { skipped.push(t.id); }
                }
                /* stacking order (only the listed items, and only when asked). A layout gives each item a rank z, lowest at the back: each one is brought
                   to the front in turn. Cancel gives where each item was in the spread's stacking list (zu); which end of that list is the front is worked
                   out here, and when it cannot be, the stacking is left as it is rather than guessed. A frame Muse made always ends up behind its picture. */
                var zl = [], raw = false, sign = 0, sp2 = spreadOf(doc), ref;
                for (i = 0; i < list.length; i++) {
                    if (typeof list[i].t.zu === 'number') { zl.push(list[i]); raw = true; }
                    else if (typeof list[i].t.z === 'number') zl.push(list[i]);
                }
                if (raw) {
                    for (i = 0; i < zl.length && !sign; i++) sign = frontSign(sp2, zl[i].it);   // that item is brought to the front again below anyway
                    if (!sign) zl = [];
                    else zl.sort(function (p, q) { return sign * (p.t.zu - q.t.zu); });
                } else zl.sort(function (p, q) { return p.t.z - q.t.z; });
                for (i = 0; i < zl.length; i++) { try { zl[i].it.bringToFront(); } catch (e3) {} }
                if (raw && sign) {
                    for (i = 0; i < list.length; i++) {
                        if (list[i].t.behind === undefined) continue;
                        ref = findItem(doc, list[i].t.behind);
                        if (ref && sign * (stackPos(sp2, list[i].it) - stackPos(sp2, ref)) > 0) sendBehind(sp2, list[i].it, ref);
                    }
                }
            });
        });
        if (refused) return { moved: 0, scaled: 0, notScaled: [], skipped: [], refused: refused };
        return { moved: moved, scaled: scaled, notScaled: notScaled, skipped: skipped };
    };

    /* where each linked picture came from: what the file says about itself, plus (on a Mac) the web address macOS recorded when it was downloaded */
    function asq(s) { return String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }   // for a string inside AppleScript
    function pad2(n) { return n < 10 ? '0' + n : String(n); }
    function isoDay(d) { try { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); } catch (e) { return ''; } }
    function whereFroms(paths) {
        var res = {}, i, s, out, parts, j, m, re, u, urls;
        if (File.fs !== 'Macintosh' || !paths.length) return res;
        s = 'set out to ""\r';
        for (i = 0; i < paths.length; i++) {
            s += 'try\r' +
                'set p to "' + asq(paths[i]) + '"\r' +
                'set r to do shell script "xattr -px com.apple.metadata:kMDItemWhereFroms " & quoted form of p & " 2>/dev/null | xxd -r -p | plutil -p - 2>/dev/null"\r' +
                'set out to out & "@@" & p & "@@" & r & "@@END@@"\r' +
                'end try\r';
        }
        s += 'return out';
        try { out = String(app.doScript(s, ScriptLanguage.APPLESCRIPT_LANGUAGE)); } catch (e) { return res; }
        parts = out.split('@@END@@');
        for (j = 0; j < parts.length; j++) {
            m = /^@@([\s\S]*?)@@([\s\S]*)$/.exec(parts[j]);
            if (!m) continue;
            urls = []; re = /"(https?:[^"]+)"/g;
            while ((u = re.exec(m[2])) !== null) urls.push(u[1]);
            res[m[1]] = urls;
        }
        return res;
    }
    function pngAlpha(path) {   // does this PNG carry transparency? (colour type 4 or 6, or a tRNS block). Reads only the start of the file.
        var f, head, ct, ok = false;
        try {
            f = File(path); f.encoding = 'BINARY';
            if (f.open('r')) {
                head = String(f.read(512)); f.close();
                if (head.charCodeAt(1) === 80 && head.charCodeAt(2) === 78) {   // "PN" of the PNG signature
                    ct = head.charCodeAt(25);
                    ok = (ct === 4 || ct === 6) || head.indexOf('tRNS') > 0;
                }
            }
        } catch (e) {}
        return ok;
    }
    function zoneUrls(path) {   // Windows: Chrome, Edge and Firefox record where a download came from in the file's "Zone.Identifier" stream (best effort)
        var f, txt = '', host = '', ref = '', m, out = [];
        try { f = File(path + ':Zone.Identifier'); if (f.open('r')) { txt = String(f.read()); f.close(); } } catch (e) {}
        m = /HostUrl=(https?:[^\r\n]*)/i.exec(txt); if (m) host = m[1];
        m = /ReferrerUrl=(https?:[^\r\n]*)/i.exec(txt); if (m) ref = m[1];
        if (host) out.push(host);
        if (ref) out.push(ref);
        return out;
    }
    M.refs = function (a) {   // read only: nothing in the document is changed
        var doc = needDoc(), out = [], paths = [], i, it, lk, rec, f, x, from;
        for (i = 0; i < a.ids.length; i++) {
            it = findItem(doc, a.ids[i]);
            if (!it) continue;
            rec = { id: a.ids[i], name: '', path: '', from: [], xmp: {}, created: '', modified: '', ext: '', alpha: false, vector: false };
            lk = null;
            try { lk = it.allGraphics[0].itemLink; rec.name = String(lk.name); rec.path = String(lk.filePath); } catch (e) {}
            if (lk) {
                try {
                    x = lk.linkXmp;
                    rec.xmp = {
                        author: String(x.author || ''), title: String(x.documentTitle || ''), rights: String(x.copyrightNotice || ''),
                        url: String(x.copyrightInfoURL || ''), desc: String(x.description || ''), date: x.creationDate ? isoDay(x.creationDate) : ''
                    };
                } catch (e1) {}
            }
            rec.ext = String(rec.name).replace(/^.*\./, '').toLowerCase();
            rec.vector = /^(ai|eps|svg|pdf)$/.test(rec.ext);
            if (rec.path && rec.ext === 'png') rec.alpha = pngAlpha(rec.path);
            if (rec.path) {
                try { f = File(rec.path); rec.created = isoDay(f.created); rec.modified = isoDay(f.modified); } catch (e2) {}
                paths.push(rec.path);
            }
            out.push(rec);
        }
        from = whereFroms(paths);
        for (i = 0; i < out.length; i++) {
            if (!out[i].path) continue;
            if (from[out[i].path]) out[i].from = from[out[i].path];
            else if (File.fs === 'Windows') out[i].from = zoneUrls(out[i].path);
        }
        return { items: out };
    };

    function unframeImpl(sp, of, all) {   // removes frames Muse made (those of the listed pictures, or all of them). Never anything else
        var items = sp.pageItems, i, j, m, doomed = [], want, n = 0;
        for (i = 0; i < items.length; i++) {
            m = labelOf(items[i], KEY);
            if (m === '') continue;
            try { m = parse(m); } catch (e) { continue; }
            if (!m || m.type !== 'frame') continue;
            if (!all) {
                want = false;
                for (j = 0; j < (of || []).length; j++) if (of[j] === m.of) want = true;
                if (!want) continue;
            }
            doomed.push(items[i]);
        }
        for (i = 0; i < doomed.length; i++) { try { doomed[i].locked = false; } catch (e1) {} try { doomed[i].remove(); n++; } catch (e2) {} }
        return n;
    }

    M.decorate = function (a) {   // frames behind some pictures and little designs on top, as ONE Undo step. Nothing of yours is touched.
        var doc = needDoc(), frames = [], details = [], skipped = [];
        inUndo(a.undo || 'Muse: Embellish', function () {
            withPoints(function () {
                var sp = spreadOf(doc), r = spreadRect(sp), prev = activeLayerOf(doc), list, i;
                if (a.unframe && a.unframe.length) unframeImpl(sp, a.unframe, false);   // a new frame replaces the one Muse made earlier for that picture
                list = a.frames || [];
                for (i = 0; i < list.length; i++) {
                    try { frames.push(frameImpl(doc, sp, r, list[i])); } catch (e) { skipped.push({ of: list[i].of, why: String(e && e.message ? e.message : e) }); }
                }
                list = a.details || [];
                for (i = 0; i < list.length; i++) {
                    try { details.push(placeImpl(doc, list[i])); } catch (e1) { skipped.push({ file: list[i].label, why: String(e1 && e1.message ? e1.message : e1) }); }
                }
                restoreLayer(doc, prev);
            });
        });
        return { frames: frames, details: details, skipped: skipped };
    };

    M.unframe = function (a) {   // takes away the frames Muse made (for the listed pictures, or all of them)
        var doc = needDoc(), n = 0;
        inUndo(a.undo || 'Muse: Remove frames', function () { n = unframeImpl(spreadOf(doc), a.of, !!a.all); });
        return { removed: n };
    };

    M.removeMany = function (a) {   // Cancel after Embellish: removes exactly the items Muse just made (and only items Muse made)
        var doc = needDoc(), n = 0;
        inUndo(a.undo || 'Muse: Remove', function () {
            var i, it;
            for (i = 0; i < a.ids.length; i++) {
                it = findItem(doc, a.ids[i]);
                if (it && isMuse(it)) { try { it.locked = false; } catch (e) {} try { it.remove(); n++; } catch (e2) {} }
            }
        });
        return { removed: n };
    };

    M.swatches = function (a) {   // add a palette to the Swatches panel (RGB), named "Muse #RRGGBB"
        var doc = needDoc(), names = [];
        inUndo(a.undo || 'Muse: Add colours', function () {
            var i;
            for (i = 0; i < a.colors.length; i++) names.push(swatchFor(doc, a.colors[i], a.prefix || 'Muse').name);
        });
        return { names: names };
    };

    M.strip = function (a) {   // a palette as a row of filled frames (grouped, labelled as a Muse item) plus its swatches
        var doc = needDoc();
        return inUndo(a.undo || 'Muse: Add colours', function () {
            return withPoints(function () {
                var sp = spreadOf(doc), r = spreadRect(sp), prev = activeLayerOf(doc), layer = layerFor(doc, LAYER, false), none = doc.swatches.item('None');
                var n = a.colors.length, cw = a.w / n, rects = [], i, rect, grp;
                for (i = 0; i < n; i++) {
                    rect = sp.rectangles.add(layer, undefined, undefined, {
                        geometricBounds: [r.y + a.y, r.x + a.x + i * cw, r.y + a.y + a.h, r.x + a.x + (i + 1) * cw],
                        fillColor: swatchFor(doc, a.colors[i], a.prefix || 'Muse'), strokeColor: none, strokeWeight: 0
                    });
                    rects.push(rect);
                }
                grp = sp.groups.add(rects);
                grp.label = a.label || 'Muse colours';
                grp.insertLabel(KEY, a.meta);
                restoreLayer(doc, prev);
                return { id: grp.id };
            });
        });
    };

    M.backdrop = function (a) {   // a page-sized picture behind everything; replaces the previous Muse backdrop
        var doc = needDoc();
        return inUndo(a.undo || 'Muse: Backdrop', function () {
            return withPoints(function () {
                var sp = spreadOf(doc), r = spreadRect(sp), items = sp.pageItems, i, m, doomed = [];
                for (i = 0; i < items.length; i++) {
                    m = labelOf(items[i], KEY);
                    if (m !== '') { try { if (parse(m).type === 'backdrop') doomed.push(items[i]); } catch (e) {} }
                }
                for (i = 0; i < doomed.length; i++) { try { doomed[i].locked = false; } catch (e1) {} doomed[i].remove(); }
                a.backdrop = true; a.lock = true; a.x = 0; a.y = 0; a.w = r.w; a.h = r.h;
                return { id: placeImpl(doc, a) };
            });
        });
    };

    M.remove = function (a) {   // only ever removes items Muse made (used to take the backdrop off)
        var doc = needDoc(), done = 0;
        inUndo(a.undo || 'Muse: Remove', function () {
            var it = findItem(doc, a.id);
            if (it && isMuse(it)) { try { it.locked = false; } catch (e) {} it.remove(); done = 1; }
        });
        return { removed: done };
    };

    M.credits = function (a) {   // the reference list as a text frame in free room on the spread (updates it if it is already there)
        var doc = needDoc();
        return inUndo(a.undo || 'Muse: Add credits', function () {
            return withPoints(function () {
                var sp = spreadOf(doc), r = spreadRect(sp), items = sp.pageItems, i, m, tf = null, prev = activeLayerOf(doc), layer;
                for (i = 0; i < items.length; i++) {
                    m = labelOf(items[i], KEY);
                    if (m !== '') { try { if (parse(m).type === 'credits') { tf = items[i]; break; } } catch (e) {} }
                }
                if (tf) { tf.contents = a.text; return { id: tf.id, updated: true }; }   // already there: only the words change, it stays where you put it
                layer = layerFor(doc, LAYER, false);
                tf = sp.textFrames.add(layer, undefined, undefined, {   // where the panel found free room (off your text and pictures), or the old place at the bottom
                    geometricBounds: a.w ? [r.y + a.y, r.x + a.x, r.y + a.y + a.h, r.x + a.x + a.w] : [r.y + r.h - a.h - 24, r.x + 24, r.y + r.h - 24, r.x + r.w - 24], contents: a.text
                });
                if (a.pt) { try { tf.parentStory.pointSize = a.pt; } catch (e1) {} }
                try { tf.fit(FitOptions.FRAME_TO_CONTENT); } catch (e2) {}   // as tall as the list, no taller
                tf.label = 'Muse credits';
                tf.insertLabel(KEY, ser({ v: 1, type: 'credits' }));
                restoreLayer(doc, prev);
                return { id: tf.id, updated: false };
            });
        });
    };

    M.select = function (a) {
        var doc = needDoc(), arr = [], i, it;
        for (i = 0; i < a.ids.length; i++) { it = findItem(doc, a.ids[i]); if (it) arr.push(it); }
        if (arr.length) app.select(arr);
        return { n: arr.length };
    };

    M.setDoc = function (a) {   // this project's settings live inside the InDesign document
        var doc = needDoc();
        if (labelOf(doc, DOCKEY) !== a.json) doc.insertLabel(DOCKEY, a.json);
        return { saved: true };
    };

    M.setSrc = function (a) {   // credit details for one of your own images (kept on the frame, the image is not touched)
        var doc = needDoc(), it = findItem(doc, a.id);
        if (!it) throw new Error('That image is no longer on the page.');
        if (isMuse(it)) throw new Error('Credit details are for your own images.');
        it.insertLabel(SRCKEY, a.json);
        return { saved: true };
    };

    M.call = function (name, json) {
        var out;
        try {
            if (name === 'call' || typeof M[name] !== 'function') throw new Error('Unknown Muse action: ' + name);
            out = { ok: true, data: M[name](json ? parse(json) : {}) };
        } catch (e) {
            out = { ok: false, error: String(e && e.message ? e.message : e), line: e && e.line ? e.line : 0 };
        }
        return ser(out);
    };
    return M;
})();
