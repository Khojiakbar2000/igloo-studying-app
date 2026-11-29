import type { AnimationObject } from 'lottie-react-native';
import type { WardrobeLayout } from '../home/state';
import { fitStudy } from '../wardrobe/lottieEquipment';

/** Pip stays compact and seated, using the original sofa performances.
 * 'standing' and 'walk' remain compatibility inputs, never upright/locomotion rigs. */
const typing: AnimationObject = require('../../assets/animations/study-together-lottie/lottie/typing.json');
const { segments } = require('../../assets/animations/study-together-lottie/lottie/typing.segments.json');
const artwork: Record<string, any> = require('../../assets/animations/pip-original/art.json');
export type PipPose = 'standing' | 'sitting' | 'sleeping';
export type PipProp = 'none' | 'laptop' | 'book' | 'notebook' | 'tablet' | 'cup';
export type PipMotion = 'idle' | 'study' | 'wave' | 'celebrate' | 'shiver' | 'sleep' | 'yawn' | 'stretch' | 'look' | 'blink' | 'smile' | 'walk' | 'sit' | 'wake' | 'react' | 'carry';
export const fixed = (k: unknown) => ({ a: 0, k });
export function animated(keys: Array<[number, number | number[]]>) {
  return { a: 1, k: keys.map(([t,value]) => ({t,s:Array.isArray(value)?value:[value],o:{x:.42,y:0},i:{x:.58,y:1}})) };
}
function shiftKeys(value: any, start: number, factor: number) {
  if(!value || typeof value!=='object')return;
  if(value.a===1&&Array.isArray(value.k))for(const key of value.k)if(typeof key.t==='number')key.t=(key.t-start)*factor;
  for(const nested of Object.values(value))if(nested&&typeof nested==='object')shiftKeys(nested,start,factor);
}

export function createPipAnimation(action: PipMotion = 'idle', outfit: WardrobeLayout = {}, options: {
  pose?: PipPose; prop?: PipProp; frames?: number; width?: number; height?: number; frame?: number;
} = {}): AnimationObject {
  const {pose='sitting',frames=150,width=430,height=541}=options;
  if(pose==='sleeping'){
    const art=artwork.nap;
    const size=Math.min(width/art.w,height/art.h);
    return {v:'5.7.0',fr:30,ip:0,op:frames,w:width,h:height,nm:'Cozy sofa Pip · sleeping',assets:[art],layers:[{
      ty:2,ddd:0,ind:1,nm:'Pip under a blanket',refId:'nap',ip:0,op:frames,st:0,sr:1,
      ks:{a:fixed([art.w/2,art.h]),p:fixed([width/2,height*.97]),s:fixed([100*size,100*size]),r:fixed(0),o:fixed(100)},
    }]} as unknown as AnimationObject;
  }
  const ranges: Partial<Record<PipMotion, readonly [number,number]>> = {
    study:segments.study,wave:segments.actions.wave,celebrate:segments.actions.celebrate,
    stretch:segments.actions.stretch,yawn:segments.actions.yawn,look:segments.reactions.look,
    react:segments.reactions.look,blink:segments.reactions.blink,smile:segments.reactions.smile,
    wake:segments.wake,carry:segments.actions.drink,sleep:segments.actions.break,
  };
  const idle=action==='idle'||action==='walk'||action==='sit'||action==='shiver';
  let layers:any[];
  if(idle){
    // Long open-eyed hold, a brief authored smile, then a quiet return. No new
    // anatomy, leg shapes or independent body deformation is introduced.
    const neutral=typing.layers.find((layer:any)=>layer.refId==='asset_000')!;
    const smile=typing.layers.find((layer:any)=>layer.refId==='pip_reaction_smile')!;
    layers=[[neutral,0,.72],[smile,.72,.88],[neutral,.88,1]].map(([source,from,to]:any[],index)=>({
      ...JSON.parse(JSON.stringify(source)),ind:index+1,ip:from*frames,op:to*frames,st:0,
    }));
  }else{
    const [start,end]=ranges[action]??segments.reactions.smile;
    const factor=frames/(end-start);
    layers=typing.layers.filter(layer=>layer.ip<end&&layer.op>start).map(layer=>{
      const copy=JSON.parse(JSON.stringify(layer));
      copy.ip=Math.max(0,copy.ip-start)*factor;copy.op=Math.min(end-start,copy.op-start)*factor;copy.st=0;
      shiftKeys(copy.ks,start,factor);
      return copy;
    });
  }
  if(options.frame!==undefined){
    const at=Math.max(0,Math.min(frames-1,options.frame));
    layers=layers.filter(layer=>layer.ip<=at&&layer.op>at).map(layer=>({...layer,ip:0,op:frames}));
  }
  const used=new Set(layers.map(layer=>layer.refId));
  const source={...typing,w:width,h:height,ip:0,op:frames,nm:'Cozy sofa Pip · '+action,assets:typing.assets!.filter(asset=>used.has(asset.id)),layers};
  const fitted=fitStudy(source as AnimationObject,outfit) as any;
  if(width!==430||height!==541){
    const id=2000,scale=Math.min(width/430,height/541);
    for(const layer of fitted.layers)if(layer.parent===undefined)layer.parent=id;
    fitted.layers.push({ty:3,ddd:0,ind:id,nm:'Seated Pip framing',ip:0,op:frames,st:0,sr:1,
      ks:{a:fixed([215,541]),p:fixed([width/2,height]),s:fixed([100*scale,100*scale]),r:fixed(0),o:fixed(100)}});
  }
  return fitted;
}

/** Generated scenes store references only; the existing artwork is shared. */
export function withPipArtwork<T extends AnimationObject>(source:T):T{
  const assets=[...(source.assets??[])],ids=new Set(assets.map(asset=>asset.id)),needed=new Set<string>();
  const scan=(layers:any[])=>{for(const layer of layers)if(layer.refId)needed.add(layer.refId);};
  scan(source.layers);for(const asset of assets)if('layers'in asset)scan(asset.layers as any[]);
  for(const art of [...Object.values(artwork),...(typing.assets??[])])if(needed.has(art.id)&&!ids.has(art.id)){assets.push(art as any);ids.add(art.id);}
  return {...source,assets};
}
