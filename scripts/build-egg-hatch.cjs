const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixed = k => ({ a: 0, k });
const animated = values => ({ a: 1, k: values.map(([t, value]) => ({ t, s: Array.isArray(value) ? value : [value], o: { x: .3, y: 0 }, i: { x: .65, y: 1 } })) });

function buildEggHatch() {
  const original = JSON.parse(fs.readFileSync(path.join(root, 'assets/environments/onboarding/hatch.json'), 'utf8'));
  const assets = original.assets.filter(asset => ['shell', 'crack'].includes(asset.id));
  const baby = fs.readFileSync(path.join(root, 'assets/animations/pip-original/onboarding/neutral.png'));
  const w = baby.readUInt32BE(16), h = baby.readUInt32BE(20);
  assets.push({ id: 'pip-baby', w, h, u: '', p: 'data:image/png;base64,' + baby.toString('base64'), e: 1 });
  const finalScale=191.25/h;
  const finalPercent=finalScale*100;
  const revealPercent=finalPercent*.78;
  const poses = { egg: { x: 160, bottom: 280, width: 183 * .88, height: 225 * .88 }, baby: { x: 160, bottom: 280, width: w * finalScale, height: h * finalScale }, shell: { x: 252, bottom: 288, width: 225 * .35, height: 156 * .35 } };
  const layer = (ind, refId, anchor, position, scale) => ({ ddd: 0, ty: 2, ind, nm: refId, refId, ip: 0, op: 64, st: 0, sr: 1, ks: { a: fixed(anchor), p: position, s: scale, r: fixed(0), o: fixed(100) } });
  const pip = layer(2, 'pip-baby', [w / 2, h, 0], animated([[0,[160,296,0]],[18,[160,296,0]],[35,[160,274,0]],[47,[160,280,0]],[63,[160,280,0]]]), animated([[0,[revealPercent,revealPercent,100]],[18,[revealPercent,revealPercent,100]],[35,[finalPercent,finalPercent,100]],[63,[finalPercent,finalPercent,100]]]));
  pip.ks.o = animated([[0,0],[18,0],[26,100],[63,100]]);
  const shell = layer(1, 'shell', [112.5,156,0], animated([[0,[160,284,0]],[16,[160,284,0]],[30,[203,245,0]],[44,[252,288,0]],[52,[252,285,0]],[59,[252,288,0]],[63,[252,288,0]]]), animated([[0,[65,65,100]],[16,[65,65,100]],[44,[35,35,100]],[63,[35,35,100]]]));
  shell.ks.o = animated([[0,0],[16,0],[20,100],[63,100]]);
  shell.ks.r = animated([[0,0],[16,0],[30,22],[44,-5],[59,0],[63,0]]);
  const egg = layer(3, 'crack', [91.5,225,0], fixed([160,280,0]), fixed([88,88,100]));
  egg.ks.r = animated([[0,0],[5,-5],[10,4],[15,-2],[20,0],[63,0]]);
  egg.ks.o = animated([[0,100],[17,100],[26,0],[63,0]]);
  return { v: '5.7.0', fr: 30, ip: 0, op: 64, w: 320, h: 320, nm: 'Pip hatches on the second tap', meta: { igloo: { poses } }, assets, layers: [shell, pip, egg] };
}
module.exports = { buildEggHatch };
if (require.main === module) {
  fs.writeFileSync(path.join(root, 'assets/animations/pip-original/scenes/hatch.json'), JSON.stringify(buildEggHatch()));
  console.log('Rebuilt hatch: same baby artwork and framing from reveal through resting pose.');
}
