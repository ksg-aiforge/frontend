# Task 1 report: scaffold

Done per brief. Installed all deps (next 13.4.1, react 18.2.0, mantine 8.3.18 core/hooks/dates/notifications, postcss-preset-mantine 1.18, react-query 4.44, react-table 8.21.3, zod 3.25.76, zod-to-json-schema, dayjs, tabler 2.47, jest 29 + jsdom, RTL 14, user-event, tsx, typescript 5.9). packageManager pnpm@8.15.9 (global pnpm 11 defers to it).

TDD: RED - smoke test failed ("Unable to find an element with the text: Заявки", empty body). GREEN - after adding Title with ru.list.title: 1/1 pass; `pnpm tsc --noEmit` clean.

Files: package.json, pnpm-lock.yaml, tsconfig.json, next.config.js (redirect / -> /tenders), postcss.config.js, jest.config.js, jest.setup.ts, .gitignore, README.md, src/i18n/ru.ts, src/pages/{_app,index}.tsx, src/pages/tenders/index.tsx, src/test/smoke.test.tsx.

Concerns / deviations:
- Pinned zod ^3.25 (not 4) for zod-to-json-schema compatibility; jest ^29 and typescript ^5 (latest majors 30/7 are untested with Next 13.4.1).
- Mantine core 8 requires React 18+ and ships its own CSS; _app imports core/dates/notifications styles.css. Not verified by build/dev (brief forbids).
- Added postcss-simple-vars (needed by postcss-preset-mantine breakpoints); extra: next-env.d.ts gitignored.
- `/` redirect done in next.config.js (temporary, not permanent); src/pages/index.tsx is a null fallback.
