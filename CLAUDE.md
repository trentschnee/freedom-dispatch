# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

Specs 01 through 08 are built.

- `src/domain/` has pure functions with Vitest tests next to them:
  - `csv.ts`: Papaparse wrapper. `parseCsv` for import, `toCsv` for export (spec 08) with the input file's columns.
  - `dates.ts`: YYYY-MM-DD validation, MM/DD/YYYY conversion and `daysBetween`, with no `Date` built from stored text. `todayIso` and `localDateOf` (local day of an audit timestamp) are the only `Date` uses.
  - `flags.ts`: flags derived from current data, never stored. `isPastDue(order, today)` (spec 05) is separate from `flagsFor` so the import report does not depend on the date.
  - `importRows.ts`: spec 02 row rules and the import report
  - `statusFlow.ts`: `canTransition(order, next)` (spec 04) and `statusMoves(order)` for the UI
  - `orders.ts`: `ordersReducer`, the only place orders change. Actions are `move`, `edit`, `create` and `load`. It calls `canTransition` before any status change and appends audit entries (spec 06). `edit` also refuses clearing the technician on a Completed order (`removesTechnician` in `statusFlow.ts`). Refused or no-change actions return the same state object.
  - `orderForm.ts`: spec 03 form validation (`validateOrderForm`), `nextId`, and the technician list for the form.
  - `listQuery.ts`: `applyListQuery(orders, query)`, the spec 05 search, filters and due-date sort. The list on screen and the CSV export both use it.
  - `summary.ts`: `summarize(orders, audit, today)` (spec 07). Status counts, past due, and average days open using the latest move to Completed in the audit, or the due date as the fallback.
- `src/storage.ts`: localStorage under the key `freedom-dispatch:v1`, holding `{ orders, report, audit }`. It takes a `Storage` argument so it can be tested with an in-memory fake.
- `src/sample.ts`: imports the bundled CSV via `?raw`.
- `src/components/`: thin display components. `WorkOrderList` holds the `ListQuery` state, renders `WorkOrderTable` and has the Export button (spec 08). `Summary` shows spec 07 over all orders.
- `src/App.tsx`: `useReducer(ordersReducer)`, saves the state on every change. Clicking an ID shows that order's status moves, an Edit button and the audit log. "New work order" opens the same form in create mode.

The template image files in `src/assets/` are no longer imported.

## Commands

- `npm run dev`: Vite dev server with HMR
- `npm run build`: `tsc -b && vite build`. The type check runs first and fails the build on type errors, including unused locals and parameters.
- `npm run lint`: ESLint over the whole repo (flat config in `eslint.config.js`)
- `npm run preview`: serves the built `dist/`

- `npm test`: `vitest run`. Uses the node environment and needs no Vitest config.

Run `npm run build` after making changes to confirm the project still builds.

## Stack and config notes

- React 19, Vite 8, TypeScript 6, ESLint 10. The `@vitejs/plugin-react` plugin uses Oxc, not Babel or SWC. The React Compiler is not enabled.
- TypeScript uses project references. `tsconfig.app.json` covers `src/` (browser, bundler resolution, `noEmit`). `tsconfig.node.json` covers `vite.config.ts`.
- `verbatimModuleSyntax` is on, so type-only imports must use `import type`. `erasableSyntaxOnly` is on, so `enum`, `namespace` and constructor parameter properties are not allowed. Use union types or const objects.
- `allowImportingTsExtensions` is on, and the existing code imports with the extension (`import App from './App.tsx'`).
- ESLint uses `typescript-eslint` recommended (not type-aware), `react-hooks` recommended and `react-refresh` (Vite preset). Because of the `react-refresh` rule, component files should export only components.
- Static assets in `public/` are served from the root (for example, `/icons.svg#...` sprite references). Assets imported from `src/assets/` go through the bundler.

## Working rules

- Work in small steps. One commit per step, covering only the spec or specs I name, with a clear message.
- Before saying a step is done, run npm run build and npm test and show the full output.
- Build only what the spec says. Do not add features, libraries or files the spec does not ask for.
- Never delete, skip or weaken a test to make it pass. Stop and tell me.
- Commit your work. Never push. I push after I read the diff.
- No secrets, no API keys, no real customer data.

## This app

- Work order tracker for a field operations team. One page. Plain styling.
- Data lives in the browser (localStorage). No server, no database, no logins.
- Business rules live in src/domain as pure functions with Vitest tests. React components stay thin.
- Every change to a work order goes through one reducer, which checks the status rule and writes the audit entries.
- Dates are stored and compared as YYYY-MM-DD text. Never build a Date from that text to compare.
- The specs folder is the source of truth. Build only the spec or specs I name.
