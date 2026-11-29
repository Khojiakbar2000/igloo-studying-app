const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),ts=require('typescript');
const file=path.join(__dirname,'pipFrontAnimation.ts'),mod={exports:{}};
const code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
vm.runInThisContext('(function(require,module,exports){'+code+'})', {filename:file})(name=>require(path.resolve(__dirname,name)),mod,mod.exports);
const{createFrontPipAnimation,withFrontPipArtwork}=mod.exports;

test('every front-view performance shows one aligned pose at a time',()=>{
 for(const action of ['idle','wave','celebrate','look']){
  const scene=createFrontPipAnimation(action),poses=scene.layers.filter(l=>l.ty===2);
  for(let frame=0;frame<scene.op;frame+=.5)assert.equal(poses.filter(l=>l.ip<=frame&&l.op>frame).length,1,action+' frame '+frame);
  for(const asset of scene.assets){assert(asset.id.startsWith('onboarding-'));assert.equal(asset.w,430);assert.equal(asset.h,541);}
  assert.equal(poses[0].refId,'onboarding-neutral');assert.equal(poses.at(-1).refId,'onboarding-neutral');
 }
});
test('onboarding actor substitution preserves authored props, timing and source data',()=>{
 const source=require('../../assets/animations/pip-original/scenes/clock.json'),before=JSON.stringify(source),scene=withFrontPipArtwork(source);
 assert.equal(JSON.stringify(source),before);
 assert.equal(scene.op,source.op);assert.deepEqual(scene.layers,source.layers);
 assert.deepEqual(scene.assets.find(a=>a.id==='clock'),source.assets.find(a=>a.id==='clock'));
 const actor=scene.assets.find(a=>a.id==='wave');
 assert(actor.layers.filter(l=>l.ty===2).every(l=>l.refId.startsWith('onboarding-')));
 assert(scene.assets.some(a=>a.id==='onboarding-wave'&&a.p.startsWith('data:image/png;base64,')));
});
test('the four prepared poses keep their foot baseline registered',async()=>{
 const sharp=require('sharp'),baseline=[];
 for(const pose of ['neutral','blink','wave','happy']){
  const{data,info}=await sharp(path.join(__dirname,'../../assets/animations/pip-original/onboarding/'+pose+'.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  let bottom=0;for(let y=0;y<info.height;y++)for(let x=0;x<info.width;x++)if(data[(y*info.width+x)*4+3]>80)bottom=y;
  baseline.push(bottom);
 }
 assert(Math.max(...baseline)-Math.min(...baseline)<=1,baseline.join(','));
});
