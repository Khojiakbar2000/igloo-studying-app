import type { AnimationObject } from 'lottie-react-native';
import type { WardrobeLayout } from '../home/state';
import { createPipAnimation, fixed, type PipMotion } from './pipAnimation';

const roles: Record<string,PipMotion> = {wave:'wave',baby:'wave',joy:'celebrate',heart:'smile','dance-motion':'celebrate',window:'look'};
const isWalk = (id?:string) => /^walk[1-4]$/.test(id??'');

/** Keep authored scenery and interactions, while removing locomotion layers.
 * Adult greetings use the cute seated sofa poses rather than the upright rig. */
export function fitPipPerformance(source: AnimationObject, outfit: WardrobeLayout = {}): AnimationObject {
  const data=JSON.parse(JSON.stringify(source));
  const seat=data.layers.find((layer:any)=>layer.refId==='asset_035');
  if(seat){
    // During old travel intervals Pip simply remains in his sofa seat, so the
    // activity never hides him for several seconds or substitutes sliding.
    for(const layer of data.layers)if(isWalk(layer.refId)){
      layer.nm='Pip waits comfortably in his seat';layer.refId='asset_000';layer.ty=2;
      layer.ks=JSON.parse(JSON.stringify(seat.ks));
    }
  }
  data.layers=data.layers.filter((layer:any)=>!isWalk(layer.refId)&&layer.nm!=='Pip floor shadow');
  const shared=new Map<string,any>();
  const replaced=new Map<string,{w:number;h:number}>();
  data.assets=(data.assets??[]).filter((asset:any)=>!isWalk(asset.id)&&!asset.id.startsWith('dance-image_')).map((asset:any)=>{
    const action=roles[asset.id];if(!action)return asset;
    const w=asset.w??720,h=asset.h??720;
    const animation=createPipAnimation(action,outfit,{frames:150}) as any;
    for(const art of animation.assets)shared.set(art.id,art);
    const scale=Math.min(w/350,h/405);
    const end=animation.op;
    animation.layers=animation.layers.filter((layer:any)=>layer.ip<data.op);
    for(const layer of animation.layers){
      // Preserve each cel's exposure; only the final pose holds. Extending
      // every cel would stack earlier faces over later expressions.
      layer.op=Math.min(data.op,layer.op===end?data.op:layer.op);
      if(layer.parent===undefined)layer.parent=999;
    }
    animation.layers.push({ty:3,ddd:0,ind:999,nm:'Seated Pip scene framing',ip:0,op:data.op,st:0,sr:1,
      ks:{a:fixed([215,541]),p:fixed([w/2,h*.97]),s:fixed([100*scale,100*scale]),r:fixed(0),o:fixed(100)}});
    replaced.set(asset.id,{w,h});return {id:asset.id,w,h,layers:animation.layers};
  });
  for(const layer of data.layers){const bounds=replaced.get(layer.refId);if(bounds){layer.ty=0;layer.w=bounds.w;layer.h=bounds.h;}}
  const ids=new Set(data.assets.map((asset:any)=>asset.id));
  for(const asset of shared.values())if(!ids.has(asset.id)){data.assets.push(asset);ids.add(asset.id);}
  return data;
}

/** Coffee now goes straight to the seated sip. The collection walk and the
 * standing tray/carry poses are removed without changing the order lifecycle. */
export function seatedCoffeePerformance(source: AnimationObject): AnimationObject {
  const data=JSON.parse(JSON.stringify(source));
  const start=164;
  const shift=(value:any)=>{
    if(!value||typeof value!=='object')return;
    if(value.a===1&&Array.isArray(value.k))for(const key of value.k)if(typeof key.t==='number')key.t-=start;
    for(const nested of Object.values(value))if(nested&&typeof nested==='object')shift(nested);
  };
  data.op-=start;data.ip=0;
  data.layers=data.layers.filter((layer:any)=>layer.op>start&&!isWalk(layer.refId)&&!['reach','carry','parked-laptop'].includes(layer.refId)&&layer.nm!=='Pip floor shadow').map((layer:any)=>{
    layer.ip=Math.max(0,layer.ip-start);layer.op-=start;layer.st=0;shift(layer.ks);
    if(layer.refId==='asset_000'&&layer.ip===0)layer.ks.o=fixed(100);
    return layer;
  });
  const used=new Set(data.layers.map((layer:any)=>layer.refId));
  data.assets=data.assets.filter((asset:any)=>used.has(asset.id));
  return data;
}
