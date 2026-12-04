import { CAT, QMAP } from '../data/questions.js';
import { correctText } from '../lib/helpers.js';
import Bar from './Bar.jsx';

export default function Summary({ session, restart, start, goHome, wrongCount }) {
  const n = session.results.length;
  const ok = session.results.filter(r => r.correct).length;
  const wrong = session.results.filter(r => !r.correct).map(r => QMAP[r.id]);
  const pct = n ? Math.round((ok / n) * 100) : 0;
  const verdict = pct >= 90 ? 'Uitstekend.' : pct >= 70 ? 'Goed bezig.' : pct >= 50 ? 'Op de goede weg.' : 'Blijf oefenen, het komt.';

  return (
    <div className="flex flex-col gap-12 fade-in">
      <header className="flex flex-col gap-4">
        <span className="label">Resultaat</span>
        <h1 className="font-display font-bold text-[2.25rem] leading-tight">{verdict}</h1>
        <p className="font-display text-[3.5rem] leading-none tnum">
          {ok}<span className="text-muted text-[2rem]"> / {n}</span>
        </p>
        <div className="max-w-sm">
          <Bar value={n ? ok / n : 0} tone={pct >= 70 ? 'var(--good)' : 'var(--accent)'} />
        </div>
      </header>

      {wrong.length > 0 && (
        <section className="flex flex-col gap-4">
          <h2 className="label">Om te onthouden</h2>
          <ul className="flex flex-col">
            {wrong.map((q, i) => (
              <li key={q.id} className={'py-5 flex flex-col gap-1.5 ' + (i ? 'border-t border-line' : '')}>
                <span className="text-sm text-muted">{CAT[q.cat].nl}</span>
                <span className="font-serif text-[1.1rem] leading-relaxed">
                  {q.question || (q.text ? q.text.replace('___', '…') : q.source || q.prompt)}
                </span>
                <span className="text-good font-medium">
                  {q.type === 'open' && <span className="text-muted font-normal">Voorbeeld: </span>}
                  {correctText(q)}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={restart} className="rounded-xl bg-accent px-6 py-3.5 font-semibold" style={{ color: 'var(--surface)' }}>
          Opnieuw
        </button>
        {wrongCount > 0 && (
          <button type="button" onClick={() => start('review')} className="rounded-xl border-2 border-line px-6 py-3.5 font-semibold hover:border-bad">
            Fouten oefenen ({wrongCount})
          </button>
        )}
        <button type="button" onClick={goHome} className="rounded-xl px-6 py-3.5 font-semibold text-muted hover:text-ink">
          Naar overzicht
        </button>
      </div>
    </div>
  );
}
