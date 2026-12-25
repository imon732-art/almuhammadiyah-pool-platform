import type { ProjectDoc } from '../types';
import { downloadBlob } from './download';

export function exportJSON(doc: ProjectDoc, name = 'pool-project-backup.json') {
  const blob = new Blob([JSON.stringify({ app: 'pool-platform', exported: new Date().toISOString(), doc }, null, 1)], { type: 'application/json' });
  downloadBlob(blob, name);
}

export function pickFile(accept: string): Promise<File | null> {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = accept;
    i.onchange = () => res(i.files?.[0] ?? null);
    i.click();
  });
}

export async function importJSON(): Promise<ProjectDoc | null> {
  const f = await pickFile('application/json,.json');
  if (!f) return null;
  const data = JSON.parse(await f.text());
  const doc: ProjectDoc = data.doc ?? data;
  if (!doc || doc.version !== 1 || !Array.isArray(doc.components) || !Array.isArray(doc.tasks) || !doc.info) throw new Error('Not a valid project backup file');
  return doc;
}

export function readAsDataURL(f: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(f); });
}

export function toCSV(rows: (string | number | null | undefined)[][]) {
  return '\uFEFF' + rows.map((r) => r.map((v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(',')).join('\n');
}
export function downloadCSV(rows: (string | number | null | undefined)[][], name: string) {
  downloadBlob(new Blob([toCSV(rows)], { type: 'text/csv;charset=utf-8' }), name);
}
