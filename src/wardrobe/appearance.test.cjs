const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);

const home = require('../home/state.ts');
const { currentWardrobeAppearance, retiredWardrobeEquipment } = require('./appearance.ts');
const { wardrobeProductData } = require('./model.ts');
const { createFrontPipAnimation } = require('../onboarding/pipFrontAnimation.ts');
const { createPipAnimation } = require('../character/pipAnimation.ts');
const { fitFront } = require('./lottieEquipment.ts');
const retired = ['cozy-headphones', 'knight-chest', 'knight-cape', 'knight-flipper-left', 'knight-flipper-right', 'knight-boot-left', 'knight-boot-right'];

test('knight purchase and try-on equip only a helmet, retaining other customization', () => {
 const before = { ...home.createHome(), snowflakes: 500 };
 before.wardrobe.equipped = { neck: 'scarf-berry', face: 'round-glasses' };
 before.wardrobe.owned.push('scarf-berry', 'round-glasses');
 const helmet = wardrobeProductData('knight-set');
 assert.deepEqual(helmet.parts, { head: 'knight-helmet' });
 assert.equal(helmet.skin, undefined);
 const bought = home.purchaseWardrobe(before, helmet.id);
 assert.deepEqual(bought.wardrobe.equipped, { neck: 'scarf-berry', face: 'round-glasses', head: 'knight-helmet' });
 assert.deepEqual(bought.wardrobe.equipped, home.outfitWithProduct(before.wardrobe.equipped, helmet));
 assert(bought.wardrobe.owned.includes('knight-helmet'));
 assert.equal(bought.snowflakes, 500 - helmet.price);
});

test('legacy armor and headphones stay owned but cannot be equipped or purchased again', () => {
 const before = { ...home.createHome(), snowflakes: 500 };
 before.wardrobe.owned.push(...retired);
 for (const id of retired) assert.equal(home.equipWardrobe(before, id), before, id);
 assert.equal(home.purchaseWardrobe(before, 'cozy-headphones'), before);
 assert.equal(wardrobeProductData('cozy-headphones').available, false);
 assert(!home.createWardrobe().owned.includes('cozy-headphones'));
});

test('old knight skin and articulated armor restore to a helmet without losing purchases or saved looks', () => {
 for (const equipped of [
  { skin: 'knight-storybook', face: 'round-glasses' },
  { head: 'knight-helmet', body: 'knight-chest', back: 'knight-cape', leftFoot: 'knight-boot-left', neck: 'scarf-berry' },
 ]) {
  const raw = { ...home.createHome(), snowflakes: 91 };
  raw.wardrobe = { owned: ['knight-set', 'round-glasses', 'scarf-berry', ...retired], equipped, outfits: [{ id: 'old-look', name: 'Favorite', equipped }] };
  const restored = home.restoreHome(JSON.parse(JSON.stringify(raw)), []);
  assert.equal(restored.snowflakes, 91);
  assert(raw.wardrobe.owned.every(id => restored.wardrobe.owned.includes(id)));
  assert(restored.wardrobe.owned.includes('knight-helmet'));
  assert.equal(restored.wardrobe.equipped.head, 'knight-helmet');
  assert.equal(restored.wardrobe.equipped.skin, undefined);
  assert(Object.values(restored.wardrobe.equipped).every(id => !retiredWardrobeEquipment(id)));
  assert.deepEqual(home.equipWardrobeOutfit(restored, 'old-look').wardrobe.equipped, restored.wardrobe.equipped);
  assert.deepEqual(home.restoreHome(JSON.parse(JSON.stringify(restored)), []), restored, 'restoration is idempotent');
 }
});

test('old headphones disappear from saved looks without deleting their ownership', () => {
 const raw = home.createHome();
 raw.wardrobe.owned.push('cozy-headphones');
 raw.wardrobe.equipped.head = 'cozy-headphones';
 raw.wardrobe.outfits.push({ id: 'old-headphones', name: 'Old look', equipped: { head: 'cozy-headphones', neck: 'scarf-teal' } });
 const restored = home.restoreHome(raw, []);
 assert(restored.wardrobe.owned.includes('cozy-headphones'));
 assert.equal(restored.wardrobe.equipped.head, undefined);
 assert.equal(home.equipWardrobeOutfit(restored, 'old-headphones').wardrobe.equipped.head, undefined);
});

test('helmet, scarf and glasses survive room changes, saved looks, and reloading', () => {
 let state = { ...home.createHome(), snowflakes: 500 };
 for (const id of ['knight-set', 'scarf-berry', 'round-glasses']) state = home.purchaseWardrobe(state, id);
 const outfit = state.wardrobe.equipped;
 state = home.saveWardrobeOutfit(state, 'Everywhere');
 for (const room of ['bedroom', 'library', 'igloo']) {
  state = home.switchStudyRoom(state, room, 100);
  assert.deepEqual(state.wardrobe.equipped, outfit);
  state = home.restoreHome(JSON.parse(JSON.stringify(state)), []);
  assert.deepEqual(state.wardrobe.equipped, outfit);
 }
 const front = fitFront(createFrontPipAnimation('wave'), outfit);
 const seated = createPipAnimation('wave', outfit);
 for (const animation of [front, seated]) {
  for (const id of ['knight-helmet', 'scarf-berry']) assert(animation.layers.some(layer => layer.refId?.startsWith('wardrobe-' + id)), id);
  assert(animation.layers.some(layer => /wardrobe-(round-glasses|study-glasses)/.test(layer.refId ?? '')));
  assert(!animation.layers.some(layer => retired.some(id => layer.refId?.startsWith('wardrobe-' + id))));
 }
});

test('rendering stale in-memory outfits cannot bring back retired armor or headphones', () => {
 const old = { skin: 'knight-storybook', body: 'knight-chest', back: 'knight-cape', leftFoot: 'knight-boot-left', head: 'cozy-headphones' };
 const snapshot = JSON.stringify(old);
 assert.deepEqual(currentWardrobeAppearance(old), { head: 'knight-helmet', neck: 'scarf-teal' });
 for (const animation of [fitFront(createFrontPipAnimation('celebrate'), old), createPipAnimation('celebrate', old)]) {
  assert(!animation.layers.some(layer => retired.some(id => layer.refId?.startsWith('wardrobe-' + id))));
 }
 assert.equal(JSON.stringify(old), snapshot);
});
