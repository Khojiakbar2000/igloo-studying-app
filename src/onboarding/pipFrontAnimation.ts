import type { AnimationObject } from 'lottie-react-native';

const art: Record<string, any> = require('../../assets/animations/pip-original/onboarding/art.json');
export type FrontPipAction = 'idle' | 'wave' | 'celebrate' | 'look';
const fixed = (k: unknown) => ({ a: 0, k });
const track = (keys: Array<[number, number | number[]]>) => ({ a: 1, k: keys.map(([t, value]) => ({ t, s: Array.isArray(value) ? value : [value], o: { x: .3, y: 0 }, i: { x: .65, y: 1 } })) });

/** Shared front view for onboarding, You, and wardrobe. Feet share an anchor across every painted pose. */
export function createFrontPipAnimation(action: FrontPipAction = 'idle', frames = 150): AnimationObject {
  const exposure: Array<[string, number, number]> = action === 'wave'
    ? [['neutral',0,.08],['wave',.08,.48],['neutral',.48,1]]
    : action === 'celebrate' ? [['neutral',0,.1],['happy',.1,.58],['neutral',.58,1]]
    : [['neutral',0,.62],['blink',.62,.66],['neutral',.66,1]];
  const used = new Set(exposure.map(([pose]) => pose));
  const layers: any[] = exposure.map(([pose,from,to],index) => ({ ty: 2, ddd: 0, ind: index + 1, nm: 'Front-facing Pip · '+pose, refId: art[pose].id,
    ip: from*frames, op: to*frames, st: 0, sr: 1, parent: 1000,
    ks: { a: fixed([215,270.5,0]), p: fixed([215,270.5,0]), s: fixed([100,100,100]), r: fixed(0), o: fixed(100) },
  }));
  layers.push({ty:3,ddd:0,ind:1000,nm:'Front pose anchored at feet',ip:0,op:frames,st:0,sr:1,
    ks:{a:fixed([215,541,0]),p:fixed([215,541,0]),s:track([[0,[100,100,100]],[frames*.45,[100.2,100.4,100]],[frames,[100,100,100]]]),r:action==='look'?track([[0,0],[frames*.2,-1.8],[frames*.5,-1.8],[frames*.75,0],[frames,0]]):fixed(0),o:fixed(100)}});
  return {v:'5.7.0',fr:30,ip:0,op:frames,w:430,h:541,nm:'Pip front view · '+action,assets:[...used].map(pose=>art[pose]),layers} as AnimationObject;
}

/** Keep authored props/timing; swap only the onboarding actor's composition. */
export function withFrontPipArtwork(source: AnimationObject): AnimationObject {
  const data = JSON.parse(JSON.stringify(source));
  const roles: Record<string, FrontPipAction> = { wave:'wave', baby:'wave', joy:'celebrate', heart:'celebrate' };
  const shared = new Map<string, any>();
  data.assets = (data.assets ?? []).map((asset: any) => {
    const role = roles[asset.id];
    if (!role || !asset.layers) return asset;
    const animation = createFrontPipAnimation(role, data.op) as any;
    for (const item of animation.assets) shared.set(item.id,item);
    const scale = Math.min(asset.w/430,asset.h/541);
    for (const layer of animation.layers) if (layer.parent === undefined) layer.parent=2000;
    animation.layers.push({ty:3,ddd:0,ind:2000,nm:'Front-facing scene fit',ip:0,op:data.op,st:0,sr:1,
      ks:{a:fixed([215,541,0]),p:fixed([asset.w/2,asset.h,0]),s:fixed([scale*100,scale*100,100]),r:fixed(0),o:fixed(100)}});
    return {id:asset.id,w:asset.w,h:asset.h,layers:animation.layers};
  });
  for(const item of shared.values()) if(!data.assets.some((asset:any)=>asset.id===item.id)) data.assets.push(item);
  return data;
}
