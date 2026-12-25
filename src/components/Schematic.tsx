import type { ReactNode } from 'react';
import { useStore } from '../store/store';

/** Clickable schematic block that selects the linked 3D component. */
export function SNode({ x, y, w = 150, h = 54, title, sub, color = '#26b5c6', id, dim, children }: { x: number; y: number; w?: number; h?: number; title: string; sub?: string; color?: string; id?: string; dim?: boolean; children?: ReactNode }) {
  const sel = useStore((s) => s.selectedId);
  const select = useStore((s) => s.select);
  const active = !!id && sel === id;
  return (
    <g transform={`translate(${x} ${y})`} onClick={(e) => { e.stopPropagation(); if (id) select(id); }} style={{ cursor: id ? 'pointer' : 'default' }} opacity={dim ? 0.3 : 1}>
      <rect width={w} height={h} rx={8} fill="#0d1d3d" stroke={active ? '#ffe08a' : color} strokeWidth={active ? 3 : 1.5} />
      <rect width={6} height={h} rx={3} fill={color} />
      <text x={14} y={21} fill="#f1f5f9" fontSize={12.5} fontWeight={700}>{title}</text>
      {sub && sub.split('\n').map((ln, i) => <text key={i} x={14} y={37 + i * 13} fill="#94a3b8" fontSize={10.5}>{ln}</text>)}
      {children}
    </g>
  );
}

/** Flow line with animated dashes. */
export function Flow({ d, color, on = true, width = 4, label, lx, ly }: { d: string; color: string; on?: boolean; width?: number; label?: string; lx?: number; ly?: number }) {
  return (
    <g opacity={on ? 1 : 0.15}>
      <path d={d} fill="none" stroke={color} strokeWidth={width} strokeOpacity={0.35} strokeLinejoin="round" />
      {on && <path d={d} fill="none" stroke={color} strokeWidth={width / 1.6} className="flow-dash" strokeLinejoin="round" />}
      {label && <text x={lx} y={ly} fill={color} fontSize={10.5} fontWeight={600}>{label}</text>}
    </g>
  );
}

export function Arrowheads() {
  return (
    <defs>
      <marker id="arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#cbd5e1" /></marker>
    </defs>
  );
}

export function SchematicStamp({ x, y, text }: { x: number; y: number; text: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={430} height={26} rx={4} fill="#f59e0b22" stroke="#f59e0b" />
      <text x={10} y={17} fill="#fcd34d" fontSize={11.5} fontWeight={700}>{text}</text>
    </g>
  );
}
