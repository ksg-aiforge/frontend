# Task 9a build fix
Root cause: @fontsource-variable/onest exports map matches "./*" before "./*.css"; Next 13.4 resolved wght.css to wght.css.css. Root export "." -> index.css defines 'Onest Variable' with cyrillic-ext, cyrillic, math, latin subsets (verified in node_modules).
Changes: src/pages/_app.tsx imports '@fontsource-variable/onest'; tsconfig.json kept as normalised by next build.
Commits: 1adfc28 fix: import Onest variable font from package root; 0d31933 chore: keep tsconfig as normalised by next build
Build: compiled OK, 5 static pages (/, /404, /tenders, /tenders/[id]).
Tests: 23 suites / 181 tests passed (jsdom stack traces in output are console noise). tsc --noEmit: exit 0.
git status clean; no processes left.
