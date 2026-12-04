import { CATS, STYLES } from '../data/questions.js';
import StyleSwitch from './StyleSwitch.jsx';
import Bar from './Bar.jsx';
import { Flame } from './Icons.jsx';

export default function Home({ store, mastery, start, style, setStyle }) {
  const pool = STYLES[style].pool;
  const total = pool.length;
  const known = pool.filter(q => store.last[q.id] === true).length;
  const wrong = store.wrong.length;

  return (
    <div className="flex flex-col gap-14">
      <header className="flex flex-col gap-4">
        <span className="label">NT2 Programma II · B2</span>
        <h1 className="font-display font-bold text-[2.25rem] sm:text-[2.75rem] leading-[1.1] tracking-tight">
          Grammatica, rustig en grondig.
        </h1>
        <p className="text-muted text-[16px] leading-relaxed max-w-[52ch]">
          Kies een onderdeel om te oefenen. Je krijgt bij elk antwoord meteen uitleg, en wat je fout doet komt terug in
          Fouten oefenen.
        </p>
      </header>

      <section className="flex flex-col gap-3">
        <StyleSwitch value={style} onChange={setStyle} />
        <p className="text-sm text-muted leading-relaxed max-w-[52ch]">
          {style === 'open'
            ? 'Je krijgt een open vraag en schrijft zelf een volledige zin met de gevraagde structuur. De AI kijkt je zin na.'
            : 'Invullen, meerkeuze, herschrijven en zinsbouw, met de antwoordsleutel en AI-feedback.'}
        </p>
      </section>

      <section className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between">
          <h2 className="label">Onderdelen</h2>
          <span className="text-sm text-muted tnum">{known} van {total} beheerst</span>
        </div>
        <div className="flex flex-col">
          {CATS.map((c, i) => {
            const m = mastery[c.id];
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => start('cat', c.id)}
                className={'group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 py-6 text-left ' + (i ? 'border-t border-line' : '')}
              >
                <span className="flex flex-col gap-1 min-w-0">
                  <span className="font-display font-medium text-[1.2rem] group-hover:text-accent transition-colors">{c.nl}</span>
                  <span className="text-sm text-muted">{c.en}</span>
                </span>
                <span className="text-sm text-muted tnum">{m.known}/{m.total}</span>
                <span className="col-span-2"><Bar value={m.known / m.total} /></span>
              </button>
            );
          })}
        </div>
      </section>

      <section className="grid sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => start('mixed')}
          className="rounded-2xl bg-accent px-6 py-6 text-left flex flex-col gap-2 hover:opacity-95"
          style={{ color: 'var(--surface)' }}
        >
          <span className="font-display font-bold text-[1.2rem]">Gemengd examen</span>
          <span className="text-sm opacity-80">{STYLES[style].mixedLabel}</span>
        </button>
        <button
          type="button"
          onClick={() => start('review')}
          disabled={wrong === 0}
          className="rounded-2xl border-2 border-line bg-surface px-6 py-6 text-left flex flex-col gap-2 hover:border-bad disabled:hover:border-line disabled:opacity-60 transition-colors"
        >
          <span className="font-display font-bold text-[1.2rem]">Fouten oefenen</span>
          <span className="text-sm text-muted">
            {wrong ? `${wrong} ${wrong === 1 ? 'vraag' : 'vragen'} om opnieuw te proberen` : 'Nog geen fouten om te herhalen'}
          </span>
        </button>
      </section>

      {store.best > 0 && (
        <p className="text-sm text-muted flex items-center gap-2">
          <span style={{ color: 'var(--accent)' }}><Flame /></span>
          Langste reeks tot nu toe: <span className="tnum text-ink font-medium">{store.best}</span> goed op rij
        </p>
      )}
    </div>
  );
}
