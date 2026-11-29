const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText, filename);
const { createPipAnimation, withPipArtwork } = require('./pipAnimation.ts');
const { WARDROBE_CATALOG_DATA } = require('../wardrobe/model.ts');
const { BREAK_ACTIVITIES, chooseBreakActivity } = require('../study-together/breaks/activities.ts');
const typing = require('../../assets/animations/study-together-lottie/lottie/typing.json');
function validate(data) {
 const ids = new Set(data.layers.map(layer => layer.ind));
 const assets = new Set(data.assets.map(asset => asset.id));
 assert.equal(ids.size,data.layers.length);
 for(const layer of data.layers){
  if(layer.parent!==undefined)assert.ok(ids.has(layer.parent),'connected parent');
  if(layer.refId)assert.ok(assets.has(layer.refId),'resolved image');
  assert.ok(layer.ip>=0&&layer.op<=data.op&&layer.op>layer.ip);
 }
}

test('greetings reuse cute seated sofa artwork, never the upright puppet',()=>{
 const approved=new Map(typing.assets.map(asset=>[asset.id,asset.p]));
 for(const action of ['idle','wave','celebrate','shiver','walk','look','stretch','react','blink','smile','wake','yawn']){
  const data=createPipAnimation(action);
  for(const art of data.assets)assert.equal(art.p,approved.get(art.id),action+' uses existing sofa art');
  assert.ok(!data.layers.some(layer=>['leftFoot','rightFoot','leftArm','rightArm','body'].includes(layer.nm)));
  validate(data);
 }
});

test('legacy standing/walk requests safely resolve to the same stationary seated pose',()=>{
 const idle=createPipAnimation('idle');
 const walking=createPipAnimation('walk',{}, {pose:'standing'});
 assert.deepEqual(walking.layers,idle.layers);
 assert.deepEqual(walking.assets,idle.assets);
 for(const layer of walking.layers){assert.equal(layer.ks.p.a,0);assert.equal(layer.ks.r.a,0);}
});

test('saved outfits remain attached to seated artwork',()=>{
 for(const product of WARDROBE_CATALOG_DATA.filter(product=>product.available!==false)){
  const data=createPipAnimation('wave',{...product.parts,skin:product.skin});validate(data);
  if(product.parts.head)assert.ok(data.layers.some(layer=>layer.cl==='pip-equipment'));
 }
});

test('Walk cannot be offered manually or selected as an ambient break',()=>{
 assert.ok(!BREAK_ACTIVITIES.some(activity=>activity.id==='walk'));
 for(let i=0;i<100;i++)assert.notEqual(chooseBreakActivity(null,true,()=>i/100),'walk');
});

test('scene compositions contain no walking layers or foot travel shadows',()=>{
 for(const name of ['breaks','hatch','enter','coffee']){
  const data=withPipArtwork(require('../../assets/animations/pip-original/scenes/'+name+'.json'));
  assert.ok(!data.assets.some(asset=>/^walk[1-4]$/.test(asset.id)));
  const ids=new Set(data.assets.map(asset=>asset.id));
  for(const layer of data.layers){assert.ok(!/^walk[1-4]$/.test(layer.refId??''));assert.notEqual(layer.nm,'Pip floor shadow');}
  for(const asset of data.assets)for(const layer of asset.layers??[])if(layer.refId)assert.ok(ids.has(layer.refId));
 }
});

test('coffee starts in the seated sip sequence and still completes normally',()=>{
 const data=require('../../assets/animations/pip-original/scenes/coffee.json');
 assert.equal(data.op,93);
 const first=data.layers.find(layer=>layer.ip===0&&layer.refId==='asset_000');
 assert.ok(first);assert.deepEqual(first.ks.o,{a:0,k:100},'Pip stays visible when the sip starts');
 assert.ok(data.layers.some(layer=>layer.refId==='drink-sip'));
 assert.ok(!data.layers.some(layer=>['reach','carry','parked-laptop'].includes(layer.refId)));
});

test('regenerated greeting cels never stack multiple faces at once',()=>{
 const scene=withPipArtwork(require('../../assets/animations/pip-original/scenes/name.json'));
 const actor=scene.assets.find(asset=>asset.id==='joy');
 for(const frame of [0,10,45,90,149,scene.op-1]){
  const faces=actor.layers.filter(layer=>layer.ty===2&&layer.ip<=frame&&layer.op>frame);
  assert.ok(faces.length<=1,'one visible cel at frame '+frame);
 }
});
