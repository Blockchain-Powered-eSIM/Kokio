// Shapes, colours and motion tables for the Kokio loader. Data only.

/** The mascot's colours. */
export const KOKIO_COLORS = { yellow: '#ECBE58', orange: '#E28355', eye: '#FFFFFF' };

// Geometry in a 400 x 420 design box, ground line at y = 390. The pair is centred in the box counting the
// yellow pill's lean: drawn from x 43 to 358.
export const BOX_W = 400;
export const BOX_H = 420;
/** Where the resting pair is drawn inside the box, to line the loader up with the static mascot image. */
export const PAIR_LEFT = 43;
export const PAIR_RIGHT = 358;
export const PAIR_TOP = 80;
export const EYE_R = 13;
export const GROUND_Y = 397;
export const LEAN_DEG = -14;

export type PillDef = {
  x: number;
  y: number;
  w: number;
  h: number;
  eyes: [number, number][];
  color: string;
  shadowX: number;
  shadowRx: number;
};

export const YELLOW: PillDef = {
  x: 100, y: 90, w: 130, h: 300, eyes: [[135, 150], [177, 150]], color: KOKIO_COLORS.yellow, shadowX: 180, shadowRx: 58,
};
export const ORANGE: PillDef = {
  x: 218, y: 80, w: 140, h: 310, eyes: [[253, 142], [297, 142]], color: KOKIO_COLORS.orange, shadowX: 288, shadowRx: 64,
};

/** [progress, value] pairs, read as linear keyframes over one cycle. */
export type Stops = [number, number][];

// Hop loop, 1.4 s.
export const LOOP_MS = 1400;
export const L_HOP: Stops = [[0, 0], [0.1, 0], [0.15, -30.6], [0.2, -52.5], [0.25, -65.6], [0.3, -70], [0.35, -65.6], [0.4, -52.5], [0.45, -30.6], [0.5, 0], [1, 0]];
export const L_SX: Stops = [[0, 1], [0.06, 1.1], [0.14, 0.93], [0.28, 1], [0.46, 0.95], [0.52, 1.14], [0.6, 0.97], [0.68, 1], [1, 1]];
export const L_SY: Stops = [[0, 1], [0.06, 0.88], [0.14, 1.09], [0.28, 1], [0.46, 1.06], [0.52, 0.85], [0.6, 1.03], [0.68, 1], [1, 1]];
export const L_SHS: Stops = [[0, 1], [0.1, 1], [0.3, 0.55], [0.5, 1], [1, 1]];
export const L_SHO: Stops = [[0, 1], [0.1, 1], [0.3, 0.45], [0.5, 1], [1, 1]];
export const L_LOOKX: Stops = [[0, 4], [0.55, 4], [0.78, 6], [1, 4]];
export const L_LOOKY: Stops = [[0, 0], [0.55, 0], [0.78, -6], [1, 0]];

// Blink, 3.6 s. Runs even with reduced motion.
export const BLINK_MS = 3600;
export const BLINK: Stops = [[0, 1], [0.9, 1], [0.93, 0.1], [0.96, 1], [1, 1]];

// Drop-in intro, 2.4 s: o = orange, y = yellow.
export const INTRO_MS = 2400;
export const INTRO: Record<string, Stops> = {
  oHop: [[0, -520], [0.045, -487.5], [0.09, -390], [0.135, -227.5], [0.18, 0], [0.215, -20], [0.25, -26], [0.28, -18], [0.31, 0], [1, 0]],
  oSx: [[0, 0.9], [0.16, 0.9], [0.19, 1.18], [0.25, 0.95], [0.31, 1.06], [0.37, 1], [1, 1]],
  oSy: [[0, 1.12], [0.16, 1.12], [0.19, 0.8], [0.25, 1.05], [0.31, 0.94], [0.37, 1], [1, 1]],
  oRot: [[0, 0], [0.53, 0], [0.57, 3.5], [0.64, -1.2], [0.7, 0], [1, 0]],
  oShS: [[0, 0.15], [0.18, 1.15], [0.31, 1], [1, 1]],
  oShO: [[0, 0], [0.18, 1], [1, 1]],
  oLookX: [[0, 0], [0.3, 0], [0.4, -7], [0.58, -7], [0.8, -4], [1, -4]],
  oLookY: [[0, 0], [0.3, 0], [0.4, -7], [0.58, -2], [0.8, 0], [1, 0]],
  oBlink: [[0, 0.1], [0.2, 0.1], [0.25, 1], [0.84, 1], [0.87, 0.1], [0.9, 1], [1, 1]],
  yHop: [[0, -600], [0.09, -600], [0.14, -562.5], [0.19, -450], [0.24, -262.5], [0.29, 0], [0.32, -15], [0.35, -20], [0.38, -13], [0.4, 0], [1, 0]],
  ySx: [[0, 0.9], [0.27, 0.9], [0.3, 1.18], [0.35, 0.96], [0.4, 1.04], [0.45, 1], [1, 1]],
  ySy: [[0, 1.12], [0.27, 1.12], [0.3, 0.82], [0.35, 1.04], [0.4, 0.96], [0.45, 1], [1, 1]],
  yRot: [[0, 0], [0.44, 0], [0.5, -5], [0.55, -18], [0.62, -12], [0.68, -14.6], [0.73, -14], [1, -14]],
  yShS: [[0, 0.15], [0.09, 0.15], [0.29, 1.15], [0.4, 1], [1, 1]],
  yShO: [[0, 0], [0.09, 0], [0.29, 1], [1, 1]],
  yLookX: [[0, 0], [0.46, 0], [0.58, 7], [0.8, 4], [1, 4]],
  yLookY: [[0, 0], [0.46, 0], [0.58, -3], [0.8, 0], [1, 0]],
  yBlink: [[0, 0.1], [0.31, 0.1], [0.36, 1], [0.84, 1], [0.87, 0.1], [0.9, 1], [1, 1]],
};
