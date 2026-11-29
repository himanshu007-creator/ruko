// A tiny Lottie (bodymovin 5.x) builder. Just enough to draw Ruko's mascot and small
// UI animations as code: shape layers, groups, ellipses, rects, paths, fills, strokes,
// trim paths, keyframes and markers. Output is plain Lottie JSON for any player.

export type Vec = number[];
type Ease = "inOut" | "out" | "in" | "linear" | "hold" | "spring";

export type Key = [frame: number, value: number | Vec, ease?: Ease];

const EASES: Record<Exclude<Ease, "hold">, { o: { x: number[]; y: number[] }; i: { x: number[]; y: number[] } }> = {
  inOut: { o: { x: [0.42], y: [0] }, i: { x: [0.58], y: [1] } },
  out: { o: { x: [0.16], y: [1] }, i: { x: [0.3], y: [1] } },
  in: { o: { x: [0.5], y: [0] }, i: { x: [0.75], y: [0] } },
  linear: { o: { x: [0], y: [0] }, i: { x: [1], y: [1] } },
  // Overshoot: the value passes the target a little and settles.
  spring: { o: { x: [0.2], y: [0] }, i: { x: [0.3], y: [1.35] } },
};

const arr = (v: number | Vec) => (Array.isArray(v) ? v : [v]);

/** A static or animated property. Keys are [frame, value, easeToNext]. */
export function prop(v: number | Vec | Key[]) {
  if (Array.isArray(v) && Array.isArray(v[0])) {
    const keys = (v as Key[]).slice().sort((a, b) => a[0] - b[0]);
    return {
      a: 1,
      k: keys.map(([t, s, ease = "inOut"], idx) => {
        if (idx === keys.length - 1) return { t, s: arr(s) };
        if (ease === "hold") return { t, s: arr(s), h: 1 };
        return { t, s: arr(s), ...EASES[ease] };
      }),
    };
  }
  return { a: 0, k: v as number | Vec };
}

export const hex = (h: string, alpha = 1): Vec => {
  const n = parseInt(h.replace("#", ""), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, alpha];
};

export interface Tr {
  p?: number | Vec | Key[];
  a?: number | Vec | Key[];
  s?: number | Vec | Key[];
  r?: number | Vec | Key[];
  o?: number | Vec | Key[];
}

function trItem(t: Tr = {}) {
  return {
    ty: "tr",
    p: prop(t.p ?? [0, 0]),
    a: prop(t.a ?? [0, 0]),
    s: prop(t.s ?? [100, 100]),
    r: prop(t.r ?? 0),
    o: prop(t.o ?? 100),
    sk: { a: 0, k: 0 },
    sa: { a: 0, k: 0 },
  };
}

export const group = (nm: string, items: object[], t: Tr = {}) => ({ ty: "gr", nm, it: [...items, trItem(t)] });
export const ellipse = (w: number, h: number, x = 0, y = 0) => ({ ty: "el", d: 1, s: prop([w, h]), p: prop([x, y]) });
export const rect = (w: number, h: number, r: number, x = 0, y = 0) => ({ ty: "rc", d: 1, s: prop([w, h]), p: prop([x, y]), r: prop(r) });
export const fill = (color: string, opacity: number | Key[] = 100) => ({ ty: "fl", c: prop(hex(color)), o: prop(opacity), r: 1 });
export const stroke = (color: string, width: number, opacity: number | Key[] = 100) => ({
  ty: "st",
  c: prop(hex(color)),
  o: prop(opacity),
  w: prop(width),
  lc: 2,
  lj: 2,
  ml: 4,
});
export const trim = (start: number | Key[], end: number | Key[]) => ({ ty: "tm", s: prop(start), e: prop(end), o: prop(0), m: 1 });

/** A bezier path. Points are [x, y, inX, inY, outX, outY] (tangents relative to the point). */
export function path(points: number[][], closed = true) {
  return {
    ty: "sh",
    d: 1,
    ks: prop({
      c: closed,
      v: points.map((p) => [p[0], p[1]]),
      i: points.map((p) => [p[2] ?? 0, p[3] ?? 0]),
      o: points.map((p) => [p[4] ?? 0, p[5] ?? 0]),
    } as unknown as Vec),
  };
}

let layerIndex = 0;
export function layer(nm: string, shapes: object[], t: Tr & { parent?: number } = {}, total = 0) {
  layerIndex += 1;
  const p = t.p ?? [0, 0];
  return {
    ddd: 0,
    ind: layerIndex,
    ty: 4,
    nm,
    sr: 1,
    ...(t.parent ? { parent: t.parent } : {}),
    ks: {
      o: prop(t.o ?? 100),
      r: prop(t.r ?? 0),
      p: prop(withZ(p)),
      a: prop(withZ(t.a ?? [0, 0])),
      s: prop(withZ(t.s ?? [100, 100])),
    },
    ao: 0,
    shapes,
    ip: 0,
    op: total,
    st: 0,
    bm: 0,
  };
}

/** Layer transforms are 3D in Lottie: add z = 0 (or 100 for scale) to static and keyed values. */
function withZ(v: number | Vec | Key[]): number | Vec | Key[] {
  if (Array.isArray(v) && Array.isArray(v[0])) {
    return (v as Key[]).map(([f, val, e]) => [f, Array.isArray(val) && val.length === 2 ? [...val, 0] : val, e] as Key);
  }
  return Array.isArray(v) && v.length === 2 ? [...(v as Vec), 0] : v;
}

export function resetLayers() {
  layerIndex = 0;
}

export function animation(opts: {
  nm: string;
  w: number;
  h: number;
  fr?: number;
  op: number;
  layers: object[];
  markers?: { name: string; from: number; to: number }[];
}) {
  return {
    v: "5.7.4",
    fr: opts.fr ?? 30,
    ip: 0,
    op: opts.op,
    w: opts.w,
    h: opts.h,
    nm: opts.nm,
    ddd: 0,
    assets: [],
    layers: opts.layers,
    markers: (opts.markers ?? []).map((m) => ({ tm: m.from, cm: m.name, dr: m.to - m.from })),
  };
}

/** Repeat a keyframe pattern every `period` frames inside [from, to). */
export function repeat(from: number, to: number, period: number, pattern: (start: number) => Key[]): Key[] {
  const out: Key[] = [];
  for (let s = from; s + period <= to; s += period) out.push(...pattern(s));
  return out;
}
