import { STYLES } from '../data/questions.js';

/** Segmented control for the practice style: grammar drills or open writing. */
export default function StyleSwitch({ value, onChange, compact }) {
  return (
    <div role="radiogroup" aria-label="Oefenvorm" className="inline-flex rounded-xl border border-line bg-surface p-1 gap-1 w-full sm:w-auto">
      {Object.entries(STYLES).map(([key, s]) => {
        const active = value === key;
        return (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(key)}
            className={
              'flex-1 sm:flex-none rounded-lg font-medium transition-colors ' +
              (compact ? 'px-3 py-1.5 text-[13px] ' : 'px-4 py-2 text-[14px] ') +
              (active ? 'bg-accent-soft text-ink' : 'text-muted hover:text-ink')
            }
          >
            {s.label}
          </button>
        );
      })}
    </div>
  );
}
