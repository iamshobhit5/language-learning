import { useEffect, useMemo, useState } from 'react';
import { CAT, CATS, QMAP, STYLES } from './data/questions.js';
import { loadStore, saveStore, shuffle } from './lib/helpers.js';
import Bar from './components/Bar.jsx';
import Home from './components/Home.jsx';
import Question from './components/Question.jsx';
import Sidebar from './components/Sidebar.jsx';
import Summary from './components/Summary.jsx';
import { Back, Flame, Menu } from './components/Icons.jsx';

export default function App() {
  const [store, setStore] = useState(() => ({ last: {}, wrong: [], best: 0, showEn: false, aiEnabled: true, style: 'drill', ...(loadStore() || {}) }));
  const [session, setSession] = useState(null);
  const [menu, setMenu] = useState(false);

  useEffect(() => saveStore(store), [store]);

  const style = STYLES[store.style] ? store.style : 'drill';
  const pool = STYLES[style].pool;
  const mastery = useMemo(
    () =>
      Object.fromEntries(
        CATS.map(c => {
          const qs = pool.filter(q => q.cat === c.id);
          return [c.id, { total: qs.length, known: qs.filter(q => store.last[q.id] === true).length }];
        })
      ),
    [store.last, pool]
  );
  const setStyle = next => setStore(s => ({ ...s, style: next }));

  function goHome() {
    setSession(null);
    window.scrollTo(0, 0);
  }

  function start(mode, cat) {
    let ids;
    if (mode === 'cat') ids = shuffle(pool.filter(q => q.cat === cat).map(q => q.id));
    else if (mode === 'mixed') ids = shuffle(pool.map(q => q.id)).slice(0, STYLES[style].mixedSize);
    else ids = shuffle(store.wrong.filter(id => QMAP[id]));
    if (!ids.length) { goHome(); return; }
    setSession({ mode, cat, style, ids, index: 0, results: [], streak: 0, done: false, key: Date.now() });
    window.scrollTo(0, 0);
  }

  function onCheck(correct) {
    const id = session.ids[session.index];
    const streak = correct ? session.streak + 1 : 0;
    setSession(s => ({ ...s, results: [...s.results, { id, correct }], streak }));
    setStore(s => {
      const wrong = s.wrong.filter(x => x !== id);
      if (!correct) wrong.push(id);
      return { ...s, last: { ...s.last, [id]: correct }, wrong, best: Math.max(s.best, streak) };
    });
  }

  function onNext() {
    setSession(s => (s.index + 1 >= s.ids.length ? { ...s, done: true } : { ...s, index: s.index + 1 }));
    window.scrollTo(0, 0);
  }

  const view = session ? { name: 'session', mode: session.mode, cat: session.cat } : { name: 'home' };
  const sessionTitle = session
    ? session.mode === 'cat' ? CAT[session.cat].nl : session.mode === 'mixed' ? 'Gemengd examen' : 'Fouten oefenen'
    : '';
  const sessionStyle = session && session.mode !== 'review' ? STYLES[session.style].label : null;
  const q = session && !session.done ? QMAP[session.ids[session.index]] : null;
  const answered = session ? session.results.length : 0;
  const okCount = session ? session.results.filter(r => r.correct).length : 0;
  const toggleAi = () => setStore(s => ({ ...s, aiEnabled: !s.aiEnabled }));
  const sidebarProps = { view, mastery, wrongCount: store.wrong.length, start, goHome, aiEnabled: store.aiEnabled, toggleAi, style, setStyle };

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[272px_1fr]">
      <aside className="hidden lg:block border-r border-line">
        <div className="sticky top-0 h-screen overflow-y-auto px-5 py-10">
          <Sidebar {...sidebarProps} />
        </div>
      </aside>

      <div className="lg:hidden sticky top-0 z-20 bg-bg border-b border-line">
        <div className="flex items-center justify-between px-4 py-3">
          <button type="button" onClick={goHome} className="font-display font-bold">Grammaticatrainer</button>
          <button type="button" onClick={() => setMenu(true)} aria-label="Menu openen" className="p-2 -mr-2 text-muted hover:text-ink">
            <Menu />
          </button>
        </div>
      </div>

      {menu && (
        <div className="lg:hidden fixed inset-0 z-30">
          <div className="absolute inset-0" style={{ background: 'rgba(8,12,20,.4)' }} onClick={() => setMenu(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-[280px] max-w-[85vw] bg-bg border-r border-line px-4 py-8 overflow-y-auto fade-in">
            <Sidebar {...sidebarProps} onPick={() => setMenu(false)} />
          </div>
        </div>
      )}

      <main className="min-w-0 px-5 sm:px-10">
        <div className="mx-auto max-w-[680px] py-12 sm:py-20">
          {!session && <Home store={store} mastery={mastery} start={start} style={style} setStyle={setStyle} />}

          {session && (
            <div className="flex flex-col gap-12">
              <div className="flex flex-col gap-5">
                <div className="flex items-center justify-between gap-4">
                  <button type="button" onClick={goHome} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink -ml-1">
                    <Back /> Overzicht
                  </button>
                  <div className="flex items-center gap-5 text-sm tnum">
                    <span className="text-muted">
                      Score <span className="text-ink font-semibold">{okCount}/{answered}</span>
                    </span>
                    <span
                      className={'flex items-center gap-1 ' + (session.streak > 0 ? 'text-accent font-semibold' : 'text-muted')}
                      title="Goed op rij"
                    >
                      <Flame />
                      {session.streak}
                    </span>
                  </div>
                </div>
                {!session.done && (
                  <div className="flex flex-col gap-3">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="font-display font-medium text-[1.05rem] truncate">
                        {sessionTitle}
                        {sessionStyle && <span className="text-muted font-normal"> · {sessionStyle}</span>}
                      </span>
                      <span className="text-sm text-muted tnum shrink-0">{session.index + 1} / {session.ids.length}</span>
                    </div>
                    <Bar value={(session.index + (answered > session.index ? 1 : 0)) / session.ids.length} />
                  </div>
                )}
              </div>

              {q && (
                <Question
                  key={session.key + '-' + session.index}
                  q={q}
                  onCheck={onCheck}
                  onNext={onNext}
                  isLast={session.index + 1 >= session.ids.length}
                  showEn={store.showEn}
                  aiEnabled={store.aiEnabled}
                  toggleEn={() => setStore(s => ({ ...s, showEn: !s.showEn }))}
                />
              )}

              {session.done && (
                <Summary
                  session={session}
                  wrongCount={store.wrong.length}
                  goHome={goHome}
                  start={start}
                  restart={() => start(session.mode, session.cat)}
                />
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
