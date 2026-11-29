import type { AnimationObject } from 'lottie-react-native';

// Small vector burst, shared across rooms. No raster frames, physics loop or new dependency.
const colors = [[.31, .65, .61, 1], [.94, .72, .35, 1], [.88, .56, .48, 1], [.66, .62, .78, 1]];
const ease = { i: { x: .65, y: 1 }, o: { x: .2, y: 0 } };
export const pipConfetti = {
  v: '5.7.4', fr: 30, ip: 0, op: 56, w: 400, h: 440, nm: 'Pip celebration', ddd: 0, assets: [],
  layers: Array.from({ length: 24 }, (_, index) => {
    const side = index % 2 ? 1 : -1;
    const spread = 40 + (index * 37 % 135);
    const delay = index % 5;
    return {
      ddd: 0, ind: index + 1, ty: 4, nm: `Paper ${index + 1}`, sr: 1, ip: 0, op: 56, st: 0, bm: 0,
      ks: {
        a: { a: 0, k: [0, 0, 0] }, s: { a: 0, k: [100, 100, 100] },
        p: { a: 1, k: [
          { t: delay, s: [200 + side * 22, 185, 0], ...ease },
          { t: 14 + delay, s: [200 + side * spread * .7, 25 + index * 13 % 70, 0], ...ease },
          { t: 55, s: [200 + side * spread, 345 + index * 7 % 55, 0] },
        ] },
        r: { a: 1, k: [{ t: 0, s: [index * 31], ...ease }, { t: 55, s: [index * 31 + side * 390] }] },
        o: { a: 1, k: [
          { t: 0, s: [0], ...ease }, { t: delay + 2, s: [100], ...ease },
          { t: 38, s: [100], ...ease }, { t: 55, s: [0] },
        ] },
      },
      shapes: [
        { ty: 'rc', d: 1, s: { a: 0, k: [index % 3 === 0 ? 8 : 5, 11] }, p: { a: 0, k: [0, 0] }, r: { a: 0, k: 1.5 }, nm: 'Paper' },
        { ty: 'fl', c: { a: 0, k: colors[index % colors.length] }, o: { a: 0, k: 100 }, r: 1, bm: 0, nm: 'Color' },
      ],
    };
  }),
} as unknown as AnimationObject;
