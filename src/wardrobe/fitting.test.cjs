const assert = require('node:assert/strict');
const fs = require('node:fs');
const test = require('node:test');
const ts = require('typescript');

require.extensions['.ts'] = (module, filename) => {
  const source = fs.readFileSync(filename, 'utf8');
  module._compile(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, filename);
};

const { bodyFittings } = require('./fitting.ts');
const { fitStanding, fitStudy } = require('./lottieEquipment.ts');
const { chairAnchors, studyAnchors } = require('./poseAnchors.ts');
const { WARDROBE_CATALOG_DATA } = require('./model.ts');
const standing = require('../../assets/wardrobe/lottie/wave.json');
const study = require('../../assets/animations/study-together-lottie/lottie/typing.json');
const { createHome, importLegacyAccessories, outfitWithProduct, removeWardrobeEquipment, restoreHome } = require('../home/state.ts');

const frameFits = (animation) => animation.layers.filter((layer) => layer.cl === 'pip-equipment');

test('headwear fits the full head in standing, chair and study perspectives', () => {
  for (const [pose, points] of [
    ['standing', [0, 0, 304, 112, 194, 232, 185]],
    ...chairAnchors.map(points => ['chair', points]),
    ['laptop', studyAnchors('asset_000')],
  ]) {
    const hat = bodyFittings({ head: 'gift-hat' }, pose, points)[0];
    assert.ok(hat.width >= points[2], 'hat brim spans the head');
    assert.ok(hat.y - hat.height / 2 < points[1], 'hat has crown clearance');
    const helmet = bodyFittings({ head: 'knight-helmet' }, pose, points).find(fit => fit.id === 'knight-helmet');
    assert(helmet.y < points[4], 'helmet stays above the eye line');
  }
});

test('standing accessories inherit the painted body animation transforms', () => {
  const fitted = fitStanding(standing, { face: 'round-glasses' }, false);
  const body = standing.layers.find((layer) => layer.nm === 'body');
  const [glasses] = frameFits(fitted);
  assert.equal(glasses.parent, body.ind);
  assert.ok(glasses.ks.p.k[0] > 150 && glasses.ks.p.k[1] > 175);
  const original = fitted.layers.filter((layer) => layer.cl !== 'pip-equipment').slice(0, -1);
  assert.deepEqual(original.map(({ parent, ...layer }) => layer), standing.layers.map(({ parent, ...layer }) => layer));
  assert.ok(fitted.h > standing.h, 'headwear has clearance on the highest jump');
  assert.notEqual(standing.layers.length, fitted.layers.length);
});

test('each painted study cel has fitting coordinates and synchronized equipment through every clip', () => {
  const outfit = { face: 'round-glasses', neck: 'scarf-lavender', head: 'knight-helmet', back: 'gift-backpack' };
  const fitted = fitStudy(study, outfit);
  const baseCels = study.layers.filter((layer) => layer.refId);
  assert.ok(baseCels.length > 60);
  for (const cel of baseCels) {
    assert.ok(studyAnchors(cel.refId), cel.refId);
    const tracks = frameFits(fitted).filter((layer) => layer.ip === cel.ip && layer.op === cel.op);
    assert.equal(tracks.length, 4, cel.refId);
    for (const layer of tracks) assert.ok(fitted.assets.some((asset) => asset.id === layer.refId));
  }
  assert.deepEqual(fitted.layers.filter((layer) => layer.cl !== 'pip-equipment'), study.layers);
});

test('available products draw with finite chair and standing fits without altering the catalog', () => {
  const home = createHome();
  for (const product of WARDROBE_CATALOG_DATA.filter((item) => item.available !== false)) {
    const outfit = outfitWithProduct(home.wardrobe.equipped, product);
    assert.ok(frameFits(fitStanding(standing, outfit, false)).length, product.id);
    for (const [index, anchors] of chairAnchors.entries()) {
      for (const fit of bodyFittings(outfit, 'chair', anchors, false, String(index))) {
        assert.ok([fit.x, fit.y, fit.width, fit.height, fit.rotation].every(Number.isFinite), product.id);
      }
    }
  }
});

test('legacy toggles retain ownership without spending and cannot override later removal', () => {
  const home = createHome();
  const old = { scarf: 'lilac', glasses: true, headphones: true };
  const migrated = importLegacyAccessories(home, old);
  assert.deepEqual(migrated.wardrobe.equipped, { neck: 'scarf-lavender', face: 'round-glasses' });
  assert.equal(migrated.snowflakes, home.snowflakes);
  let changed = removeWardrobeEquipment(migrated, 'head');
  changed = removeWardrobeEquipment(changed, 'face');
  changed = restoreHome(changed, []);
  assert.equal(importLegacyAccessories(changed, old), changed);
  assert.deepEqual(changed.wardrobe.equipped, { neck: 'scarf-lavender' });
  assert.ok(changed.wardrobe.owned.includes('round-glasses'));
  const crowned = { ...home, wardrobe: { ...home.wardrobe, owned: [...home.wardrobe.owned, 'royal-crown'], equipped: { head: 'royal-crown' } } };
  assert.equal(importLegacyAccessories(crowned, old).wardrobe.equipped.head, 'royal-crown');
});

test('front-facing glasses meet both eye sockets and equipment follows the pose root', () => {
  const { frontFittings } = require('./fitting.ts');
  const { frontAnchors } = require('./poseAnchors.ts');
  const { fitFront } = require('./lottieEquipment.ts');
  const { createFrontPipAnimation } = require('../onboarding/pipFrontAnimation.ts');
  const fits=frontFittings({face:'round-glasses',head:'cozy-headphones'},'onboarding-neutral');
  const glasses=fits.find(f=>f.id==='round-glasses');
  const theta=glasses.rotation*Math.PI/180;
  for(const [nx,ny,ax,ay]of [[.253,.485,frontAnchors[3],frontAnchors[4]],[.731,.485,frontAnchors[5],frontAnchors[6]]]){
    const dx=(nx-.5)*glasses.width,dy=(ny-.5)*glasses.height;
    assert(Math.abs(glasses.x+dx*Math.cos(theta)-dy*Math.sin(theta)-ax)<.001);
    assert(Math.abs(glasses.y+dx*Math.sin(theta)+dy*Math.cos(theta)-ay)<.001);
  }
  const source=createFrontPipAnimation('wave');
  const fitted=fitFront(source,{face:'round-glasses',head:'cozy-headphones'});
  assert(frameFits(fitted).every(l=>l.parent===1000));
  assert.deepEqual(source.layers.filter(l=>l.ty===2),fitted.layers.filter(l=>l.ty===2&&!l.cl));
  assert.equal(fitted.h,source.h+80);
});

test('front wardrobe renders dyed scarves and resolves old knight skins to only a helmet',()=>{
 const {frontFittings}=require('./fitting.ts');
 for(const neck of ['scarf-berry','scarf-lavender']){
  const fit=frontFittings({neck},'onboarding-neutral').find(f=>f.id===neck);
  assert.equal(fit.id,neck);assert(fit.width<0,'front scarf tail mirrors toward viewer left');assert(fit.height>0);
 }
 const fits=frontFittings({skin:'knight-storybook'},'onboarding-happy');
 assert.deepEqual(fits.map(f=>f.id),['knight-helmet']);
 for(const f of fits)assert([f.x,f.y,f.width,f.height,f.rotation].every(Number.isFinite));
});
