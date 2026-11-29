const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {buildEggHatch}=require('../../scripts/build-egg-hatch.cjs');
const root=path.resolve(__dirname,'../..');
const last=track=>track.a?track.k.at(-1).s:track.k;

test('hatch reveal uses the exact resting baby artwork, without substituting an adult performance',()=>{
 const scene=buildEggHatch();
 const baby=scene.assets.find(asset=>asset.id==='pip-baby');
 const png=fs.readFileSync(path.join(root,'assets/animations/pip-original/onboarding/neutral.png'));
 assert.equal(baby.p,'data:image/png;base64,'+png.toString('base64'));
 assert.equal(baby.w,png.readUInt32BE(16));
 assert.equal(baby.h,png.readUInt32BE(20));
 assert(scene.layers.every(layer=>layer.ty===2));
});
test('baby and shell finish at their shared resting bounds with no end-of-clip jump',()=>{
 const scene=buildEggHatch();
 for(const [id,key]of [['pip-baby','baby'],['shell','shell']]){
  const asset=scene.assets.find(a=>a.id===id),layer=scene.layers.find(l=>l.refId===id),pose=scene.meta.igloo.poses[key];
  const p=last(layer.ks.p),s=last(layer.ks.s);
  assert.equal(p[0],pose.x);assert.equal(p[1],pose.bottom);
  assert(Math.abs(asset.w*s[0]/100-pose.width)<1e-9);assert(Math.abs(asset.h*s[1]/100-pose.height)<1e-9);
  assert.equal(last(layer.ks.o)[0],100);
  assert.equal(last(layer.ks.r)[0]??last(layer.ks.r),0);
 }
 assert.equal(last(scene.layers.find(l=>l.refId==='crack').ks.o)[0],0);
 assert(scene.op/scene.fr<2.2);
});
test('checked-in hatch export matches its reproducible builder',()=>{
 const actual=JSON.parse(fs.readFileSync(path.join(root,'assets/animations/pip-original/scenes/hatch.json'),'utf8'));
 assert.deepEqual(actual,buildEggHatch());
});
