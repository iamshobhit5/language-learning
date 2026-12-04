const base = { fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' };

export const Flame = () => (
  <svg width="16" height="16" strokeWidth="2" {...base}><path d="M12 3c1 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5.5 1-8.5z" /></svg>
);
export const Check = () => (
  <svg width="18" height="18" strokeWidth="2.4" {...base}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const Cross = () => (
  <svg width="18" height="18" strokeWidth="2.4" {...base}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Back = () => (
  <svg width="16" height="16" strokeWidth="2" {...base}><path d="M15 6l-6 6 6 6" /></svg>
);
export const Menu = () => (
  <svg width="20" height="20" strokeWidth="2" {...base}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
