const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

const config = createJestConfig({
  testEnvironment: 'jest-environment-jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Font packages resolve to a .css entry that jest cannot parse.
    '^@fontsource-variable/.+$': '<rootDir>/scripts/stubs/empty.js',
    // redux (via react-dnd) pulls the ESM build of the babel helpers.
    '^@babel/runtime/helpers/esm/(.*)$': '@babel/runtime/helpers/$1',
  },
});

// react-dnd and friends ship ESM only; let babel-jest transform them.
module.exports = async () => {
  const resolved = await config();
  resolved.transformIgnorePatterns = [
    '/node_modules/(?!.*(react-dnd|dnd-core|@react-dnd|redux))',
    '^.+\\.module\\.(css|sass|scss)$',
  ];
  return resolved;
};
