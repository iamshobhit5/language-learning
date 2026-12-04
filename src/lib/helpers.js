const STORE_KEY = 'nt2-b2-trainer-v1';

export function loadStore() {
  try { const r = localStorage.getItem(STORE_KEY); return r ? JSON.parse(r) : null; } catch { return null; }
}
export function saveStore(s) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
}
export function shuffle(a) {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
}
export function norm(s) {
  return (s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[.,;:!?"“”„—–]/g, ' ').replace(/\s+/g, ' ').trim();
}
export function strip(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, ''); }
export function cap(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
export function correctText(q) {
  if (q.type === 'mc') return q.options[q.answer];
  if (q.type === 'order') return cap(q.answers[0]) + '.';
  if (q.type === 'open') return q.examples[0];
  return q.answers[0];
}
