import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent as RPE } from 'react';
import { MousePointer2, Hand, Minus, Square, Hexagon, Ruler, Type, BrickWall, Box, Spline, Grid3x3, Magnet, Download, Trash2, Save, ZoomIn, ZoomOut, Maximize, Tag, X } from 'lucide-react';
import { useStore, newId } from '../store/store';
import { useL, LAYER_LABEL } from '../i18n';
import { Btn, cx, EditText, Toggle, NumField } from '../components/ui';
import Inspector from '../components/Inspector';
import { SYSTEM_COLOR } from '../three/models';
import { boqByCode } from '../data/boq';
import type { Layer, SceneComponent, Shape2D, XZ } from '../types';
import { downloadBlob } from '../lib/download';

type Tool = 'select' | 'pan' | 'line' | 'wall' | 'rect' | 'polygon' | 'dim' | 'text' | 'measure' | 'structure';
interface View { x: number; z: number; k: number }

const FILL: Partial<Record<SceneComponent['type'], string>> = {
  pool: '#1fb5c4', waterfall: '#d6bf96', building: '#dccaa6', wall: '#c9b48e', deck: '#e8dcc2', path: '#efe4cc', landscapeBed: '#7d9b55',
  bridge: '#8b5a2b', bench: '#8a5a32', planter: '#b56a3c', steelStair: '#8f969c', slide: '#127a7a', pergola: '#7a5535', barCounter: '#efe4cf',
};

export default function Design2D() {
  const L = useL();
  const s = useStore();
  const { doc, lang } = s;
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>({ x: -45, z: -32, k: 12 });
  const [tool, setTool] = useState<Tool>('select');
  const [grid, setGrid] = useState(true);
  const [snap, setSnap] = useState(true);
  const [labels, setLabels] = useState(true);
  const [layer2d, setLayer2d] = useState<Record<string, boolean>>({ components: true, piping: true, electrical: true, lighting: true, landscape: true, annotations: true, fire: true });
  const [draft, setDraft] = useState<XZ[]>([]);
  const [cursor, setCursor] = useState<XZ>([0, 0]);
  const [shapeSel, setShapeSel] = useState<string | null>(null);
  const [vertexSel, setVertexSel] = useState<number | null>(null);
  const drag = useRef<null | { kind: 'pan' | 'comp' | 'shape' | 'vertex' | 'resize' | 'draw'; start: XZ; orig?: unknown; id?: string; idx?: number; sx?: number; sy?: number; handle?: [number, number] }>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });

  useEffect(() => {
    const el = svgRef.current?.parentElement; if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const fit = useCallback(() => { const k = Math.min(size.w / 150, size.h / 115); setView({ k, x: -size.w / k / 2, z: -size.h / k / 2 + 2 }); }, [size]);
  useEffect(() => { fit(); }, [size.w > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  const toWorld = (e: { clientX: number; clientY: number }): XZ => {
    const r = svgRef.current!.getBoundingClientRect();
    return [view.x + (e.clientX - r.left) / view.k, view.z + (e.clientY - r.top) / view.k];
  };
  const sn = (p: XZ): XZ => (snap ? [Math.round(p[0] * 2) / 2, Math.round(p[1] * 2) / 2] : [+p[0].toFixed(2), +p[1].toFixed(2)]);

  const comps = doc.components.filter((c) => c.visible && !c.existing && c.id !== 'farm');
  const sel = doc.components.find((c) => c.id === s.selectedId);
  const visibleLayer = (c: SceneComponent) => {
    if (c.type === 'pipeRun') return layer2d.piping;
    if (c.type === 'cableRun') return layer2d.electrical;
    if (c.layer === 'lighting' || c.type === 'lightGroup') return layer2d.lighting;
    if (c.layer === 'fire') return layer2d.fire;
    if (c.layer === 'landscape') return layer2d.landscape;
    return layer2d.components;
  };

  /* ---------------- pointer handling ---------------- */
  const onDown = (e: RPE<SVGSVGElement>) => {
    const w = toWorld(e); const p = sn(w);
    (e.target as Element).setPointerCapture?.(e.pointerId);
    if (tool === 'pan' || e.button === 1 || e.button === 2) { drag.current = { kind: 'pan', start: [e.clientX, e.clientY], orig: { ...view } }; return; }
    if (tool === 'select') { s.select(null); setShapeSel(null); setVertexSel(null); drag.current = { kind: 'pan', start: [e.clientX, e.clientY], orig: { ...view } }; return; }
    if (tool === 'text') {
      const txt = prompt(L('Label text', 'نص التسمية')); if (!txt) return;
      const id = newId('sh'); s.edit((d) => { d.shapes.push({ id, kind: 'text', x: p[0], z: p[1], text: txt, color: '#c9a45a', size: 0.9 }); }); setShapeSel(id); return;
    }
    if (tool === 'polygon') { setDraft([...draft, p]); return; }
    if (tool === 'wall' || tool === 'line') {
      if (draft.length === 0) { setDraft([p]); return; }
      const a = draft[draft.length - 1];
      if (tool === 'wall') {
        const len = Math.hypot(p[0] - a[0], p[1] - a[1]); if (len < 0.2) { setDraft([]); return; }
        const ang = Math.atan2(p[1] - a[1], p[0] - a[0]);
        const wc: SceneComponent = { id: newId('wall'), type: 'wall', name: 'New wall', nameAr: 'جدار جديد', layer: 'custom', pkg: 'civil', position: [(a[0] + p[0]) / 2, 0, (a[1] + p[1]) / 2], rotationY: +(-ang * 180 / Math.PI).toFixed(1), size: [+len.toFixed(2), 2.4, 0.3], color: '#d9c7a3', material: 'limestone', visible: true, boqRefs: [], taskIds: [], status: 'not_started', progress: 0, notes: 'Drawn in 2D plan', specs: {}, before: 'hidden' };
        s.edit((d) => { d.components.push(wc); });
      }
      setDraft([...draft, p]); return;
    }
    // drag-to-draw tools
    drag.current = { kind: 'draw', start: p };
    setDraft([p, p]);
  };
  const onMove = (e: RPE<SVGSVGElement>) => {
    const w = toWorld(e); setCursor(w);
    const d = drag.current; if (!d) { if (draft.length && (tool === 'polygon' || tool === 'wall' || tool === 'line')) setDraft((x) => x); return; }
    if (d.kind === 'pan') { const o = d.orig as View; setView({ ...o, x: o.x - (e.clientX - d.start[0]) / o.k, z: o.z - (e.clientY - d.start[1]) / o.k }); return; }
    const p = sn(w); const dx = p[0] - d.start[0], dz = p[1] - d.start[1];
    if (d.kind === 'draw') { setDraft([d.start, p]); return; }
    if (d.kind === 'comp' && d.id) { const o = d.orig as [number, number, number]; s.patch((doc) => { const c = doc.components.find((x) => x.id === d.id); if (c) c.position = [+(o[0] + dx).toFixed(2), o[1], +(o[2] + dz).toFixed(2)]; }); return; }
    if (d.kind === 'vertex' && d.id != null && d.idx != null) {
      const c = doc.components.find((x) => x.id === d.id); if (!c) return;
      s.patch((doc) => { const cc = doc.components.find((x) => x.id === d.id); if (cc?.points) cc.points[d.idx!] = [+(p[0] - cc.position[0]).toFixed(2), +(p[1] - cc.position[2]).toFixed(2)]; });
      return;
    }
    if (d.kind === 'resize' && d.id && d.handle) {
      const o = d.orig as { size: [number, number, number]; pos: [number, number, number]; rot: number };
      const th = (-o.rot * Math.PI) / 180; const cos = Math.cos(th), sin = Math.sin(th);
      const lx = dx * cos + dz * sin, lz = -dx * sin + dz * cos; // world delta → local
      const nw = Math.max(0.2, o.size[0] + lx * d.handle[0]); const nd = Math.max(0.2, o.size[2] + lz * d.handle[1]);
      const cxl = ((nw - o.size[0]) / 2) * d.handle[0], czl = ((nd - o.size[2]) / 2) * d.handle[1];
      s.patch((doc) => { const c = doc.components.find((x) => x.id === d.id); if (c) { c.size = [+nw.toFixed(2), c.size[1], +nd.toFixed(2)]; c.position = [+(o.pos[0] + cxl * cos - czl * sin).toFixed(2), c.position[1], +(o.pos[2] + cxl * sin + czl * cos).toFixed(2)]; } });
      return;
    }
    if (d.kind === 'shape' && d.id) {
      const o = d.orig as Shape2D;
      s.patch((doc) => {
        const i = doc.shapes.findIndex((x) => x.id === d.id); if (i < 0) return;
        const sh: Shape2D = structuredClone(o);
        if (sh.kind === 'rect' || sh.kind === 'text') { sh.x += dx; sh.z += dz; }
        else if (sh.kind === 'dim') { sh.a = [sh.a[0] + dx, sh.a[1] + dz]; sh.b = [sh.b[0] + dx, sh.b[1] + dz]; }
        else sh.points = sh.points.map(([x, z]) => [x + dx, z + dz] as XZ);
        doc.shapes[i] = sh;
      });
    }
  };
  const onUp = () => {
    const d = drag.current; drag.current = null;
    if (!d || d.kind !== 'draw' || draft.length < 2) return;
    const [a, b] = draft; setDraft([]);
    if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.2) return;
    if (tool === 'rect') { const id = newId('sh'); s.edit((doc) => { doc.shapes.push({ id, kind: 'rect', x: Math.min(a[0], b[0]), z: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), d: Math.abs(b[1] - a[1]), color: '#4fc3f7', label: '' }); }); setShapeSel(id); }
    if (tool === 'dim') { const id = newId('sh'); s.edit((doc) => { doc.shapes.push({ id, kind: 'dim', a, b, color: '#c9a45a', offset: 0 }); }); }
    if (tool === 'structure') {
      const id = newId('box');
      const c: SceneComponent = { id, type: 'box', name: 'New structure', nameAr: 'منشأ جديد', layer: 'custom', pkg: 'architectural', position: [+((a[0] + b[0]) / 2).toFixed(2), 0, +((a[1] + b[1]) / 2).toFixed(2)], rotationY: 0, size: [+Math.abs(b[0] - a[0]).toFixed(2), 3, +Math.abs(b[1] - a[1]).toFixed(2)], color: '#d7c39c', material: 'limestone', visible: true, boqRefs: [], taskIds: [], status: 'not_started', progress: 0, notes: 'Drawn in 2D plan', specs: {}, before: 'hidden' };
      s.edit((doc) => { doc.components.push(c); }); s.select(id); setTool('select');
      s.notify(L('Structure added — also visible in the 3D model', 'تمت الإضافة — تظهر في النموذج ثلاثي الأبعاد'), 'info');
    }
  };
  const finishPoly = () => {
    if (tool === 'polygon' && draft.length >= 3) { const id = newId('sh'); const pts = draft; s.edit((d) => { d.shapes.push({ id, kind: 'polygon', points: pts, color: '#81c784', label: '' }); }); setShapeSel(id); }
    if (tool === 'line' && draft.length >= 2) { const id = newId('sh'); const pts = draft; s.edit((d) => { d.shapes.push({ id, kind: 'line', points: pts, color: '#e0e0e0', width: 2 }); }); setShapeSel(id); }
    setDraft([]);
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName; if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Enter') finishPoly();
      if (e.key === 'Escape') { setDraft([]); setShapeSel(null); setVertexSel(null); }
      if ((e.key === 'Delete' || e.key === 'Backspace') && shapeSel) { const id = shapeSel; s.edit((d) => { d.shapes = d.shapes.filter((x) => x.id !== id); }); setShapeSel(null); }
      if ((e.key === 'Delete') && vertexSel != null && sel?.points && sel.points.length > 2) { const id = sel.id, i = vertexSel; s.edit((d) => { const c = d.components.find((x) => x.id === id); c?.points?.splice(i, 1); }); setVertexSel(null); }
    };
    window.addEventListener('keydown', h); return () => window.removeEventListener('keydown', h);
  });
  const onWheel = (e: React.WheelEvent) => {
    const w = toWorld(e); const k = Math.max(2, Math.min(200, view.k * (e.deltaY < 0 ? 1.15 : 1 / 1.15)));
    setView({ k, x: w[0] - (w[0] - view.x) * (view.k / k), z: w[1] - (w[1] - view.z) * (view.k / k) });
  };
  const zoom = (f: number) => { const cx = view.x + size.w / view.k / 2, cz = view.z + size.h / view.k / 2; const k = Math.max(2, Math.min(200, view.k * f)); setView({ k, x: cx - size.w / k / 2, z: cz - size.h / k / 2 }); };

  const startComp = (e: RPE, c: SceneComponent) => {
    if (tool !== 'select') return; e.stopPropagation();
    s.select(c.id); setShapeSel(null); setVertexSel(null); s.checkpoint();
    drag.current = { kind: 'comp', start: sn(toWorld(e)), orig: [...c.position], id: c.id };
  };
  const startShape = (e: RPE, sh: Shape2D) => { if (tool !== 'select') return; e.stopPropagation(); setShapeSel(sh.id); s.select(null); s.checkpoint(); drag.current = { kind: 'shape', start: sn(toWorld(e)), orig: structuredClone(sh), id: sh.id }; };

  const sw = 1 / view.k; // 1px in world units
  const gridLines = useMemo(() => {
    if (!grid) return null;
    const step = view.k > 25 ? 1 : view.k > 8 ? 5 : 10;
    const x0 = Math.floor(view.x / step) * step, z0 = Math.floor(view.z / step) * step; const x1 = view.x + size.w / view.k, z1 = view.z + size.h / view.k;
    const out: JSX.Element[] = [];
    for (let x = x0; x <= x1; x += step) out.push(<line key={'x' + x} x1={x} x2={x} y1={z0} y2={z1} stroke={x % (step * 5) === 0 ? '#2c4a7c' : '#16294d'} strokeWidth={sw} />);
    for (let z = z0; z <= z1; z += step) out.push(<line key={'z' + z} y1={z} y2={z} x1={x0} x2={x1} stroke={z % (step * 5) === 0 ? '#2c4a7c' : '#16294d'} strokeWidth={sw} />);
    return out;
  }, [grid, view, size, sw]);

  const nm = (c: SceneComponent) => (lang === 'ar' ? c.nameAr : c.name);
  const pool = doc.components.find((c) => c.id === 'pool');
  const deck = doc.components.find((c) => c.id === 'deck');
  const fence = doc.components.find((c) => c.id === 'fence');
  const polyLen = (pts?: XZ[]) => (pts ?? []).reduce((a, p, i, arr) => (i ? a + Math.hypot(p[0] - arr[i - 1][0], p[1] - arr[i - 1][1]) : 0), 0);
  const area = (pts: XZ[]) => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  const shapeObj = doc.shapes.find((x) => x.id === shapeSel);

  /* ---------------- export ---------------- */
  const buildExportSVG = () => {
    const svg = svgRef.current!; const clone = svg.cloneNode(true) as SVGSVGElement;
    const W = 2400, H = 1800; const ext = { x: -72, z: -56, w: 144, h: 108 }; const k = Math.min(W / ext.w, (H - 160) / ext.h);
    clone.setAttribute('width', String(W)); clone.setAttribute('height', String(H)); clone.setAttribute('viewBox', `0 0 ${W} ${H}`); clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const g = clone.querySelector('#world') as SVGGElement; g.setAttribute('transform', `translate(${-ext.x * k},${-ext.z * k + 40}) scale(${k})`);
    clone.querySelectorAll('[data-noexport]').forEach((n) => n.remove());
    const ns = 'http://www.w3.org/2000/svg';
    const bg = document.createElementNS(ns, 'rect'); bg.setAttribute('width', String(W)); bg.setAttribute('height', String(H)); bg.setAttribute('fill', '#0a1730'); clone.insertBefore(bg, clone.firstChild);
    const tb = document.createElementNS(ns, 'g');
    tb.innerHTML = `<rect x="0" y="${H - 120}" width="${W}" height="120" fill="#060d1c" stroke="#c9a45a"/><text x="30" y="${H - 72}" fill="#ecd9a8" font-size="34" font-family="Inter,Cairo,sans-serif" font-weight="700">${doc.info.name} — ${doc.info.subtitle}</text><text x="30" y="${H - 32}" fill="#cbd5e1" font-size="20" font-family="Inter,sans-serif">2D site plan · scale bar 10 m = ${(10 * k).toFixed(0)} px · CONCEPTUAL / NOT VERIFIED AGAINST APPROVED DRAWINGS · ${new Date().toLocaleDateString()}</text><rect x="${W - 400}" y="${H - 80}" width="${10 * k}" height="12" fill="#c9a45a"/><text x="${W - 400}" y="${H - 90}" fill="#ecd9a8" font-size="18">0        10 m</text><text x="${W - 80}" y="${H - 50}" fill="#ecd9a8" font-size="40">N↑</text>`;
    clone.appendChild(tb);
    return new XMLSerializer().serializeToString(clone);
  };
  const svgToPng = (svgStr: string) => new Promise<Blob>((res, rej) => {
    const img = new Image(); img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d')!; g.drawImage(img, 0, 0); c.toBlob((b) => (b ? res(b) : rej(new Error('PNG export failed'))), 'image/png'); };
    img.onerror = () => rej(new Error('SVG render failed')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgStr);
  });
  const exportAs = async (fmt: 'svg' | 'png' | 'pdf') => {
    try {
      const str = buildExportSVG();
      if (fmt === 'svg') downloadBlob(new Blob([str], { type: 'image/svg+xml' }), 'pool-2D-plan.svg');
      else {
        const png = await svgToPng(str);
        if (fmt === 'png') downloadBlob(png, 'pool-2D-plan.png');
        else {
          const { jsPDF } = await import('jspdf');
          const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' });
          const url = await new Promise<string>((r) => { const fr = new FileReader(); fr.onload = () => r(fr.result as string); fr.readAsDataURL(png); });
          pdf.addImage(url, 'PNG', 5, 5, 410, 307.5); pdf.save('pool-2D-plan.pdf');
        }
      }
      s.notify(L(`Plan exported as ${fmt.toUpperCase()}`, 'تم التصدير'));
    } catch (e) { s.notify(String(e), 'err'); }
  };

  const toolBtn = (t: Tool, icon: JSX.Element, label: string) => <Btn size="icon" active={tool === t} onClick={() => { setTool(t); setDraft([]); }} title={label}>{icon}</Btn>;
  const transformStr = `translate(${-view.x * view.k},${-view.z * view.k}) scale(${view.k})`;

  return (
    <div className="flex h-full">
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="no-print flex flex-wrap items-center gap-1 border-b border-white/10 bg-navy-950/80 p-1.5">
          {toolBtn('select', <MousePointer2 size={15} />, L('Select / move / resize', 'تحديد وتحريك'))}
          {toolBtn('pan', <Hand size={15} />, L('Pan', 'تحريك العرض'))}
          <span className="mx-1 h-6 w-px bg-white/10" />
          {toolBtn('wall', <BrickWall size={15} />, L('Wall (creates a 3D wall) – click points, Esc to stop', 'جدار (ثلاثي الأبعاد)'))}
          {toolBtn('structure', <Box size={15} />, L('Structure (drag – creates a 3D block)', 'منشأ (ثلاثي الأبعاد)'))}
          {toolBtn('line', <Minus size={15} />, L('Line / polyline – Enter to finish', 'خط'))}
          {toolBtn('rect', <Square size={15} />, L('Rectangle (drag)', 'مستطيل'))}
          {toolBtn('polygon', <Hexagon size={15} />, L('Polygon – Enter to finish', 'مضلع'))}
          {toolBtn('dim', <Spline size={15} />, L('Dimension line (drag)', 'خط أبعاد'))}
          {toolBtn('measure', <Ruler size={15} />, L('Measure (drag)', 'قياس'))}
          {toolBtn('text', <Type size={15} />, L('Text label', 'نص'))}
          <span className="mx-1 h-6 w-px bg-white/10" />
          <Btn size="icon" active={grid} onClick={() => setGrid(!grid)} title={L('Grid', 'الشبكة')}><Grid3x3 size={15} /></Btn>
          <Btn size="icon" active={snap} onClick={() => setSnap(!snap)} title={L('Snap 0.5 m', 'التقاط')}><Magnet size={15} /></Btn>
          <Btn size="icon" active={labels} onClick={() => setLabels(!labels)} title={L('Labels', 'التسميات')}><Tag size={15} /></Btn>
          <Btn size="icon" onClick={() => zoom(1.25)}><ZoomIn size={15} /></Btn>
          <Btn size="icon" onClick={() => zoom(0.8)}><ZoomOut size={15} /></Btn>
          <Btn size="icon" onClick={fit} title={L('Fit', 'ملاءمة')}><Maximize size={15} /></Btn>
          <div className="flex-1" />
          <span className="font-mono text-[11px] text-slate-400">X {cursor[0].toFixed(2)} · Z {cursor[1].toFixed(2)} m · 1:{Math.round(1000 / view.k * 3.78)}</span>
          <Btn size="sm" variant="outline" onClick={() => { s.save(); s.notify(L('2D plan saved', 'تم حفظ المخطط')); }}><Save size={14} />{L('Save plan', 'حفظ')}</Btn>
          {(['png', 'svg', 'pdf'] as const).map((f) => <Btn key={f} size="sm" variant="ghost" onClick={() => exportAs(f)}><Download size={13} />{f.toUpperCase()}</Btn>)}
        </div>
        <div className="relative min-h-0 flex-1 bg-navy-950" onContextMenu={(e) => e.preventDefault()}>
          <svg ref={svgRef} width={size.w} height={size.h} className={cx('absolute inset-0 select-none', tool === 'pan' ? 'cursor-grab' : tool === 'select' ? 'cursor-default' : 'cursor-crosshair')}
            onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onWheel={onWheel} onDoubleClick={finishPoly}>
            <g id="world" transform={transformStr}>
              <g data-noexport="">{gridLines}</g>
              {/* components */}
              {comps.filter(visibleLayer).map((c) => <CompShape key={c.id} c={c} selected={c.id === s.selectedId} sw={sw} labels={labels} name={nm(c)} onDown={(e) => startComp(e, c)}
                onVertex={(e, i) => { if (tool !== 'select') return; e.stopPropagation(); s.select(c.id); setVertexSel(i); s.checkpoint(); drag.current = { kind: 'vertex', start: sn(toWorld(e)), id: c.id, idx: i }; }}
                onResize={(e, h) => { e.stopPropagation(); s.checkpoint(); drag.current = { kind: 'resize', start: sn(toWorld(e)), id: c.id, handle: h, orig: { size: [...c.size], pos: [...c.position], rot: c.rotationY } }; }}
                onInsert={(i, p) => s.edit((d) => { const cc = d.components.find((x) => x.id === c.id); cc?.points?.splice(i + 1, 0, [p[0] - cc.position[0], p[1] - cc.position[2]]); })}
                vertexSel={c.id === s.selectedId ? vertexSel : null} />)}
              {/* annotations */}
              {layer2d.annotations && doc.shapes.map((sh) => <ShapeView key={sh.id} sh={sh} sw={sw} selected={sh.id === shapeSel} onDown={(e) => startShape(e, sh)} />)}
              {/* drafts */}
              {draft.length > 0 && (tool === 'rect' || tool === 'structure') && <rect x={Math.min(draft[0][0], draft[1][0])} y={Math.min(draft[0][1], draft[1][1])} width={Math.abs(draft[1][0] - draft[0][0])} height={Math.abs(draft[1][1] - draft[0][1])} fill="#c9a45a22" stroke="#c9a45a" strokeWidth={sw * 1.5} strokeDasharray={`${sw * 6} ${sw * 4}`} />}
              {draft.length > 0 && (tool === 'polygon' || tool === 'line' || tool === 'wall') && <polyline points={[...draft, sn(cursor)].map((p) => p.join(',')).join(' ')} fill={tool === 'polygon' ? '#81c78422' : 'none'} stroke={tool === 'wall' ? '#d9c7a3' : '#c9a45a'} strokeWidth={tool === 'wall' ? 0.3 : sw * 1.5} />}
              {draft.length === 2 && (tool === 'dim' || tool === 'measure') && <DimLine a={draft[0]} b={draft[1]} sw={sw} color={tool === 'measure' ? '#4fc3f7' : '#c9a45a'} />}
              {(tool === 'rect' || tool === 'structure') && draft.length === 2 && <text x={draft[1][0] + 0.5} y={draft[1][1] - 0.5} fontSize={14 * sw} fill="#ecd9a8">{Math.abs(draft[1][0] - draft[0][0]).toFixed(2)} × {Math.abs(draft[1][1] - draft[0][1]).toFixed(2)} m</text>}
            </g>
          </svg>
          <div className="pointer-events-none absolute bottom-2 start-2 rounded bg-navy-900/80 px-2 py-1 text-[10px] text-amber-300">{L('CONCEPTUAL PLAN — NOT VERIFIED AGAINST APPROVED DRAWINGS · drag components to move · corner handles resize · route points are draggable (double-click a segment to add a point)', 'مخطط تصوري غير معتمد')}</div>
          <ScaleBar k={view.k} />
        </div>
      </div>
      <aside className="no-print w-80 shrink-0 overflow-y-auto border-s border-white/10 bg-navy-950/90">
        {sel ? <Inspector onClose={() => s.select(null)} /> : shapeObj ? (
          <ShapeProps sh={shapeObj} onClose={() => setShapeSel(null)} area={area} />
        ) : (
          <div className="space-y-4 p-3 text-sm">
            <div>
              <h3 className="mb-2 font-semibold text-gold-300">{L('Plan layers', 'طبقات المخطط')}</h3>
              {Object.keys(layer2d).map((k) => <div key={k} className="mb-1.5"><Toggle on={layer2d[k]} onChange={(v) => setLayer2d({ ...layer2d, [k]: v })} label={<span className="text-xs capitalize">{k in LAYER_LABEL ? L(...LAYER_LABEL[k as Layer]) : L(k, k)}</span>} /></div>)}
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-gold-300">{L('Measured vs BOQ', 'القياس مقابل الكميات')}</h3>
              <table className="w-full text-xs">
                <tbody>
                  <MRow l={L('Pool water area', 'مساحة المسبح')} m={pool ? pool.size[0] * pool.size[2] : 0} b="750 m² (4-2-5-1)" u="m²" />
                  <MRow l={L('Pool perimeter (coping)', 'محيط المسبح')} m={pool ? 2 * (pool.size[0] + pool.size[2]) : 0} b={`${boqByCode.get('2-3-3')?.quantity} m (2-3-3)`} u="m" />
                  <MRow l={L('Pool mosaic walls+floor', 'فسيفساء الجدران والأرضية')} m={pool ? pool.size[0] * pool.size[2] + 2 * (pool.size[0] + pool.size[2]) * ((1.2 + pool.size[1]) / 2) : 0} b="1,200 m² (2-3-2)" u="m²" />
                  <MRow l={L('Deck (net of pool)', 'الأرضيات حول المسبح')} m={deck && pool ? deck.size[0] * deck.size[2] - (pool.size[0] + 2.8) * (pool.size[2] + 2.8) : 0} b="700 m² (2-2-7)" u="m²" />
                  <MRow l={L('Rope fence length', 'طول السور')} m={polyLen(fence?.points)} b="180 m (2-2-5)" u="m" />
                </tbody>
              </table>
              <p className="mt-1 text-[10px] text-slate-500">{L('Differences are expected: the layout is conceptual. Resize elements to reconcile.', 'الفروقات متوقعة لأن التخطيط تصوري.')}</p>
            </div>
            <div>
              <h3 className="mb-2 font-semibold text-gold-300">{L('Route legend', 'دليل المسارات')}</h3>
              {Object.entries(SYSTEM_COLOR).map(([k, c]) => <div key={k} className="flex items-center gap-2 text-xs text-slate-300"><i className="inline-block h-1 w-6 rounded" style={{ background: c }} />{k}</div>)}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function MRow({ l, m, b, u }: { l: string; m: number; b: string; u: string }) {
  return <tr className="border-b border-white/5"><td className="py-1 text-slate-300">{l}</td><td className="py-1 text-end font-mono text-gold-300">{m.toFixed(0)} {u}</td><td className="py-1 text-end text-slate-500">{b}</td></tr>;
}

function ScaleBar({ k }: { k: number }) {
  const m = k > 30 ? 5 : k > 10 ? 10 : 20;
  return (
    <div className="pointer-events-none absolute bottom-2 end-2 rounded bg-navy-900/80 px-2 py-1 text-[10px] text-gold-300">
      <div style={{ width: m * k }} className="h-1.5 border-x border-b border-gold-400" />
      <div className="flex justify-between"><span>0</span><span>{m} m</span></div>
      <div className="text-center text-sm">N ↑</div>
    </div>
  );
}

function DimLine({ a, b, sw, color }: { a: XZ; b: XZ; sw: number; color: string }) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
  const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI; const flip = ang > 90 || ang < -90;
  const nx = -(b[1] - a[1]) / (len || 1), nz = (b[0] - a[0]) / (len || 1); const t = 0.4;
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={color} strokeWidth={sw * 1.3} />
      {[a, b].map((p, i) => <line key={i} x1={p[0] - nx * t} y1={p[1] - nz * t} x2={p[0] + nx * t} y2={p[1] + nz * t} stroke={color} strokeWidth={sw * 1.3} />)}
      <text x={mx} y={mz} dy={-0.25} fontSize={Math.max(0.6, sw * 13)} fill={color} textAnchor="middle" transform={`rotate(${flip ? ang + 180 : ang} ${mx} ${mz})`} style={{ paintOrder: 'stroke' }} stroke="#060d1c" strokeWidth={sw * 3}>{len.toFixed(2)} m</text>
    </g>
  );
}

function ShapeView({ sh, sw, selected, onDown }: { sh: Shape2D; sw: number; selected: boolean; onDown: (e: RPE) => void }) {
  const st = { stroke: selected ? '#ffe08a' : sh.color, strokeWidth: sw * (selected ? 2.5 : 1.5), onPointerDown: onDown, style: { cursor: 'move' } };
  const area = (pts: XZ[]) => Math.abs(pts.reduce((a, p, i) => { const q = pts[(i + 1) % pts.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  switch (sh.kind) {
    case 'rect': return <g><rect x={sh.x} y={sh.z} width={sh.w} height={sh.d} fill={sh.color + '22'} {...st} />{sh.label && <text x={sh.x + sh.w / 2} y={sh.z + sh.d / 2} fontSize={0.8} fill={sh.color} textAnchor="middle">{sh.label}</text>}<text x={sh.x + sh.w / 2} y={sh.z + sh.d + 0.9} fontSize={Math.max(0.5, sw * 10)} fill="#94a3b8" textAnchor="middle">{sh.w.toFixed(2)} × {sh.d.toFixed(2)} m</text></g>;
    case 'polygon': { const c = sh.points.reduce((a, p) => [a[0] + p[0] / sh.points.length, a[1] + p[1] / sh.points.length], [0, 0]); return <g><polygon points={sh.points.map((p) => p.join(',')).join(' ')} fill={sh.color + '22'} {...st} /><text x={c[0]} y={c[1]} fontSize={Math.max(0.6, sw * 11)} fill={sh.color} textAnchor="middle">{sh.label ? sh.label + ' · ' : ''}{area(sh.points).toFixed(1)} m²</text></g>; }
    case 'line': case 'wall': return <polyline points={sh.points.map((p) => p.join(',')).join(' ')} fill="none" {...st} strokeWidth={sh.kind === 'wall' ? 0.3 : st.strokeWidth} />;
    case 'dim': return <g onPointerDown={onDown} style={{ cursor: 'move' }}><DimLine a={sh.a} b={sh.b} sw={sw} color={selected ? '#ffe08a' : sh.color} /></g>;
    case 'text': return <text x={sh.x} y={sh.z} fontSize={sh.size} fill={selected ? '#ffe08a' : sh.color} onPointerDown={onDown} style={{ cursor: 'move' }} fontWeight={600}>{sh.text}</text>;
  }
}

function slidePath(c: SceneComponent): XZ[] {
  const sgn = c.position[0] < 0 ? -1 : 1; const L = c.size[2];
  return [[0, 0], [-2.4, 1.4], [-3.4, 3.6], [-2, 5.6], [0.8, 6.8], [1.6, L * 0.95], [1.4, L * 1.05]].map(([x, z]) => [x * sgn, z] as XZ);
}

function CompShape({ c, selected, sw, labels, name, onDown, onVertex, onResize, onInsert, vertexSel }: {
  c: SceneComponent; selected: boolean; sw: number; labels: boolean; name: string; vertexSel: number | null;
  onDown: (e: RPE) => void; onVertex: (e: RPE, i: number) => void; onResize: (e: RPE, h: [number, number]) => void; onInsert: (i: number, p: XZ) => void;
}) {
  const [x, , z] = c.position; const [w, , d] = c.size;
  const stroke = selected ? '#ffe08a' : '#0b1220';
  const lab = labels && <text x={0} y={0} fontSize={Math.max(0.5, Math.min(1.1, sw * 11))} fill={selected ? '#ffe08a' : '#0b1220'} textAnchor="middle" dominantBaseline="middle" fontWeight={600} style={{ pointerEvents: 'none' }}>{name.length > 34 ? name.slice(0, 32) + '…' : name}</text>;
  if (c.points && (c.type === 'pipeRun' || c.type === 'cableRun' || c.type === 'ropeFence')) {
    const col = c.type === 'ropeFence' ? '#a07a4f' : SYSTEM_COLOR[c.system ?? 'power'];
    const pts = c.points.map(([px, pz]) => [px + x, pz + z] as XZ);
    return (
      <g>
        <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={col} strokeWidth={selected ? 0.35 : 0.22} strokeDasharray={c.type === 'cableRun' ? '0.6 0.4' : c.type === 'ropeFence' ? '1 0.5' : undefined} onPointerDown={onDown} style={{ cursor: 'move' }}
          onDoubleClick={(e) => { e.stopPropagation(); const svg = (e.target as SVGElement).ownerSVGElement!; const r = svg.getBoundingClientRect(); const g = svg.querySelector('#world') as SVGGElement; const m = g.getCTM()!.inverse(); const pt = new DOMPoint(e.clientX - r.left, e.clientY - r.top).matrixTransform(m); let best = 0, bd = 1e9; pts.forEach((p, i) => { if (i === pts.length - 1) return; const q = pts[i + 1]; const mx = (p[0] + q[0]) / 2, mz = (p[1] + q[1]) / 2; const dd = Math.hypot(mx - pt.x, mz - pt.y); if (dd < bd) { bd = dd; best = i; } }); onInsert(best, [pt.x, pt.y]); }} />
        {selected && pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={Math.max(0.25, sw * 5)} fill={vertexSel === i ? '#ffe08a' : '#0b1220'} stroke="#ffe08a" strokeWidth={sw * 1.5} style={{ cursor: 'grab' }} onPointerDown={(e) => onVertex(e, i)} />)}
      </g>
    );
  }
  if (c.points && (c.type === 'lightGroup' || c.type === 'extinguisher' || c.type === 'faDevice' || c.type === 'palmGroup')) {
    const r = c.type === 'palmGroup' ? 1.4 : Math.max(0.15, sw * 3);
    const col = c.type === 'palmGroup' ? '#4f7a2e' : c.layer === 'fire' ? '#ff5a4f' : c.fixture === 'poolNiche' ? '#7fe9ff' : '#ffd36b';
    return (
      <g onPointerDown={onDown} style={{ cursor: 'move' }}>
        {c.points.map(([px, pz], i) => <circle key={i} cx={px + x} cy={pz + z} r={r} fill={col} fillOpacity={c.type === 'palmGroup' ? 0.55 : 0.95} stroke={selected ? '#ffe08a' : 'none'} strokeWidth={sw * 2} />)}
      </g>
    );
  }
  if (c.type === 'slide') {
    const pts = slidePath(c);
    return <g transform={`translate(${x} ${z}) rotate(${-c.rotationY})`} onPointerDown={onDown} style={{ cursor: 'move' }}><polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={c.color} strokeWidth={c.size[0]} strokeLinecap="round" opacity={0.9} /><polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke={selected ? '#ffe08a' : '#ffffff55'} strokeWidth={sw * 1.5} /></g>;
  }
  const fill = FILL[c.type] ?? (c.layer === 'mechanical' ? '#56a0d3' : c.layer === 'electrical' ? '#f2c94c' : c.layer === 'fire' ? '#e05252' : c.color);
  const isDeck = c.type === 'deck';
  return (
    <g transform={`translate(${x} ${z}) rotate(${-c.rotationY})`}>
      <rect x={-w / 2} y={-d / 2} width={w} height={d} fill={fill} fillOpacity={isDeck ? 0.35 : c.type === 'pool' ? 0.95 : 0.85} stroke={stroke} strokeWidth={sw * (selected ? 2.5 : 1)} onPointerDown={onDown} style={{ cursor: 'move' }} rx={c.type === 'pool' ? 0.8 : 0} />
      {c.type === 'pool' && <rect x={-w / 2 - 1.1} y={-d / 2 - 1.1} width={w + 2.2} height={d + 2.2} fill="none" stroke="#efe3cb" strokeWidth={0.55} rx={1.2} style={{ pointerEvents: 'none' }} />}
      {c.type === 'waterfall' && <rect x={-3} y={d / 2 - 2.6} width={6} height={0.6} fill="#9feaff" style={{ pointerEvents: 'none' }} />}
      {(c.type === 'pool' || c.type === 'waterfall' || c.type === 'building') && labels && <text y={d / 2 + 1.0} fontSize={Math.max(0.45, sw * 10)} fill="#94a3b8" textAnchor="middle" style={{ pointerEvents: 'none' }}>{w.toFixed(1)} × {d.toFixed(1)} m</text>}
      {(w > 3 || selected) && lab}
      {selected && !isDeck && ([[-1, -1], [1, -1], [1, 1], [-1, 1], [1, 0], [0, 1]] as [number, number][]).map(([hx, hz]) => (
        <rect key={`${hx}${hz}`} x={(hx * w) / 2 - sw * 5} y={(hz * d) / 2 - sw * 5} width={sw * 10} height={sw * 10} fill="#ffe08a" stroke="#0b1220" strokeWidth={sw} style={{ cursor: 'nwse-resize' }} onPointerDown={(e) => onResize(e, [hx, hz])} />
      ))}
    </g>
  );
}

function ShapeProps({ sh, onClose, area }: { sh: Shape2D; onClose: () => void; area: (p: XZ[]) => number }) {
  const L = useL();
  const s = useStore();
  const up = (fn: (x: Shape2D) => void) => s.edit((d) => { const x = d.shapes.find((y) => y.id === sh.id); if (x) fn(x); });
  return (
    <div className="space-y-3 p-3 text-sm">
      <div className="flex items-center justify-between"><h3 className="font-semibold capitalize text-gold-300">{sh.kind}</h3><Btn size="icon" onClick={onClose}><X size={14} /></Btn></div>
      <label className="flex items-center gap-2 text-xs">{L('Colour', 'اللون')}<input type="color" value={sh.color} onChange={(e) => up((x) => { x.color = e.target.value; })} className="h-7 w-12 rounded" /></label>
      {(sh.kind === 'rect' || sh.kind === 'polygon') && <div className="text-xs">{L('Label', 'تسمية')}: <EditText value={sh.label ?? ''} onChange={(v) => up((x) => { (x as { label?: string }).label = v; })} /></div>}
      {sh.kind === 'text' && <div className="space-y-2 text-xs"><div>{L('Text', 'النص')}: <EditText value={sh.text} onChange={(v) => up((x) => { if (x.kind === 'text') x.text = v; })} /></div><div className="flex items-center gap-2">{L('Size (m)', 'الحجم')}<NumField value={sh.size} step={0.1} onChange={(v) => up((x) => { if (x.kind === 'text') x.size = v; })} /></div></div>}
      {sh.kind === 'rect' && <div className="grid grid-cols-2 gap-2 text-xs"><span>W</span><NumField value={+sh.w.toFixed(2)} step={0.1} onChange={(v) => up((x) => { if (x.kind === 'rect') x.w = v; })} /><span>D</span><NumField value={+sh.d.toFixed(2)} step={0.1} onChange={(v) => up((x) => { if (x.kind === 'rect') x.d = v; })} /></div>}
      {sh.kind === 'polygon' && <div className="text-xs text-slate-300">{L('Area', 'المساحة')}: <b>{area(sh.points).toFixed(2)} m²</b></div>}
      {sh.kind === 'dim' && <div className="text-xs text-slate-300">{L('Length', 'الطول')}: <b>{Math.hypot(sh.b[0] - sh.a[0], sh.b[1] - sh.a[1]).toFixed(2)} m</b></div>}
      <Btn size="sm" variant="danger" onClick={() => { s.edit((d) => { d.shapes = d.shapes.filter((x) => x.id !== sh.id); }); onClose(); }}><Trash2 size={13} />{L('Delete', 'حذف')}</Btn>
      <p className="text-[11px] text-slate-500">{L('Annotations are 2D only. Use the Wall or Structure tools to create elements that also appear in 3D.', 'التعليقات ثنائية الأبعاد فقط.')}</p>
    </div>
  );
}
