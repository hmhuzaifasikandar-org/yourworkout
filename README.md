# Your workout

A home training app that asks what you want and by when, says honestly whether that is realistic, then builds a plan and guides every session.

- **Verdict:** realistic, too tight, too easy, doesn't add up, not safe, or see a professional first, each with one-tap fixes.
- **Plan:** up to four stages, built from goal, experience, days, minutes, dumbbells and sore areas.
- **Workout player:** animated demonstrations, rep logging, rest timer, undo, swap, and resume after a reload.
- **Private:** no account, server or tracking. Everything is stored in the browser, with backup files to move or restore it.
- **Offline:** installable, and works without a connection after the first visit.

## Run it

```bash
npm start
```

Then open http://localhost:8080. There is no build step and nothing to install.

```bash
npm test
```

## Files

| File | What it holds |
|---|---|
| `public/js/rules.js` | The verdict and the plan generator. Pure functions, covered by tests |
| `public/js/moves.js` | Exercise coaching text and the animated figure |
| `public/js/app.js` | Storage, onboarding, screens and the workout player |
| `vercel.json` | Serves `public/` and sets security headers |

## The limits it uses

- Fat loss: at most 1% of body weight or 1 kg a week, whichever is less. Common public-health advice is about 0.5–1 kg a week.
- Muscle gain: at most 0.5% of body weight a week for beginners and less with experience, in line with [Iraki et al. 2019](https://pubmed.ncbi.nlm.nih.gov/31247944/). For women, and anyone who prefers not to say, the limit is 30% lower. That factor is a judgement, not a published figure. Sex is asked only for a muscle goal and changes nothing else.
- Push-ups: the number someone can do now sets where pushing moves start.
- No goal below a body mass index of 18.5. No weight goals for under-18s or people who have struggled with eating.
- No plan is given for pregnancy, or for warning signs a doctor has not cleared.

The training-volume thresholds and stage lengths are sensible defaults, not clinical rules. This is general fitness guidance, not medical advice.

Fonts: Sofia Sans, under the SIL Open Font License (`public/fonts/OFL.txt`).
