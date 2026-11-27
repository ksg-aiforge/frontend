const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

const config = createJestConfig({
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  cacheDirectory: '<rootDir>/.cache/jest',
  modulePathIgnorePatterns: ['<rootDir>/.next/'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Font packages resolve to a .css entry that jest cannot parse.
    '^@fontsource(-variable)?/.+$': '<rootDir>/scripts/stubs/empty.js',
    '\\.ttf$': '<rootDir>/scripts/stubs/file.js',
    '^react-pdf$': '<rootDir>/scripts/stubs/react-pdf.js',
  },
});

// react-dnd, dnd-core and the per-icon tabler files (modularizeImports) are ESM only; let babel-jest transform them.
module.exports = async () => {
  const resolved = await config();
  resolved.transformIgnorePatterns = [
    'node_modules/(?!(\\.pnpm/)?(react-dnd|dnd-core|@react-dnd|redux|@babel[+/]runtime|@tabler[+/]icons-react))',
    '^.+\\.module\\.(css|sass|scss)$',
  ];
  return resolved;
};
