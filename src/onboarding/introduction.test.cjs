const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { INTRODUCTION_KEY, INTRODUCTION_PAGES, restoreIntroduction } = require('./introduction.ts');
const { ONBOARDING_KEY, COMPLETION_KEY, restoreProfile } = require('./profile.ts');

test('introduction restores its own progress without changing existing onboarding completion or story progress', () => {
 const profile = restoreProfile({ version: 3, step: 'name', hatchTaps: 2, penguinName: 'Pebble' });
 const snapshot = JSON.stringify(profile);
 assert.deepEqual(restoreIntroduction({ page: 2, completed: true }), { page: 2, completed: true });
 assert.equal(JSON.stringify(profile), snapshot);
 assert.notEqual(INTRODUCTION_KEY, ONBOARDING_KEY);
 assert.notEqual(INTRODUCTION_KEY, COMPLETION_KEY);
 assert.equal(INTRODUCTION_PAGES.length, 3);
});

test('intro progress resumes each valid page and safely defaults malformed storage', () => {
 for (const page of [0, 1, 2]) assert.deepEqual(restoreIntroduction({ page, completed: false }), { page, completed: false });
 for (const raw of [null, undefined, 'bad', 3, { page: -1 }, { page: 12 }, { page: '2', completed: 'true' }]) {
  assert.deepEqual(restoreIntroduction(raw), { page: 0, completed: false });
 }
});
