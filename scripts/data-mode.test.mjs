import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveDataMode } from './data-mode.mjs';

test('an empty API URL is always fixtures', () => {
  assert.equal(resolveDataMode('', 'work-v1'), 'fixtures');
  assert.equal(resolveDataMode('   ', 'read-v1'), 'fixtures');
});

test('a live API URL defaults to read-v1 and only explicit work-v1 enables writes', () => {
  assert.equal(resolveDataMode('https://api.example.test', ''), 'read-v1');
  assert.equal(resolveDataMode('https://api.example.test', 'fixtures'), 'read-v1');
  assert.equal(resolveDataMode('https://api.example.test', 'work-v1'), 'work-v1');
});

test('an unknown live mode is rejected', () => {
  assert.throws(() => resolveDataMode('https://api.example.test', 'future-v2'), /Invalid NEXT_PUBLIC_DATA_MODE/);
});
