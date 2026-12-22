---
applyTo: "**/js/esm/src/**/*.ts,**/js/esm/src/**/*.tsx,**/styles.css"
---
# Frontend review rules for mod_mootimeter (React/TypeScript ESM)

- Data: load with `useResource`/`useCollection`/`getShared` and primitive dependency values; flag components that load
  the same resource separately, effects with object/array dependencies, reloads of the page list after own actions and
  loads before the first poll of the page (duplicate GETs at 30 clients).
- Requests go through `lib/api` (sesskey, ETag/If-Match, timeout). Polling: one request at a time, abort on cleanup,
  back off after failures. No `setInterval` polling.
- Submissions use `useSubmission` + `SubmitButton`: disabled while sending, problems (409/412/422, no network) shown
  inline and cleared when the submission state changes. Errors otherwise via `displayError()`.
- Every view tree is wrapped in `ErrorBoundary`; no state updates after unmount (`active` flags).
- No HTML strings: toasts get plain text (escaped in `addToast`), formatted HTML only from the server via
  `FormattedHtml`.
- Accessibility: real `<button>`s instead of clickable `div`s, focus stays on the control after moves, focus to the
  heading only after user initiated page changes, `aria-live` for important changes, labels for every control,
  `role="status"` only around text.
- Icons: `icon fa fa-<name>` without style classes like `fa-light` (missing glyphs in the theme).
- Strings via `useStrings`/`preloadStrings`, never literal user visible text.
- Charts: never change `Chart.defaults`; set options per chart.
- CSS: colours via the `--mootimeter-*` variables with values for `[data-bs-theme="dark"]`; no fixed heights that push
  content below the fold on phones (390 px); check Firefox/Safari for flex items with `contain: size`; touch targets
  ≥ 44 px.
- Build: changed sources need the rebuilt files in `js/esm/build`; Jest tests in `js/esm/tests` for hooks and API logic.
