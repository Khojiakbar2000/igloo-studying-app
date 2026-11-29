const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const vm = require('node:vm');
const moduleUnderTest = { exports: {} };
const code = ts.transpileModule(fs.readFileSync(__dirname + '/pipReactions.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
vm.runInNewContext(code, { exports: moduleUnderTest.exports });
const { nextRoomReaction, nextFocusReaction, nextPipClip, sessionReaction } = moduleUnderTest.exports;

test('room reactions reach the full seated repertoire without consecutive repeats', () => {
  const seen = new Set();
  for (let step = 0; step < 100; step++) {
    const reaction = nextRoomReaction(null, () => step / 100);
    seen.add(reaction);
    assert.notEqual(nextRoomReaction(reaction, () => step / 100), reaction);
  }
  assert.deepEqual([...seen].sort(), ['blink', 'excited', 'look', 'smile', 'stretch', 'wave']);
});
test('focus reactions stay quiet until extended focus', () => {
  for (let step = 0; step < 100; step++) {
    assert(['blink', 'look', 'smile', 'bored'].includes(nextFocusReaction(false, null, () => step / 100)));
  }
});
test('idle can play ambient gestures; explicit cues take priority and coffee stays gated', () => {
  const input = { phase: 'idle', resting: false, cue: null, ambient: 'wave', coffeeAllowed: false };
  assert.equal(nextPipClip(input).clip, 'wave');
  assert.equal(nextPipClip({ ...input, cue: { id: 8, reaction: 'celebrate' } }).cueId, 8);
  assert.equal(nextPipClip({ ...input, ambient: 'coffee' }).clip, 'idle');
  assert.equal(nextPipClip({ ...input, phase: 'rest' }).clip, 'rest');
});
test('completed sessions still trigger celebration once, never on initial hydration', () => {
  const current = { completed: 2, focusId: null, phase: 'rest' };
  assert.equal(sessionReaction(null, current), null);
  assert.equal(sessionReaction({ completed: 1, focusId: 'focus-1' }, current), 'celebrate');
  assert.equal(sessionReaction({ completed: 2, focusId: null }, current), null);
});
