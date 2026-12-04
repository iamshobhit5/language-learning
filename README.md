# NT2 Grammaticatrainer

A B2 (NT2 Programma II) Dutch grammar trainer: irregular verbs, fixed prepositions, uses of *er*,
adverbs & conjunctions, and *er/daar/waar + voorzetsel*. 60 exercises, instant feedback in Dutch
(with English toggle), mixed exam mode and mistake review. Progress is stored in the browser (localStorage).

Built with Vite, React 18 and Tailwind CSS 3. Answers that don't exactly match the answer key are graded by
Mistral (`mistral-small-latest`) through the [Vercel AI SDK](https://ai-sdk.dev) (`api/check.js`), which returns a verdict, a corrected
version of the student's answer and tailored feedback in Dutch and English.

## How answer checking works

1. The browser first compares the answer with the answer key. An exact match is accepted immediately (no AI call).
2. Anything else (a different but possibly valid wording, an accent slip, a wrong answer, a wrong multiple-choice
   option) is sent to `POST /api/check` with only the question id and the answer.
3. The function looks up the question, answer key and grammar rule on the server, asks the model to grade it, and
   returns `{ correct, feedbackNl, feedbackEn, correction }`. For multiple choice the key decides correctness;
   the model only writes the feedback.
4. If the API is unreachable or no key is set, the app falls back to the answer key and the built-in explanation.

The AI-feedback switch in the sidebar turns step 2 off.

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in MISTRAL_API_KEY
npm run dev      # http://localhost:5173 (also serves /api/check)
npm run build    # outputs to dist/
```

## Deploy to Vercel

**Option A: Git (recommended)**
1. Push this folder to a GitHub/GitLab/Bitbucket repo.
2. In Vercel, click **Add New → Project** and import the repo.
3. Vercel detects Vite automatically (build: `npm run build`, output: `dist`). If the repo root is the
   parent folder, set **Root Directory** to `app`.
4. Under **Environment Variables**, add `MISTRAL_API_KEY` (and optionally `MISTRAL_MODEL`).
5. Click **Deploy**.

The endpoint is public, so anyone who finds your URL can spend tokens through it. It only accepts ids from the
built-in question bank and answers up to 400 characters, but set a monthly spend limit for the key in the
Mistral console (La Plateforme), and consider Vercel's Deployment Protection if the site is just for you.

**Option B: CLI**
```bash
npm i -g vercel
vercel env add MISTRAL_API_KEY
vercel          # preview deploy
vercel --prod   # production deploy
```

## Practice styles

- **Oefeningen**: fill-in, multiple choice, rewrite and word-order drills (`src/data/questions.js`).
- **Vrij schrijven**: an open question plus a required structure (e.g. "Gebruik ‘hoewel’"); the learner writes
  their own sentence(s) and the AI grades them (`src/data/open.js`). Without AI (switch off, or API unavailable)
  the app shows a sample answer and the rule, and the learner marks their own answer.

Open prompts use `o(id, cat, question, task, examples, nl, en)` in `src/data/open.js`.

## Editing questions

All exercises live in `src/data/questions.js`. Each question has a `type`:

| type      | fields |
|-----------|--------|
| `fill`    | `text` (with `___`), `answers` (accepted strings), optional `hint` |
| `mc`      | optional `text` (with `___`), `options`, `answer` (index) |
| `rewrite` | `source`, `answers` (accepted full sentences) |
| `order`   | `tiles`, `answers` (accepted word orders, lowercase) |

Every question also needs `id`, `cat`, `prompt`, `nl` (Dutch explanation) and `en` (English explanation).
Answers are compared case-insensitively, ignoring punctuation; a missing accent counts as correct with a note.
