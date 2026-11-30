# Should I Prenup?

Prototype web app for prenup and postnup readiness planning. The app is educational and issue-spotting oriented. It does not draft legal agreements or replace attorney review.

## Current v1 Scope

- Guided prenup/postnup intake
- Timing and process-readiness questions
- Current asset and future asset prompts
- International asset issue spotting
- Static state-law context for Massachusetts, California, and New York
- In-browser report generation with no login or server database
- Automatic progress saving in this browser on this device, with a Start over option to erase saved answers

## Local Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

## Saving Progress

Answers, language, and the current planner step are saved automatically in localStorage and restored on return. Progress does not sync across devices or browsers and is lost if site data is cleared. If browser storage is unavailable, the planner still works and shows that progress could not be saved.

Use **Start over** to erase saved answers and return to the beginning. The confirmation can be canceled.

Run storage tests with:

```bash
node --test tests/progress.test.js
```

## Notes

State-law content is a prototype knowledge layer and should be reviewed by a qualified legal researcher before public use.
