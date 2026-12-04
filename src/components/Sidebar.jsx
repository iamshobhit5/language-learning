import { CATS } from '../data/questions.js';
import StyleSwitch from './StyleSwitch.jsx';

function Item({ active, label, right, onClick, disabled }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={
        'w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-[14px] transition-colors disabled:opacity-45 ' +
        (active ? 'bg-accent-soft text-ink font-medium' : 'text-muted hover:text-ink')
      }
    >
      <span className="min-w-0 truncate">{label}</span>
      {right}
    </button>
  );
}

export default function Sidebar({ view, mastery, wrongCount, start, goHome, onPick, aiEnabled, toggleAi, style, setStyle }) {
  const go = fn => () => { fn(); onPick?.(); };
  return (
    <nav className="flex flex-col gap-8">
      <div className="px-3 flex flex-col gap-1">
        <span className="font-display font-bold text-[1.15rem]">Grammaticatrainer</span>
        <span className="text-xs text-muted">NT2 · B2</span>
      </div>

      <div className="flex flex-col gap-3">
        <div className="px-1"><StyleSwitch value={style} onChange={setStyle} compact /></div>
        <Item active={view.name === 'home'} label="Overzicht" onClick={go(goHome)} />
      </div>

      <div className="flex flex-col gap-1">
        <span className="label px-3 pb-2">Onderdelen</span>
        {CATS.map(c => (
          <Item
            key={c.id}
            active={view.mode === 'cat' && view.cat === c.id}
            label={c.nl}
            right={<span className="text-xs tnum text-muted">{Math.round((mastery[c.id].known / mastery[c.id].total) * 100)}%</span>}
            onClick={go(() => start('cat', c.id))}
          />
        ))}
      </div>

      <div className="flex flex-col gap-1">
        <span className="label px-3 pb-2">Toetsen</span>
        <Item active={view.mode === 'mixed'} label="Gemengd examen" onClick={go(() => start('mixed'))} />
        <Item
          active={view.mode === 'review'}
          label="Fouten oefenen"
          disabled={wrongCount === 0}
          right={wrongCount ? <span className="text-xs tnum rounded-full px-2 py-0.5 bg-bad-soft text-bad">{wrongCount}</span> : null}
          onClick={go(() => start('review'))}
        />
      </div>

      <div className="flex flex-col gap-2 px-3 pt-2 border-t border-line">
        <button
          type="button"
          role="switch"
          aria-checked={aiEnabled}
          onClick={toggleAi}
          className="flex items-center justify-between gap-3 pt-5 text-left text-[14px] text-muted hover:text-ink"
        >
          <span>AI-feedback</span>
          <span className={'relative w-9 h-5 rounded-full transition-colors ' + (aiEnabled ? 'bg-accent' : 'bg-line')}>
            <span
              className="absolute top-0.5 w-4 h-4 rounded-full transition-all"
              style={{ left: aiEnabled ? '18px' : '2px', background: 'var(--surface)' }}
            />
          </span>
        </button>
        <span className="text-xs text-muted leading-relaxed">
          {aiEnabled ? 'AI kijkt antwoorden na die afwijken van de sleutel.' : 'Alleen nakijken met de antwoordsleutel.'}
        </span>
      </div>
    </nav>
  );
}
