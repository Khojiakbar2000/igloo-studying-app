// Rebuild shared painted scene compositions from the archived authored timelines.
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { fitPipPerformance, seatedCoffeePerformance } = require('../src/character/pipPerformance.ts');
const { buildEggHatch } = require('./build-egg-hatch.cjs');
const sources = {
  coffee: 'assets/animations/study-together-coffee/serve.json',
  breaks: 'assets/animations/study-together-breaks/activities.json',
  ...Object.fromEntries(['hatch','heart','name','joy','notebook','clock','enter'].map(name => [name, 'assets/environments/onboarding/' + name + '.json'])),
};
for (const [name, source] of Object.entries(sources)) {
  const before = fs.readFileSync(path.join(root, source));
  const scene = name === 'hatch' ? buildEggHatch() : name === 'coffee' ? seatedCoffeePerformance(JSON.parse(before)) : fitPipPerformance(JSON.parse(before));
  scene.assets = scene.assets.filter(asset => !(name !== 'coffee' && (asset.id.startsWith('asset_') || asset.id.startsWith('pip_reaction_') || asset.id === 'nap')));
  const result = JSON.stringify(scene);
  fs.writeFileSync(path.join(root, 'assets/animations/pip-original/scenes', name + '.json'), result);
  console.log(`${name}: ${(before.length/1024).toFixed(0)} → ${(Buffer.byteLength(result)/1024).toFixed(0)} KiB`);
}
