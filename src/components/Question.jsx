import { useEffect, useMemo, useRef, useState } from 'react';
import { TYPE_LABEL } from '../data/questions.js';
import { cap, correctText, norm, shuffle, strip } from '../lib/helpers.js';
import { Check, Cross } from './Icons.jsx';

const Kbd = ({ children }) => <kbd className="px-1.5 py-0.5 rounded border border-line">{children}</kbd>;

function Sentence({ text, slot }) {
  const parts = text.split('___');
  return (
    <p className="font-serif text-[1.5rem] sm:text-[1.7rem] leading-[1.6] text-ink">
      {parts[0]}
      {parts.length > 1 ? slot : null}
      {parts.slice(1).join('')}
    </p>
  );
}

function CharButtons({ onInsert }) {
  return (
    <div className="flex items-center gap-2">
      {['ë', 'é', 'ï', 'ü'].map(c => (
        <button
          key={c}
          type="button"
          onMouseDown={e => e.preventDefault()}
          onClick={() => onInsert(c)}
          className="w-9 h-9 rounded-lg border border-line text-muted hover:text-ink hover:border-accent font-serif text-lg transition-colors"
        >
          {c}
        </button>
      ))}
    </div>
  );
}

async function fetchAiFeedback(payload) {
  const r = await fetch('/api/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(20000), // never leave the button spinning; fall back instead
  });
  if (!r.ok) throw new Error(`AI check failed (${r.status})`);
  return r.json();
}

export default function Question({ q, onCheck, onNext, showEn, toggleEn, isLast, aiEnabled }) {
  const [val, setVal] = useState('');
  const [choice, setChoice] = useState(null);
  const [placed, setPlaced] = useState([]);
  const [res, setRes] = useState(null);
  const [pending, setPending] = useState(false);
  const [selfCheck, setSelfCheck] = useState(null); // open writing without AI: learner judges against the example
  const inputRef = useRef(null);
  const rootRef = useRef(null);
  const mounted = useRef(true);
  // Set on every mount: React StrictMode (dev) mounts, unmounts and re-mounts each component.
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const tiles = useMemo(() => {
    if (q.type !== 'order') return [];
    let t = shuffle(q.tiles);
    let n = 0;
    while (n++ < 6 && q.answers.some(a => norm(t.join(' ')) === norm(a))) t = shuffle(q.tiles);
    return t;
  }, [q]);

  useEffect(() => { inputRef.current?.focus(); }, [q.id]);

  const canSubmit =
    q.type === 'mc' ? choice !== null : q.type === 'order' ? placed.length === tiles.length : val.trim().length > 0;

  function finish(result) {
    if (!mounted.current) return;
    setRes(result);
    onCheck(result.correct);
  }

  async function checkOpen() {
    const given = val.trim();
    if (!aiEnabled) return setSelfCheck({ given, reason: 'off' });
    setPending(true);
    try {
      const ai = await fetchAiFeedback({ id: q.id, answer: given });
      finish({ correct: ai.correct, source: 'ai', ai, given });
    } catch {
      if (mounted.current) setSelfCheck({ given, reason: 'failed' });
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  function selfGrade(correct) {
    finish({ correct, source: 'self', given: selfCheck.given, aiFailed: selfCheck.reason === 'failed' });
  }

  async function check() {
    if (res || pending || selfCheck || !canSubmit) return;
    if (q.type === 'open') return checkOpen();

    // Local check against the answer key first.
    const given = q.type === 'order' ? cap(placed.map(i => tiles[i]).join(' ')) : val.trim();
    let correct = false;
    let near = false;
    if (q.type === 'mc') {
      correct = choice === q.answer;
    } else {
      const g = norm(given);
      correct = q.answers.some(a => norm(a) === g);
      if (!correct && q.answers.some(a => strip(norm(a)) === strip(g))) { correct = true; near = true; }
    }
    const local = { correct, near, source: 'local', given };

    // An exact match with the key needs no AI. Everything else (other wordings,
    // accent slips, wrong answers) goes to the model for a verdict and tailored feedback.
    const exact = correct && !near;
    if (!aiEnabled || exact) return finish(local);

    setPending(true);
    try {
      const ai = await fetchAiFeedback({ id: q.id, answer: given, choice });
      finish({ correct: ai.correct, near: false, source: 'ai', ai, given });
    } catch {
      finish({ ...local, aiFailed: true });
    } finally {
      if (mounted.current) setPending(false);
    }
  }

  function insert(c) {
    const el = inputRef.current;
    if (!el || res) return;
    const s = el.selectionStart ?? val.length;
    const e = el.selectionEnd ?? val.length;
    setVal(val.slice(0, s) + c + val.slice(e));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + 1, s + 1); });
  }

  // Global keyboard shortcuts; a ref keeps the listener pointing at the latest state.
  const handler = useRef();
  handler.current = e => {
    const t = e.target;
    const inRoot = rootRef.current?.contains(t);
    const isField = t.tagName === 'INPUT' || t.tagName === 'TEXTAREA';
    if (e.key === 'Enter' && !e.shiftKey) {
      if ((t.tagName === 'BUTTON' || t.tagName === 'A') && !inRoot) return;
      e.preventDefault();
      if (res) onNext(); else if (!selfCheck) check();
      return;
    }
    if (isField || pending) return;
    if (q.type === 'mc' && !res && /^[1-9]$/.test(e.key)) {
      const i = Number(e.key) - 1;
      if (i < q.options.length) setChoice(i);
    }
    if (q.type === 'order' && !res && e.key === 'Backspace') {
      e.preventDefault();
      setPlaced(p => p.slice(0, -1));
    }
  };
  useEffect(() => {
    const f = e => handler.current(e);
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);

  const stateBorder = res ? (res.correct ? 'border-good' : 'border-bad') : 'border-line focus-within:border-accent';

  let body = null;

  if (q.type === 'fill') {
    const w = Math.max(5, val.length + 2);
    body = (
      <div className="flex flex-col gap-8">
        <Sentence
          text={q.text}
          slot={
            <input
              ref={inputRef}
              id={'in-' + q.id}
              value={val}
              readOnly={!!res || pending || !!selfCheck}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label="Antwoord"
              onChange={e => setVal(e.target.value)}
              style={{
                width: w + 'ch',
                borderBottomColor: res ? (res.correct ? 'var(--good)' : 'var(--bad)') : undefined,
                color: res && !res.correct ? 'var(--bad)' : undefined,
              }}
              className="blank-input font-serif mx-1"
            />
          }
        />
        {!res && <CharButtons onInsert={insert} />}
      </div>
    );
  } else if (q.type === 'mc') {
    const twoCol = q.options.length > 2 && q.options.every(o => o.length < 14);
    body = (
      <div className="flex flex-col gap-10">
        {q.text && (
          <Sentence
            text={q.text}
            slot={
              <span
                className={
                  'inline-block min-w-[4ch] mx-1 border-b-2 text-center font-semibold ' +
                  (res ? 'border-good text-good' : 'border-line text-accent')
                }
              >
                {res ? q.options[q.answer] : choice !== null ? q.options[choice] : ' '}
              </span>
            }
          />
        )}
        <div className={'grid gap-3 ' + (twoCol ? 'sm:grid-cols-2' : '')}>
          {q.options.map((o, i) => {
            let cls = 'border-line hover:border-accent';
            if (!res && choice === i) cls = 'border-accent bg-accent-soft';
            if (res && i === q.answer) cls = 'border-good bg-good-soft';
            else if (res && choice === i) cls = 'border-bad bg-bad-soft';
            else if (res) cls = 'border-line opacity-60';
            return (
              <button
                key={i}
                type="button"
                disabled={!!res || pending}
                onClick={() => setChoice(i)}
                className={'flex items-center gap-4 text-left rounded-xl border-2 px-5 py-4 transition-colors ' + cls}
              >
                <span className="tnum text-xs text-muted w-5 h-5 flex items-center justify-center rounded border border-line shrink-0">
                  {i + 1}
                </span>
                <span className={(q.text ? 'font-medium' : 'font-serif text-[1.1rem]') + ' text-ink'}>{o}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  } else if (q.type === 'rewrite') {
    body = (
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-2">
          <span className="label">Uitgangszin</span>
          <p className="font-serif text-[1.4rem] sm:text-[1.55rem] leading-[1.55] text-ink">{q.source}</p>
        </div>
        <div className="flex flex-col gap-3">
          <label htmlFor={'in-' + q.id} className="label">Jouw zin</label>
          <textarea
            ref={inputRef}
            id={'in-' + q.id}
            rows={2}
            value={val}
            readOnly={!!res || pending || !!selfCheck}
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
            onChange={e => setVal(e.target.value)}
            placeholder="Typ hier de nieuwe zin…"
            className={
              'w-full resize-none rounded-xl border-2 bg-surface px-5 py-4 font-serif text-[1.2rem] leading-relaxed text-ink outline-none transition-colors ' +
              stateBorder
            }
          />
          {!res && <CharButtons onInsert={insert} />}
        </div>
      </div>
    );
  } else if (q.type === 'open') {
    body = (
      <div className="flex flex-col gap-8">
        <p className="font-serif text-[1.5rem] sm:text-[1.7rem] leading-[1.5] text-ink">{q.question}</p>
        <div className="flex flex-col gap-1.5 rounded-xl bg-accent-soft px-5 py-4">
          <span className="label" style={{ color: 'var(--accent)' }}>Opdracht</span>
          <p className="text-ink leading-relaxed">{q.task}</p>
        </div>
        <div className="flex flex-col gap-3">
          <label htmlFor={'in-' + q.id} className="label">Jouw antwoord</label>
          <textarea
            ref={inputRef}
            id={'in-' + q.id}
            rows={3}
            maxLength={600}
            value={val}
            readOnly={!!res || pending || !!selfCheck}
            autoComplete="off"
            autoCapitalize="sentences"
            spellCheck={false}
            onChange={e => setVal(e.target.value)}
            placeholder="Schrijf een of twee volledige zinnen…"
            className={
              'w-full resize-none rounded-xl border-2 bg-surface px-5 py-4 font-serif text-[1.2rem] leading-relaxed text-ink outline-none transition-colors ' +
              stateBorder
            }
          />
          {!res && !selfCheck && <CharButtons onInsert={insert} />}
        </div>
      </div>
    );
  } else if (q.type === 'order') {
    body = (
      <div className="flex flex-col gap-8">
        <div
          className={
            'min-h-[4.5rem] rounded-xl border-2 border-dashed px-4 py-3 flex flex-wrap items-center gap-2 transition-colors ' +
            (res ? (res.correct ? 'border-good' : 'border-bad') : 'border-line')
          }
        >
          {placed.length === 0 && (
            <span className="text-muted text-sm px-1">Klik op de woorden hieronder om de zin te bouwen.</span>
          )}
          {placed.map((ti, k) => (
            <button
              key={'p' + ti}
              type="button"
              disabled={!!res || pending}
              onClick={() => setPlaced(p => p.filter(x => x !== ti))}
              className="rounded-lg bg-accent-soft text-ink px-3 py-1.5 font-serif text-[1.15rem] hover:opacity-80"
            >
              {k === 0 ? cap(tiles[ti]) : tiles[ti]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {tiles.map((t, i) =>
            placed.includes(i) ? (
              <span
                key={'b' + i}
                className="rounded-lg border border-dashed border-line px-3 py-1.5 font-serif text-[1.15rem] text-transparent select-none"
              >
                {t}
              </span>
            ) : (
              <button
                key={'b' + i}
                type="button"
                disabled={!!res || pending}
                onClick={() => setPlaced(p => [...p, i])}
                className="rounded-lg border border-line bg-surface px-3 py-1.5 font-serif text-[1.15rem] text-ink hover:border-accent transition-colors"
              >
                {t}
              </button>
            )
          )}
        </div>
      </div>
    );
  }

  const ai = res?.ai;
  const showModel = ai
    ? !res.correct || norm(ai.correction) !== norm(res.given)
    : res?.source !== 'self' && (!res?.correct || res?.near || (q.type !== 'mc' && q.answers.length > 1));
  const modelLabel = ai ? (res.correct ? 'Kleine correctie: ' : 'Verbeterd: ') : res?.correct ? 'Modelantwoord: ' : 'Juist antwoord: ';
  const modelText = ai ? ai.correction : correctText(q);

  return (
    <div ref={rootRef} className="flex flex-col gap-12">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <span className="label" style={{ color: 'var(--accent)' }}>{TYPE_LABEL[q.type]}</span>
          {q.hint && <span className="text-sm text-muted font-serif italic">{q.hint}</span>}
        </div>
        <h2 className="text-muted text-[15px]">{q.prompt || 'Beantwoord de vraag in een of twee volledige zinnen.'}</h2>
      </div>

      {body}

      {selfCheck && !res && (
        <div className="fade-in flex flex-col gap-6">
          <div className="rounded-2xl border-2 border-line px-6 py-6 sm:px-7 flex flex-col gap-4">
            <p className="text-sm text-muted">
              {selfCheck.reason === 'off'
                ? 'AI-feedback staat uit. Vergelijk je antwoord zelf met het voorbeeld.'
                : 'AI-feedback is nu niet beschikbaar. Vergelijk je antwoord zelf met het voorbeeld.'}
            </p>
            <div className="flex flex-col gap-1.5">
              <span className="label">Voorbeeld</span>
              {q.examples.map(ex => (
                <p key={ex} className="font-serif text-[1.15rem] leading-relaxed text-ink">{ex}</p>
              ))}
            </div>
            <div className="flex flex-col gap-1.5 border-t border-line pt-4">
              <span className="label">Regel</span>
              <p className="text-muted text-[14px] leading-relaxed max-w-[60ch]">{q.nl}</p>
              {showEn && <p className="text-muted text-[14px] leading-relaxed max-w-[60ch]">{q.en}</p>}
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-3">
            <span className="text-sm text-muted mr-auto">Heb je de structuur goed gebruikt?</span>
            <button type="button" onClick={() => selfGrade(false)} className="rounded-xl border-2 border-line px-6 py-3 font-semibold hover:border-bad">
              Nog niet
            </button>
            <button type="button" onClick={() => selfGrade(true)} className="rounded-xl bg-ink px-6 py-3 font-semibold" style={{ color: 'var(--bg)' }}>
              Ja, goed
            </button>
          </div>
        </div>
      )}

      {!res && !selfCheck && (
        <div className="flex items-center justify-between gap-4 pt-2">
          <span className="hidden sm:block text-xs text-muted">
            <Kbd>Enter</Kbd> controleren
            {q.type === 'mc' && <> · <Kbd>1–{q.options.length}</Kbd> kiezen</>}
            {q.type === 'order' && <> · <Kbd>⌫</Kbd> terug</>}
          </span>
          <button
            type="button"
            onClick={check}
            disabled={!canSubmit || pending}
            aria-busy={pending}
            className={
              'ml-auto rounded-xl bg-accent px-7 py-3.5 font-semibold transition-opacity flex items-center gap-2.5 ' +
              (pending ? 'opacity-80 cursor-wait' : 'disabled:opacity-35')
            }
            style={{ color: 'var(--surface)' }}
          >
            {pending && <span className="spinner" aria-hidden="true" />}
            {pending ? 'Nakijken…' : 'Controleren'}
          </button>
        </div>
      )}

      {res && (
        <div className="fade-in flex flex-col gap-6">
          <div className={'rounded-2xl px-6 py-6 sm:px-7 flex flex-col gap-4 ' + (res.correct ? 'bg-good-soft' : 'bg-bad-soft')}>
            <div className="flex items-center justify-between gap-4">
              <div className={'flex items-center gap-2 font-display font-bold text-lg ' + (res.correct ? 'text-good' : 'text-bad')}>
                {res.correct ? <Check /> : <Cross />}
                {res.correct ? (res.near ? 'Goed, maar let op de accenten' : 'Goed!') : 'Niet helemaal'}
              </div>
              {ai && <span className="label shrink-0">AI-feedback</span>}
            </div>

            {showModel && (
              <p className="text-ink">
                <span className="text-muted">{modelLabel}</span>
                <span className="font-serif text-[1.15rem] font-semibold">{modelText}</span>
              </p>
            )}

            {res.source === 'self' ? (
              <>
                <p className="text-muted text-sm">Zelf beoordeeld.</p>
                <div className="flex flex-col gap-1.5">
                  <span className="label">Voorbeeld</span>
                  <p className="font-serif text-[1.1rem] leading-relaxed text-ink">{q.examples[0]}</p>
                </div>
              </>
            ) : ai ? (
              <>
                <p className="text-ink leading-relaxed max-w-[60ch]">{ai.feedbackNl}</p>
                {showEn && <p className="text-muted leading-relaxed max-w-[60ch]">{ai.feedbackEn}</p>}
                <div className="flex flex-col gap-1.5 border-t border-line pt-4">
                  <span className="label">Regel</span>
                  <p className="text-muted text-[14px] leading-relaxed max-w-[60ch]">{q.nl}</p>
                  {showEn && <p className="text-muted text-[14px] leading-relaxed max-w-[60ch]">{q.en}</p>}
                </div>
              </>
            ) : (
              <>
                <p className="text-ink leading-relaxed max-w-[60ch]">{q.nl}</p>
                {showEn && <p className="text-muted leading-relaxed max-w-[60ch] border-t border-line pt-4">{q.en}</p>}
              </>
            )}

            {res.aiFailed && res.source !== 'self' && (
              <p className="text-xs text-muted">AI-feedback is nu niet beschikbaar. Je antwoord is nagekeken met de antwoordsleutel.</p>
            )}
            <button
              type="button"
              onClick={toggleEn}
              className="self-start text-sm text-muted underline underline-offset-4 decoration-line hover:text-ink"
            >
              {showEn ? 'Verberg Engelse uitleg' : 'Toon uitleg in het Engels'}
            </button>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="hidden sm:block text-xs text-muted">
              <Kbd>Enter</Kbd> {isLast ? 'afronden' : 'volgende'}
            </span>
            <button
              type="button"
              onClick={onNext}
              autoFocus
              className="ml-auto rounded-xl bg-ink px-7 py-3.5 font-semibold"
              style={{ color: 'var(--bg)' }}
            >
              {isLast ? 'Resultaat bekijken' : 'Volgende'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
