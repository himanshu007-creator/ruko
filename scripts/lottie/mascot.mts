// "Ruko", the mascot: a round, friendly shield with big eyes and an antenna light.
// One file, five named states (Lottie markers). Each state starts and ends on the same
// pose, so it loops seamlessly and the player can jump between states at any time.
//
//   idle 0–90 · listening 90–180 · thinking 180–270 · alert 270–330 · happy 330–420

import { animation, ellipse, fill, group, layer, path, rect, resetLayers, stroke, type Key } from "./lib.mts";

const TOTAL = 420;
const C = {
  coral: "#F2545B",
  rim: "#C93A44",
  cream: "#FFF4EC",
  ink: "#1C1830",
  cheek: "#FF8FA3",
  amber: "#FFC24B",
  lilac: "#8B7CF6",
  white: "#FFFFFF",
};

/** Visible only inside [from, to): opacity hold keys. */
const only = (from: number, to: number): Key[] => [
  [0, from === 0 ? 100 : 0, "hold"],
  ...(from === 0 ? [] : ([[from, 100, "hold"]] as Key[])),
  [to, 0, "hold"],
  [TOTAL, 0],
];
const except = (from: number, to: number): Key[] => [[0, 100, "hold"], [from, 0, "hold"], [to, 100, "hold"], [TOTAL, 100]];

// Shield outline, centred on (0, 0): flat-ish top, round shoulders, soft point at the bottom.
const SHIELD = [
  [0, -122, -50, 0, 50, 0],
  [108, -100, -30, -14, 6, 30],
  [98, 38, 6, -52, -16, 50],
  [0, 126, 54, -14, -54, -14],
  [-98, 38, 16, 50, -6, -52],
  [-108, -100, -6, 30, 30, -14],
];

function eye(x: number) {
  return group("eye", [group("shine", [ellipse(10, 10, 6, -9), fill(C.white)]), ellipse(30, 38), fill(C.ink)], { p: [x, 0] });
}

function happyEye(x: number) {
  return group("happy-eye", [path([[-14, 6, 0, 0, 4, -14], [14, 6, -4, -14, 0, 0]], false), stroke(C.ink, 7)], { p: [x, -12] });
}

function body() {
  const blink = (at: number): Key[] => [[at, [100, 100]], [at + 3, [100, 8]], [at + 6, [100, 100]]];
  const eyesScale: Key[] = [
    [0, [100, 100]], ...blink(38), [90, [100, 100]],
    ...blink(150), [180, [100, 100]],
    [270, [100, 100], "out"], [278, [122, 122]], [322, [122, 122]], [330, [100, 100]],
    [TOTAL, [100, 100]],
  ];
  const eyesPos: Key[] = [
    [0, [0, -12]], [90, [0, -12]],
    [100, [7, -16]], [170, [7, -16]], [180, [0, -12]],
    [198, [-11, -14]], [222, [11, -14]], [246, [-11, -14]], [270, [0, -12]],
    [TOTAL, [0, -12]],
  ];
  const smileScale: Key[] = [[0, [100, 100]], [330, [100, 100], "spring"], [342, [145, 145]], [408, [145, 145]], [TOTAL, [100, 100]]];
  const bulb: Key[] = [
    [0, [100, 100]], [90, [100, 100]],
    [100, [130, 130]], [112, [100, 100]], [124, [130, 130]], [136, [100, 100]], [148, [130, 130]], [160, [100, 100]], [180, [100, 100]],
    [270, [100, 100]], [276, [140, 140]], [282, [100, 100]], [288, [140, 140]], [294, [100, 100]], [TOTAL, [100, 100]],
  ];

  return [
    group("eyes", [eye(-40), eye(40)], { a: [0, -12], p: eyesPos, s: eyesScale, o: except(330, TOTAL) }),
    group("happy-eyes", [happyEye(-40), happyEye(40)], { o: only(330, TOTAL) }),
    group("smile", [path([[-15, 20, 0, 0, 5, 11], [15, 20, -5, 11, 0, 0]], false), stroke(C.ink, 6)], {
      a: [0, 24],
      p: [0, 24],
      s: smileScale,
      o: except(270, 330),
    }),
    group("o-mouth", [ellipse(16, 20, 0, 30), fill(C.ink)], { o: only(270, 330) }),
    group("cheeks", [ellipse(26, 15, -68, 20), ellipse(26, 15, 68, 20), fill(C.cheek, [[0, 70], [330, 70], [342, 100], [408, 100], [TOTAL, 70]])]),
    group("face", [rect(176, 122, 60, 0, -4), fill(C.cream)]),
    group("shine", [ellipse(34, 16), fill(C.white, 45)], { p: [-64, -88], r: -32 }),
    group("bulb", [ellipse(24, 24, 0, -152), fill(C.amber)], { a: [0, -152], p: [0, -152], s: bulb }),
    group("stalk", [rect(7, 24, 3.5, 0, -132), fill(C.rim)]),
    group("shield", [path(SHIELD), fill(C.coral)]),
    group("rim", [path(SHIELD), fill(C.rim)], { p: [0, 7] }),
  ];
}

/** One arc of a sound wave, opening to the right, radius r. */
function arc(r: number) {
  const c = 0.766 * r;
  const s = 0.643 * r;
  const t = 0.3 * r;
  return path([[c, -s, 0, 0, 0.55 * t, 0.65 * t], [r, 0, 0, -t, 0, t], [c, s, 0.55 * t, -0.65 * t, 0, 0]], false);
}

function waves(side: 1 | -1) {
  const pulse = (k: number): Key[] => {
    const out: Key[] = [[0, 0, "hold"], [90, 0]];
    for (const start of [90, 135]) {
      out.push([start + k * 8, 0], [start + k * 8 + 10, 100], [start + k * 8 + 30, 0]);
    }
    out.push([180, 0, "hold"], [TOTAL, 0]);
    return out;
  };
  return layer(
    `waves-${side}`,
    [0, 1, 2].map((k) => group(`wave-${k}`, [arc(22 + k * 18), stroke(C.lilac, 7, pulse(k))])),
    { p: [200 + side * 118, 190], s: [side * 100, 100] },
    TOTAL,
  );
}

function thinkingDots() {
  return layer(
    "dots",
    [0, 1, 2].map((k) =>
      group(`dot-${k}`, [ellipse(14, 14), fill(C.lilac)], {
        p: [k * 24, 0],
        a: [0, 0],
        s: [
          [0, [0, 0], "hold"], [180, [0, 0]],
          [186 + k * 8, [115, 115]], [196 + k * 8, [100, 100]],
          [250, [100, 100]], [262, [0, 0], "hold"], [TOTAL, [0, 0]],
        ],
      }),
    ),
    { p: [262, 58] },
    TOTAL,
  );
}

function exclamation() {
  return layer(
    "alert",
    [
      group("mark", [rect(8, 22, 4, 0, -6), ellipse(9, 9, 0, 14), fill(C.ink)]),
      group("bubble", [ellipse(50, 50), fill(C.amber)]),
    ],
    {
      p: [316, 76],
      s: [[0, [0, 0], "hold"], [270, [0, 0], "spring"], [282, [100, 100]], [322, [100, 100], "in"], [329, [0, 0], "hold"], [TOTAL, [0, 0]]],
      r: [[0, 0], [282, 0], [288, 12], [294, -10], [300, 0], [TOTAL, 0]],
    },
    TOTAL,
  );
}

function sparkle(x: number, y: number, size: number, delay: number, color: string) {
  const star = path([
    [0, -size, 0, 0, 0, 0],
    [size * 0.25, -size * 0.25, 0, 0, 0, 0],
    [size, 0, 0, 0, 0, 0],
    [size * 0.25, size * 0.25, 0, 0, 0, 0],
    [0, size, 0, 0, 0, 0],
    [-size * 0.25, size * 0.25, 0, 0, 0, 0],
    [-size, 0, 0, 0, 0, 0],
    [-size * 0.25, -size * 0.25, 0, 0, 0, 0],
  ]);
  const t = 330 + delay;
  return layer(
    "sparkle",
    [group("star", [star, fill(color)])],
    {
      p: [x, y],
      s: [[0, [0, 0], "hold"], [t, [0, 0], "spring"], [t + 12, [100, 100]], [t + 40, [100, 100], "in"], [t + 52, [0, 0], "hold"], [TOTAL, [0, 0]]],
      r: [[0, 0], [t, 0], [t + 52, 90], [TOTAL, 90]],
    },
    TOTAL,
  );
}

export function mascot() {
  resetLayers();
  const bodyLayer = layer(
    "body",
    body(),
    {
      a: [0, 126],
      p: [
        [0, [200, 336]], [45, [200, 331]], [90, [200, 336]],
        [180, [200, 336]], [270, [200, 336]], [330, [200, 336]],
        [340, [200, 336], "out"], [354, [200, 304], "in"], [366, [200, 336]],
        [TOTAL, [200, 336]],
      ],
      s: [
        [0, [100, 100]], [45, [101.5, 103]], [90, [100, 100]],
        [180, [100, 100]], [225, [103, 97.5]], [270, [100, 100]],
        [276, [108, 94]], [284, [96, 106]], [294, [100, 100]], [330, [100, 100]],
        [340, [110, 90]], [352, [94, 108]], [366, [106, 94]], [376, [100, 100]],
        [TOTAL, [100, 100]],
      ],
      r: [
        [0, 0], [90, 0], [104, -7], [166, -7], [180, 0],
        [200, 3], [240, -3], [270, 0],
        [274, -7], [278, 7], [282, -6], [286, 6], [290, -3], [294, 0],
        [TOTAL, 0],
      ],
    },
    TOTAL,
  );
  const shadow = layer(
    "shadow",
    [group("shadow", [ellipse(176, 26), fill(C.ink, 14)])],
    { p: [200, 346], s: [[0, [100, 100]], [340, [100, 100]], [354, [72, 72]], [366, [100, 100]], [TOTAL, [100, 100]]] },
    TOTAL,
  );
  return animation({
    nm: "ruko-mascot",
    w: 400,
    h: 400,
    op: TOTAL,
    layers: [
      exclamation(),
      thinkingDots(),
      sparkle(84, 112, 16, 0, C.amber),
      sparkle(324, 96, 12, 6, C.lilac),
      sparkle(338, 232, 14, 12, C.amber),
      sparkle(62, 236, 11, 18, C.lilac),
      waves(1),
      waves(-1),
      bodyLayer,
      shadow,
    ],
    markers: [
      { name: "idle", from: 0, to: 90 },
      { name: "listening", from: 90, to: 180 },
      { name: "thinking", from: 180, to: 270 },
      { name: "alert", from: 270, to: 330 },
      { name: "happy", from: 330, to: TOTAL },
    ],
  });
}
