// Small UI animations: hold music, "alert sent", and the Golden Hour heartbeat.

import { animation, ellipse, fill, group, layer, path, rect, resetLayers, stroke, trim, type Key } from "./lib.mts";

/** Three music notes float up and fade, one after another. Loops every 90 frames. */
export function holdMusic() {
  resetLayers();
  const TOTAL = 90;
  const note = (k: number) => {
    const t0 = k * 30;
    const wrap = (f: number) => f % TOTAL;
    const keys = (from: number[], to: number[]): Key[] => {
      // Each note rises for 60 frames starting at t0 (wrapping around the loop).
      const a = wrap(t0);
      const b = a + 60;
      if (b <= TOTAL) return [[0, from, "hold"], [a, from, "linear"], [b, to, "hold"], [TOTAL, from]];
      const mid = TOTAL - a;
      const lerp = from.map((v, i) => v + ((to[i] - v) * mid) / 60);
      return [[0, lerp, "linear"], [b - TOTAL, to, "hold"], [a, from, "linear"], [TOTAL, lerp]];
    };
    const x = 30 + k * 34;
    return layer(
      `note-${k}`,
      [
        group("note", [
          group("flag", [path([[9, -26, 0, 0, 10, 4], [16, -12, 2, -6, 0, 0]], false), stroke("#FFFFFF", 4)]),
          group("stem", [rect(4, 28, 2, 7, -12), fill("#FFFFFF")]),
          group("head", [ellipse(16, 12), fill("#FFFFFF")], { r: -20 }),
        ]),
      ],
      {
        p: keys([x, 64], [x + 10, 18]),
        o: keys([0], [0]).map(([f, v, e]) => [f, v, e] as Key),
        s: [[0, [90, 90]], [TOTAL, [90, 90]]],
      },
      TOTAL,
    );
  };
  const layers = [0, 1, 2].map(note).map((l, k) => {
    // Opacity: fade in for 12 frames, out over the last 20.
    const a = k * 30;
    const keys: Key[] =
      a + 60 <= TOTAL
        ? [[0, 0, "hold"], [a, 0], [a + 12, 100], [a + 40, 100], [a + 60, 0, "hold"], [TOTAL, 0]]
        : [[0, 100], [a + 60 - TOTAL - 20, 100], [a + 60 - TOTAL, 0, "hold"], [a, 0], [a + 12, 100], [TOTAL, 100]];
    (l.ks as Record<string, unknown>).o = { a: 1, k: keys.map(([t, s, e], i) => (i === keys.length - 1 ? { t, s: [s] } : e === "hold" ? { t, s: [s], h: 1 } : { t, s: [s], o: { x: [0.42], y: [0] }, i: { x: [0.58], y: [1] } })) };
    return l;
  });
  return animation({ nm: "hold-music", w: 140, h: 80, op: TOTAL, layers });
}

/** A paper plane flies in, then a circle and a tick draw themselves. Plays once (60 frames). */
export function sent(color = "#6E56CF") {
  resetLayers();
  const TOTAL = 60;
  const plane = layer(
    "plane",
    [group("plane", [path([[-22, 4], [24, -18], [8, 20], [0, 8]]), fill(color)])],
    {
      p: [[0, [10, 110], "out"], [22, [60, 60], "in"], [28, [70, 52]], [TOTAL, [70, 52]]],
      s: [[0, [80, 80]], [20, [100, 100]], [28, [0, 0], "hold"], [TOTAL, [0, 0]]],
      r: [[0, -20], [22, 0], [TOTAL, 0]],
    },
    TOTAL,
  );
  const ring = layer(
    "ring",
    [group("ring", [ellipse(76, 76), stroke(color, 7), trim(0, [[0, 0, "hold"], [22, 0, "out"], [40, 100], [TOTAL, 100]])])],
    { p: [60, 60], r: -90 },
    TOTAL,
  );
  const tick = layer(
    "tick",
    [group("tick", [path([[-16, 0], [-4, 12], [18, -12]], false), stroke(color, 8), trim(0, [[0, 0, "hold"], [32, 0, "out"], [48, 100], [TOTAL, 100]])])],
    { p: [60, 62], s: [[0, [100, 100]], [46, [100, 100], "spring"], [52, [115, 115]], [58, [100, 100]], [TOTAL, [100, 100]]] },
    TOTAL,
  );
  return animation({ nm: "sent", w: 120, h: 120, op: TOTAL, layers: [tick, ring, plane] });
}

/** A heart beats twice and a soft ring ripples out. Calm, not alarming. Loops (60 frames). */
export function heartbeat(color = "#F2545B") {
  resetLayers();
  const TOTAL = 60;
  const heart = layer(
    "heart",
    [
      group("heart", [
        group("lobe-l", [ellipse(40, 40, -14.1, -6.1)]),
        group("lobe-r", [ellipse(40, 40, 14.1, -6.1)]),
        group("tip", [rect(40, 40, 4)], { p: [0, 8], r: 45 }),
        fill(color),
      ]),
    ],
    { p: [80, 82], s: [[0, [100, 100]], [7, [116, 116]], [14, [100, 100]], [21, [110, 110]], [30, [100, 100]], [TOTAL, [100, 100]]] },
    TOTAL,
  );
  const ripple = (delay: number) =>
    layer(
      "ripple",
      [group("ring", [ellipse(70, 70), stroke(color, 4)])],
      {
        p: [80, 80],
        s: [[0, [80, 80], "hold"], [delay, [80, 80], "out"], [delay + 36, [190, 190], "hold"], [TOTAL, [80, 80]]],
        o: [[0, 0, "hold"], [delay, 60, "out"], [delay + 36, 0, "hold"], [TOTAL, 0]],
      },
      TOTAL,
    );
  return animation({ nm: "heartbeat", w: 160, h: 160, op: TOTAL, layers: [heart, ripple(4), ripple(18)] });
}
