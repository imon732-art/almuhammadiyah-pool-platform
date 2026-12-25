import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes } from 'react';
import { X } from 'lucide-react';

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(' ');

export function Btn({ variant = 'ghost', size = 'md', className, active, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'gold' | 'ghost' | 'outline' | 'danger' | 'subtle'; size?: 'sm' | 'md' | 'icon'; active?: boolean }) {
  return (
    <button
      {...p}
      className={cx(
        'inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold-400',
        size === 'sm' && 'h-7 px-2 text-xs', size === 'md' && 'h-9 px-3 text-sm', size === 'icon' && 'h-8 w-8 text-sm',
        variant === 'gold' && 'bg-gold-500 text-navy-950 hover:bg-gold-400',
        variant === 'ghost' && 'text-slate-200 hover:bg-white/10',
        variant === 'outline' && 'border border-white/15 text-slate-100 hover:border-gold-500/60 hover:bg-white/5',
        variant === 'danger' && 'bg-red-600/90 text-white hover:bg-red-500',
        variant === 'subtle' && 'bg-white/5 text-slate-200 hover:bg-white/10',
        active && '!bg-gold-500/20 !text-gold-300 ring-1 ring-gold-500/50',
        className,
      )}
    />
  );
}

export function Card({ title, actions, children, className, bodyClass }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return (
    <section className={cx('rounded-xl border border-white/10 bg-navy-900/70 shadow-lg shadow-black/20 backdrop-blur', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-2 border-b border-white/5 px-4 py-2.5">
          <h3 className="text-sm font-semibold tracking-wide text-gold-300">{title}</h3>
          <div className="flex items-center gap-1">{actions}</div>
        </header>
      )}
      <div className={cx('p-4', bodyClass)}>{children}</div>
    </section>
  );
}

/** Click-to-edit text. Commits on blur / Enter. */
export function EditText({ value, onChange, className, multiline, placeholder, dir }: { value: string; onChange: (v: string) => void; className?: string; multiline?: boolean; placeholder?: string; dir?: 'rtl' | 'ltr' | 'auto' }) {
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  const commit = () => { setEdit(false); if (v !== value) onChange(v); };
  if (edit) {
    const common = { autoFocus: true, value: v, dir, onChange: (e: { target: { value: string } }) => setV(e.target.value), onBlur: commit, className: cx('w-full rounded border border-gold-500/60 bg-navy-950/80 px-1.5 py-0.5 text-inherit outline-none', className) };
    return multiline
      ? <textarea {...common} rows={4} onKeyDown={(e) => { if (e.key === 'Escape') { setV(value); setEdit(false); } }} />
      : <input {...common} onKeyDown={(e) => { if (e.key === 'Enter') commit(); if (e.key === 'Escape') { setV(value); setEdit(false); } }} />;
  }
  return (
    <span dir={dir} title="Click to edit" onClick={() => setEdit(true)} className={cx('cursor-text rounded px-0.5 hover:bg-white/5 hover:outline hover:outline-1 hover:outline-dashed hover:outline-gold-500/50', !value && 'italic text-slate-500', className)}>
      {value || placeholder || '—'}
    </span>
  );
}

export function NumField({ value, onChange, step = 1, min, max, className, suffix, disabled }: { value: number | undefined | null; onChange: (v: number) => void; step?: number; min?: number; max?: number; className?: string; suffix?: string; disabled?: boolean }) {
  const [v, setV] = useState(value == null ? '' : String(value));
  useEffect(() => setV(value == null ? '' : String(value)), [value]);
  const commit = () => { const n = parseFloat(v); if (!Number.isNaN(n) && n !== value) onChange(min != null ? Math.max(min, max != null ? Math.min(max, n) : n) : n); else setV(value == null ? '' : String(value)); };
  return (
    <span className={cx('inline-flex items-center gap-1', className)}>
      <input disabled={disabled} type="number" step={step} min={min} max={max} value={v} onChange={(e) => setV(e.target.value)} onBlur={commit} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        className="w-full min-w-0 rounded border border-white/10 bg-navy-950/60 px-1.5 py-0.5 text-sm text-slate-100 outline-none focus:border-gold-500/70" />
      {suffix && <span className="text-xs text-slate-400">{suffix}</span>}
    </span>
  );
}

export function Sel<T extends string>({ value, onChange, options, className }: { value: T; onChange: (v: T) => void; options: { v: T; l: string }[]; className?: string }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value as T)} className={cx('rounded border border-white/10 bg-navy-950/70 px-2 py-1 text-sm text-slate-100 outline-none focus:border-gold-500/70', className)}>
      {options.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
    </select>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
      <span onClick={() => onChange(!on)} className={cx('relative inline-block h-5 w-9 rounded-full transition-colors', on ? 'bg-gold-500' : 'bg-white/15')}>
        <span className={cx('absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all', on ? 'start-4' : 'start-0.5')} />
      </span>
      {label && <span onClick={() => onChange(!on)}>{label}</span>}
    </label>
  );
}

export function Bar({ value, color = '#c9a45a', className, label }: { value: number; color?: string; className?: string; label?: boolean }) {
  return (
    <div className={cx('relative h-2 w-full overflow-hidden rounded-full bg-white/10', className)}>
      <div className="h-full rounded-full transition-all" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} />
      {label && <span className="absolute inset-0 grid place-items-center text-[9px] font-semibold text-white">{Math.round(value)}%</span>}
    </div>
  );
}

export function Badge({ children, color = '#c9a45a', className }: { children: ReactNode; color?: string; className?: string }) {
  return <span className={cx('inline-flex whitespace-nowrap items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', className)} style={{ background: color + '26', color, boxShadow: `inset 0 0 0 1px ${color}55` }}>{children}</span>;
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4" onMouseDown={onClose}>
      <div onMouseDown={(e) => e.stopPropagation()} className={cx('max-h-[88vh] w-full overflow-auto rounded-xl border border-gold-500/30 bg-navy-900 shadow-2xl', wide ? 'max-w-4xl' : 'max-w-lg')}>
        <header className="sticky top-0 flex items-center justify-between border-b border-white/10 bg-navy-900 px-4 py-3">
          <h3 className="font-semibold text-gold-300">{title}</h3>
          <Btn size="icon" onClick={onClose} aria-label="Close"><X size={16} /></Btn>
        </header>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { v: T; l: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg bg-white/5 p-1">
      {tabs.map((t) => (
        <button key={t.v} onClick={() => onChange(t.v)} className={cx('rounded-md px-3 py-1.5 text-xs font-medium transition', value === t.v ? 'bg-gold-500 text-navy-950' : 'text-slate-300 hover:bg-white/10')}>{t.l}</button>
      ))}
    </div>
  );
}

export function Stat({ label, value, sub, accent }: { label: ReactNode; value: ReactNode; sub?: ReactNode; accent?: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-gradient-to-br from-navy-800/80 to-navy-900/80 p-4">
      <div className="text-[11px] uppercase tracking-wider text-slate-400">{label}</div>
      <div className="mt-1 text-2xl font-bold" style={{ color: accent ?? '#ecd9a8' }}>{value}</div>
      {sub && <div className="mt-0.5 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

export function Notice({ children, kind = 'warn' }: { children: ReactNode; kind?: 'warn' | 'info' }) {
  return <div className={cx('rounded-lg border px-3 py-2 text-xs', kind === 'warn' ? 'border-amber-500/40 bg-amber-500/10 text-amber-200' : 'border-sky-400/30 bg-sky-400/10 text-sky-200')}>{children}</div>;
}

export function useOutside<T extends HTMLElement>(cb: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); };
    document.addEventListener('mousedown', h); return () => document.removeEventListener('mousedown', h);
  }, [cb]);
  return ref;
}

export function Spinner({ label }: { label?: string }) {
  return <div className="flex items-center gap-2 text-sm text-slate-300"><span className="h-4 w-4 animate-spin rounded-full border-2 border-gold-500 border-t-transparent" />{label}</div>;
}

export function Th({ children, className }: { children?: ReactNode; className?: string }) { return <th className={cx('sticky top-0 z-10 bg-navy-800 px-2 py-2 text-start text-[11px] font-semibold uppercase tracking-wide text-gold-300', className)}>{children}</th>; }
export function Td({ children, className, ...p }: { children?: ReactNode; className?: string } & React.TdHTMLAttributes<HTMLTableCellElement>) { return <td {...p} className={cx('border-b border-white/5 px-2 py-1.5 align-top text-sm text-slate-200', className)}>{children}</td>; }
