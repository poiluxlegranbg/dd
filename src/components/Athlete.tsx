// Mannequin athlète animé : il réalise les mouvements de musculation.
// Un squelette 2D (de profil, ou de face pour quelques mouvements) est calculé à chaque image :
// cinématique directe pour le tronc, cinématique inverse à deux segments pour garder
// les mains et les pieds posés (sol, barre, banc). Le dessin est créé une fois par React,
// puis seules les coordonnées sont mises à jour (une boucle d'animation partagée, en pause hors écran).
import { useId, useLayoutEffect, useMemo, useRef } from 'react';
import type { MuscleId } from '../lib/types';

type P = [number, number];
const R = Math.PI / 180;
const pol = (a: P, deg: number, len: number): P => [a[0] + len * Math.cos(deg * R), a[1] + len * Math.sin(deg * R)];
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const angOf = (a: P, b: P) => Math.atan2(b[1] - a[1], b[0] - a[0]) / R;
const ease = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const rot = (v: P, deg: number): P => [v[0] * Math.cos(deg * R) - v[1] * Math.sin(deg * R), v[0] * Math.sin(deg * R) + v[1] * Math.cos(deg * R)];

/** Deux segments (cuisse-jambe, bras-avant-bras) de a vers c : l'articulation part du côté indiqué par `hint`. */
function limb(a: P, c: P, l1: number, l2: number, hint: P): [P, P] {
  const dx = c[0] - a[0];
  const dy = c[1] - a[1];
  const d = Math.min(Math.max(Math.hypot(dx, dy), Math.abs(l1 - l2) + 0.01), l1 + l2 - 0.01);
  const base = Math.atan2(dy, dx);
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const j1: P = [a[0] + l1 * Math.cos(base + A), a[1] + l1 * Math.sin(base + A)];
  const j2: P = [a[0] + l1 * Math.cos(base - A), a[1] + l1 * Math.sin(base - A)];
  const m: P = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const s1 = (j1[0] - m[0]) * hint[0] + (j1[1] - m[1]) * hint[1];
  const s2 = (j2[0] - m[0]) * hint[0] + (j2[1] - m[1]) * hint[1];
  const j = s1 >= s2 ? j1 : j2;
  return [j, pol(j, angOf(j, c), l2)];
}

/* ---------- Gabarit ---------- */
const G = 94; // sol
const ANK = G - 2.6;
const L = { T: 27, N: 8.6, UA: 14.5, FA: 13.5, TH: 20, SH: 19, FT: 6.4 };

type Leg = { k: P; a: P; t: P };
type Arm = [P, P];
interface Pose {
  hip: P;
  neck: P;
  head: P;
  sN: P;
  sF: P;
  armN: Arm;
  armF: Arm;
  hipN: P;
  hipF: P;
  legN: Leg;
  legF: Leg;
  front?: boolean;
  props?: { N?: PropAt; F?: PropAt; C?: PropAt };
  band?: [P, P];
  air?: number;
}
type PropAt = { at: P; a?: number };
type Kind = 'db' | 'dbside' | 'plate' | 'kb' | 'bigdb' | 'bottle';
type SceneK = 'bench' | 'incline' | 'pullbar' | 'lowbar' | 'dipbar' | 'wall' | 'chair' | 'step' | 'box' | 'mat' | 'post' | 'anchor' | 'blocks' | 'pad';
type Scene = { k: SceneK; x: number; y: number; w?: number; h?: number; a?: number };
interface Def {
  scene?: Scene[];
  props?: { N?: Kind; F?: Kind; C?: Kind };
  timing?: 'pp' | 'neg' | 'loop' | 'hold' | 'up';
  cycle?: number;
  vest?: boolean;
  band?: boolean;
  behind?: boolean; // matériel central dessiné derrière le corps (barre sur le dos)
  pose: (t: number, p: number) => Pose;
}

/* ---------- Briques de pose ---------- */
/** Jambe posée : pied au sol en `ax`, genou vers l'avant. */
function plantLeg(hip: P, ax: number, ay = ANK, hint: P = [1, 0], toeDir = 1): Leg {
  const [k, a] = limb(hip, [ax, ay], L.TH, L.SH, hint);
  const onGround = a[1] > G - 4;
  const t: P = onGround ? [a[0] + L.FT * toeDir, G - 0.8] : pol(a, toeDir > 0 ? 70 : 110, L.FT);
  return { k, a, t };
}
/** Jambe libre : angles de la cuisse et de la jambe (degrés, 90 = vers le bas). */
function freeLeg(hip: P, thigh: number, shin: number, foot?: number): Leg {
  const k = pol(hip, thigh, L.TH);
  const a = pol(k, shin, L.SH);
  return { k, a, t: pol(a, foot ?? shin - 80, L.FT) };
}
function freeArm(sh: P, upper: number, fore: number): Arm {
  const e = pol(sh, upper, L.UA);
  return [e, pol(e, fore, L.FA)];
}
const reach = (sh: P, hand: P, hint: P): Arm => limb(sh, hand, L.UA, L.FA, hint);

/** Assemble une pose de profil : membres « loin » décalés pour donner du relief. */
function side(o: {
  hip: P;
  neck: P;
  head?: P;
  headTilt?: number;
  armN: Arm;
  armF?: Arm;
  legN: Leg;
  legF?: Leg;
  props?: Pose['props'];
  band?: [P, P];
  air?: number;
}): Pose {
  const dir = angOf(o.hip, o.neck);
  const head = o.head || pol(o.neck, dir + (o.headTilt || 0), L.N);
  const sh = mix(o.neck, o.hip, 0.09);
  const off: P = [-1.4, -0.7];
  const legF = o.legF || { k: add(o.legN.k, off), a: add(o.legN.a, off), t: add(o.legN.t, off) };
  const armF = o.armF || [add(o.armN[0], off), add(o.armN[1], off)];
  return { hip: o.hip, neck: o.neck, head, sN: sh, sF: add(sh, off), armN: o.armN, armF, hipN: o.hip, hipF: add(o.hip, off), legN: o.legN, legF, props: o.props, band: o.band, air: o.air };
}

/** Debout, tronc penché de `lean` degrés vers l'avant. */
function standing(hipY = 53, lean = 2, x = 59) {
  const hip: P = [x, hipY];
  const neck = pol(hip, -90 + lean, L.T);
  const sh = mix(neck, hip, 0.09);
  return { hip, neck, sh };
}

/* ---------- Pose de face ---------- */
function frontPose(o: { cx?: number; hipY?: number; neckY?: number; sw?: number; shY?: number; armL: Arm; armR: Arm; legL: Leg; legR: Leg; head?: P; props?: Pose['props']; band?: [P, P] }): Pose {
  const cx = o.cx ?? 60;
  const hipY = o.hipY ?? 53;
  const neck: P = [cx, o.neckY ?? hipY - L.T];
  const shY = o.shY ?? neck[1] + 3;
  const sw = o.sw ?? 11;
  return {
    front: true,
    hip: [cx, hipY],
    neck,
    head: o.head || [cx, neck[1] - 8],
    sN: [cx + sw, shY],
    sF: [cx - sw, shY],
    armN: o.armR,
    armF: o.armL,
    hipN: [cx + 5.5, hipY],
    hipF: [cx - 5.5, hipY],
    legN: o.legR,
    legF: o.legL,
    props: o.props,
    band: o.band,
  };
}
function frontLegs(cx: number, hipY: number, spread = 6.5, liftR = 0, liftL = 0): { legL: Leg; legR: Leg } {
  const hL: P = [cx - 5.5, hipY];
  const hR: P = [cx + 5.5, hipY];
  const legR = liftR ? freeLeg(hR, 90 - liftR, 90 - liftR, 90 - liftR - 60) : plantLeg(hR, cx + spread, ANK, [0.25, -0.1], 0.6);
  const legL = liftL ? freeLeg(hL, 90 + liftL, 90 + liftL, 90 + liftL + 60) : plantLeg(hL, cx - spread, ANK, [-0.25, -0.1], -0.6);
  return { legL, legR };
}

/* ---------- Les mouvements ---------- */
type Opts = Set<string>;

const PATTERNS: Record<string, (o: Opts) => Def> = {
  /* Debout, au repos : respiration, regard. */
  stand: () => ({
    timing: 'loop',
    cycle: 3.6,
    pose: (_t, p) => {
      const b = Math.sin(p * Math.PI * 2) * 0.5;
      const { hip, neck, sh } = standing(53 + b * 0.3, 2);
      return side({ hip, neck, armN: freeArm(sh, 94, 86), legN: plantLeg(hip, 60.5) });
    },
  }),
  /* Récupération : mains sur les hanches, grande respiration. */
  rest: () => ({
    timing: 'loop',
    cycle: 4,
    pose: (_t, p) => {
      const b = Math.sin(p * Math.PI * 2);
      const { hip, neck, sh } = standing(53 + b * 0.4, 4 + b * 1.5);
      const hand: P = [hip[0] + 2.5, hip[1] - 4];
      return side({ hip, neck, headTilt: -6 + b * 4, armN: reach(sh, hand, [-1, 0.2]), legN: plantLeg(hip, 61), legF: plantLeg(add(hip, [-1.4, -0.7]), 55) });
    },
  }),
  /* Victoire : bras levés, petits sauts. */
  win: () => ({
    timing: 'loop',
    cycle: 0.9,
    pose: (_t, p) => {
      const j = Math.max(0, Math.sin(p * Math.PI * 2));
      const { hip, neck, sh } = standing(53 - j * 5, 0);
      const legN = plantLeg(hip, 61, ANK - j * 5);
      return side({ hip, neck, headTilt: -10, armN: freeArm(sh, -70, -95), armF: freeArm(add(sh, [-1.4, -0.7]), -110, -85), legN, air: j * 5 });
    },
  }),
  /* Course à pied (exercices hors catalogue). */
  run: () => ({
    timing: 'loop',
    cycle: 0.75,
    pose: (_t, p) => {
      const s = Math.sin(p * Math.PI * 2);
      const c = Math.cos(p * Math.PI * 2);
      const hip: P = [58, 54 - Math.abs(c) * 2];
      const neck = pol(hip, -82, L.T);
      const sh = mix(neck, hip, 0.09);
      const leg = (ph: number) => freeLeg(hip, 90 - 32 * ph, 90 - 32 * ph + 30 + 45 * Math.max(0, -ph), 10);
      return side({
        hip,
        neck,
        armN: freeArm(sh, 90 + 40 * s, 90 + 40 * s - 95),
        armF: freeArm(add(sh, [-1.4, -0.7]), 90 - 40 * s, 90 - 40 * s - 95),
        legN: leg(s),
        legF: leg(-s),
      });
    },
  }),
  /* Squat (poids du corps, goblet, barre, chaise, sauté). */
  squat: (o) => ({
    scene: o.has('chair') ? [{ k: 'chair', x: 33, y: 76 }] : undefined,
    props: o.has('goblet') ? { C: 'dbside' } : o.has('barbell') ? { C: 'plate' } : undefined,
    behind: o.has('barbell'),
    timing: o.has('jump') ? 'loop' : 'pp',
    pose: (t, p) => {
      let d = t;
      let air = 0;
      if (o.has('jump')) {
        if (p < 0.4) d = ease(p / 0.4);
        else if (p < 0.5) d = 1 - (p - 0.4) / 0.1;
        else if (p < 0.78) {
          d = 0;
          air = Math.sin(((p - 0.5) / 0.28) * Math.PI) * 13;
        } else d = 0.35 * Math.sin(((p - 0.78) / 0.22) * Math.PI);
      }
      if (o.has('chair')) d *= 0.82;
      const ank: P = [58, ANK - air];
      const knee = pol(ank, -90 + 30 * d, L.SH);
      const hip = pol(knee, -90 - 100 * d, L.TH);
      const lean = (o.has('goblet') ? 24 : o.has('barbell') ? 42 : 36) * d + 2;
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN: Leg = { k: knee, a: ank, t: air ? pol(ank, 75, L.FT) : [ank[0] + L.FT, G - 0.8] };
      let armN: Arm;
      let props: Pose['props'];
      if (o.has('goblet')) {
        const hand = pol(sh, lean - 30, 8);
        armN = reach(sh, hand, [0.2, 1]);
        props = { C: { at: add(hand, [1.5, -1]), a: 90 } };
      } else if (o.has('barbell')) {
        const bar = pol(mix(neck, hip, 0.1), lean + 180, 4.6);
        armN = reach(sh, add(bar, [2, 1]), [-0.6, 1]);
        props = { C: { at: bar } };
      } else {
        const up = 90 - 88 * d;
        armN = freeArm(sh, up, up - 4);
      }
      return side({ hip, neck, armN, legN, props, air });
    },
  }),
  /* Pistol squat : une jambe plie, l'autre tendue devant. */
  pistol: (o) => ({
    scene: o.has('assist') ? [{ k: 'post', x: 86, y: 20 }] : undefined,
    props: o.has('weight') ? { C: 'kb' } : undefined,
    timing: o.has('jump') ? 'loop' : 'pp',
    pose: (t, p) => {
      let d = t;
      let air = 0;
      if (o.has('jump')) {
        if (p < 0.45) d = ease(p / 0.45);
        else if (p < 0.55) d = 1 - (p - 0.45) / 0.1;
        else if (p < 0.8) {
          d = 0;
          air = Math.sin(((p - 0.55) / 0.25) * Math.PI) * 10;
        } else d = 0;
      }
      const ank: P = [56, ANK - air];
      const knee = pol(ank, -90 + 38 * d, L.SH);
      const hip = pol(knee, -90 - 118 * d, L.TH);
      const lean = 44 * d + 2;
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const la = 90 - 94 * d;
      const legF = freeLeg(add(hip, [-1.4, -0.7]), la, la, la - 70);
      let armN: Arm;
      let props: Pose['props'];
      if (o.has('assist')) armN = reach(sh, [86, sh[1] + 4], [0, 1]);
      else if (o.has('weight')) {
        const hand = pol(sh, lean - 20, 9);
        armN = reach(sh, hand, [0.2, 1]);
        props = { C: { at: add(hand, [0, 3]) } };
      } else armN = freeArm(sh, 90 - 90 * d, 90 - 92 * d);
      return side({ hip, neck, armN, legN: { k: knee, a: ank, t: [ank[0] + L.FT, G - 0.8 - air] }, legF, props, air });
    },
  }),
  /* Fentes (statiques, marchées, sautées). */
  lunge: (o) => ({
    timing: 'pp',
    pose: (t) => {
      const d = t;
      const hip: P = [55, 55 + 15 * d];
      const neck = pol(hip, -88, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = plantLeg(hip, 67);
      const [k, a] = limb(add(hip, [-1.4, -0.7]), [39, G - 5], L.TH, L.SH, [0.3, 1]);
      const legF: Leg = { k, a, t: [a[0] + 5.5, G - 0.8] };
      const hand: P = [hip[0] + 2.5, hip[1] - 4];
      return side({ hip, neck, armN: o.has('static') || o.has('jump') ? reach(sh, hand, [-1, 0.2]) : freeArm(sh, 92, 88), legN, legF });
    },
  }),
  /* Squat / fente bulgare : pied arrière sur un banc. */
  bulgarian: (o) => ({
    scene: [{ k: 'bench', x: 12, y: 72, w: 26 }],
    props: o.has('dumbbell') ? { N: 'db', F: 'db' } : undefined,
    timing: 'pp',
    pose: (t) => {
      const hip: P = [52, 53 + 16 * t];
      const neck = pol(hip, -86 + 8 * t, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = plantLeg(hip, 66);
      const [k, a] = limb(add(hip, [-1.4, -0.7]), [32, 69.5], L.TH, L.SH, [0.2, 1]);
      const legF: Leg = { k, a, t: pol(a, 165, L.FT) };
      const armN = o.has('dumbbell') ? freeArm(sh, 90, 90) : reach(sh, [hip[0] + 2.5, hip[1] - 4], [-1, 0.2]);
      const armF: Arm = o.has('dumbbell') ? freeArm(add(sh, [-1.4, -0.7]), 92, 90) : [add(armN[0], [-1.4, -0.7]), add(armN[1], [-1.4, -0.7])];
      return side({ hip, neck, armN, armF, legN, legF, props: o.has('dumbbell') ? { N: { at: armN[1] }, F: { at: armF[1] } } : undefined });
    },
  }),
  /* Charnière de hanche : soulevé de terre (barre), roumain (haltères). */
  hinge: (o) => ({
    props: o.has('barbell') ? { C: 'plate' } : { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const rdl = o.has('rdl');
      const ank: P = [58, ANK];
      const knee = pol(ank, -90 + (rdl ? 8 : 24) * t, L.SH);
      const hip = pol(knee, -90 - (rdl ? 22 : 62) * t, L.TH);
      const lean = (rdl ? 78 : 60) * t + 2;
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const armN = freeArm(sh, 90 - 2 * t, 90);
      const armF = freeArm(add(sh, [-1.4, -0.7]), 90, 90);
      return side({ hip, neck, headTilt: -lean * 0.4, armN, armF, legN: { k: knee, a: ank, t: [ank[0] + L.FT, G - 0.8] }, props: o.has('barbell') ? { C: { at: add(armN[1], [0, 1]) } } : { N: { at: armN[1] }, F: { at: armF[1] } } });
    },
  }),
  /* Kettlebell swing : coup de hanche, les bras suivent. */
  swing: () => ({
    props: { C: 'kb' },
    timing: 'loop',
    pose: (_t, p) => {
      const s = 0.5 - 0.5 * Math.cos(p * Math.PI * 2); // 0 en bas, 1 en haut
      const d = 1 - s;
      const ank: P = [56, ANK];
      const knee = pol(ank, -90 + 18 * d, L.SH);
      const hip = pol(knee, -90 - 48 * d, L.TH);
      const lean = 58 * d + 1;
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const arm = lerp(118, -2, s);
      const armN = freeArm(sh, arm, arm);
      return side({ hip, neck, headTilt: -lean * 0.5, armN, legN: { k: knee, a: ank, t: [ank[0] + L.FT, G - 0.8] }, props: { C: { at: pol(armN[1], arm, 3) } } });
    },
  }),
  /* Pompes (mur, genoux, classiques, déclinées, diamant, archer, lestées, un bras). */
  pushup: (o) => {
    const wall = o.has('wall');
    const knees = o.has('knees');
    const decline = o.has('decline');
    const scene: Scene[] = wall ? [{ k: 'wall', x: 92, y: 0 }] : [{ k: 'mat', x: 14, y: G }];
    if (decline) scene.push({ k: 'box', x: 8, y: 76, w: 20 });
    // pompes classiques : la chaîne part de la cheville (talons levés, pointes des pieds au sol)
    const pivot: P = wall ? [44, ANK] : knees ? [40, G - 3] : decline ? [18, 74] : [20, G - 7.5];
    const th0 = wall ? -62 : knees ? -28 : decline ? -2 : -18.5;
    const th1 = wall ? -50 : knees ? -11 : decline ? 9 : -1.5;
    const segs = knees ? [L.TH, L.T] : [L.SH, L.TH, L.T];
    const along = (th: number) => {
      let pt = pivot;
      const pts: P[] = [pt];
      for (const s of segs) {
        pt = pol(pt, th, s);
        pts.push(pt);
      }
      return pts;
    };
    const top = along(th0);
    const shTop = mix(top[top.length - 1], top[top.length - 2], 0.09);
    const handBase: P = wall ? [92, shTop[1] + 3] : [shTop[0] + (o.has('diamond') ? 3 : 1), G - 1.5];
    return {
      scene,
      vest: o.has('vest'),
      timing: 'pp',
      pose: (t) => {
        const th = lerp(th0, th1, t);
        const pts = along(th);
        const neck = pts[pts.length - 1];
        const hip = pts[pts.length - 2];
        const sh = mix(neck, hip, 0.09);
        let legN: Leg;
        if (knees) {
          const a = pol(pivot, 190, L.SH);
          legN = { k: pivot, a, t: pol(a, 150, L.FT) };
        } else if (decline) legN = { k: pts[1], a: add(pivot, [1.5, -1.6]), t: pivot };
        else legN = { k: pts[1], a: pivot, t: [pivot[0] + 2.2, G - 0.8] };
        const armN = reach(sh, handBase, wall ? [0, 1] : [-1, 0.1]);
        let armF: Arm | undefined;
        if (o.has('archer')) armF = reach(add(sh, [-1.4, -0.7]), [handBase[0] + 18, handBase[1]], [0, -1]);
        if (o.has('onearm')) armF = reach(add(sh, [-1.4, -0.7]), mix(hip, neck, 0.3), [0, -1]);
        return side({ hip, neck, headTilt: -8, armN, armF, legN });
      },
    };
  },
  /* Pompes piquées (vers le poirier). */
  pike: (o) => {
    const elevated = o.has('elevated');
    const knees = o.has('knees');
    const hand: P = [36, G - 1.5];
    return {
      scene: elevated ? [{ k: 'box', x: 80, y: 72, w: 22 }] : [{ k: 'mat', x: 20, y: G }],
      timing: 'pp',
      pose: (t) => {
        let hip: P;
        let legN: Leg;
        if (knees) {
          const k: P = [66, G - 3];
          hip = pol(k, -112, L.TH);
          const a = pol(k, 2, L.SH);
          legN = { k, a, t: pol(a, -20, L.FT) };
        } else {
          const ank: P = elevated ? [86, 70] : [82, ANK];
          const th = elevated ? -150 : -118;
          const k = pol(ank, th, L.SH);
          hip = pol(k, th, L.TH);
          legN = { k, a: ank, t: elevated ? pol(ank, 20, L.FT) : [ank[0] + 4, G - 0.8] };
        }
        const target = mix(add(hand, [7, -24]), add(hand, [9, -10]), t);
        const neck = pol(hip, angOf(hip, target), L.T);
        const sh = mix(neck, hip, 0.09);
        return side({ hip, neck, headTilt: 10, armN: reach(sh, hand, [1, 0]), legN });
      },
    };
  },
  /* Pompes en poirier (contre le mur ou libres). */
  hspu: (o) => {
    const free = o.has('free');
    const deficit = o.has('deficit') || o.has('free');
    const hand: P = [44, deficit ? G - 7 : G - 1.5];
    const scene: Scene[] = free ? [{ k: 'mat', x: 24, y: G }] : [{ k: 'wall', x: 20, y: 0 }];
    if (deficit) scene.push({ k: 'blocks', x: 39, y: G - 6 });
    return {
      scene,
      timing: 'pp',
      pose: (t) => {
        const depth = o.has('partial') ? 0.55 : 1;
        const sh: P = [44 + 1.5 * t, hand[1] - 25 + 13 * t * depth];
        const neck = add(sh, [0, 2.4]);
        const hip = pol(neck, -90 - (free ? 0 : 6), L.T);
        const head = pol(neck, 90, L.N);
        const legN = freeLeg(hip, -90 - (free ? 0 : 6), -90 - (free ? 4 : 10), -20);
        return side({ hip, neck, head, armN: reach(sh, hand, [-1, 0]), legN });
      },
    };
  },
  /* Développé couché / incliné, écartés, barre au front (allongé sur un banc). */
  bench: (o) => {
    const incline = o.has('incline');
    return {
      scene: [{ k: incline ? 'incline' : 'bench', x: 24, y: 72, w: 52 }],
      props: o.has('barbell') ? { C: 'plate' } : { N: 'db', F: 'db' },
      timing: 'pp',
      pose: (t) => {
        const hip: P = incline ? [64, 68] : [68, 68];
        const neck = incline ? pol(hip, -152, L.T) : pol(hip, 180, L.T);
        const sh = mix(neck, hip, 0.09);
        const top: P = add(sh, [incline ? 4 : 2, -26]);
        const low: P = add(sh, [incline ? 5 : 4, incline ? -5 : -3]);
        const hand = mix(top, low, t);
        const armN = reach(sh, hand, [0.35, 1]);
        const legN = plantLeg(hip, 86, ANK, [0.2, -1]);
        const props: Pose['props'] = o.has('barbell') ? { C: { at: armN[1] } } : { N: { at: armN[1] }, F: { at: add(armN[1], [-1.4, -0.7]) } };
        return side({ hip, neck, head: pol(neck, incline ? -152 : 182, L.N), armN, legN, props });
      },
    };
  },
  fly: () => ({
    scene: [{ k: 'bench', x: 24, y: 72, w: 52 }],
    props: { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const hip: P = [68, 68];
      const neck = pol(hip, 180, L.T);
      const sh = mix(neck, hip, 0.09);
      const a = lerp(-88, -10, t);
      const armN: Arm = [pol(sh, a - 8, L.UA), pol(pol(sh, a - 8, L.UA), a + 6, L.FA)];
      return side({ hip, neck, head: pol(neck, 182, L.N), armN, legN: plantLeg(hip, 86, ANK, [0.2, -1]), props: { N: { at: armN[1] }, F: { at: add(armN[1], [-1.4, -0.7]) } } });
    },
  }),
  skull: () => ({
    scene: [{ k: 'bench', x: 24, y: 72, w: 52 }],
    props: { C: 'plate' },
    timing: 'pp',
    pose: (t) => {
      const hip: P = [68, 68];
      const neck = pol(hip, 180, L.T);
      const sh = mix(neck, hip, 0.09);
      const e = pol(sh, -104, L.UA);
      const fa = lerp(-104, -232, t);
      const armN: Arm = [e, pol(e, fa, L.FA)];
      return side({ hip, neck, head: pol(neck, 182, L.N), armN, legN: plantLeg(hip, 86, ANK, [0.2, -1]), props: { C: { at: armN[1] } } });
    },
  }),
  /* Développé militaire debout. */
  ohp: (o) => ({
    props: o.has('barbell') ? { C: 'plate' } : { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const { hip, neck, sh } = standing(53, 1);
      const hand = mix(add(sh, [5, -3]), add(sh, [2, -27]), 1 - t);
      const armN = reach(sh, hand, [0.7, 0.6]);
      const props: Pose['props'] = o.has('barbell') ? { C: { at: armN[1] } } : { N: { at: armN[1] }, F: { at: add(armN[1], [-1.4, -0.7]) } };
      return side({ hip, neck, armN, legN: plantLeg(hip, 60.5), props });
    },
  }),
  /* Élévations latérales (de face). */
  lateral: () => ({
    props: { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const a = 84 * t;
      const legs = frontLegs(60, 53);
      const sR: P = [71, 30];
      const sL: P = [49, 30];
      const armR = freeArm(sR, 82 - a, 78 - a);
      const armL = freeArm(sL, 98 + a, 102 + a);
      return frontPose({ armL, armR, ...legs, props: { N: { at: armR[1] }, F: { at: armL[1] } } });
    },
  }),
  /* Oiseau buste penché (de face). */
  reardelt: () => ({
    props: { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const a = 80 * t;
      const legs = frontLegs(60, 56, 7);
      const sR: P = [70, 44];
      const sL: P = [50, 44];
      const armR = freeArm(sR, 86 - a, 84 - a);
      const armL = freeArm(sL, 94 + a, 96 + a);
      return frontPose({ hipY: 56, neckY: 41, shY: 44, sw: 10, head: [60, 36], armL, armR, ...legs, props: { N: { at: armR[1] }, F: { at: armL[1] } } });
    },
  }),
  /* Face pull à l'élastique. */
  facepull: () => ({
    scene: [{ k: 'post', x: 104, y: 14 }],
    band: true,
    timing: 'pp',
    pose: (t) => {
      const { hip, neck, sh } = standing(53, -3);
      const hand = mix(add(sh, [27, -1]), add(sh, [6, -10]), t);
      const armN = reach(sh, hand, [-0.4, -1]);
      return side({ hip, neck, armN, legN: plantLeg(hip, 58), legF: plantLeg(add(hip, [-1.4, -0.7]), 50), band: [[104, 26], armN[1]] });
    },
  }),
  /* Tractions (négatives, élastique, lestées, archer, un bras, supination). */
  pullup: (o) => ({
    scene: [{ k: 'pullbar', x: 26, y: 12, w: 70 }],
    vest: o.has('vest'),
    band: o.has('band'),
    timing: o.has('negative') ? 'neg' : 'up',
    pose: (t) => {
      const hand: P = [60, 13];
      const sh: P = [58.5, lerp(39.5, 19, t)];
      const neck: P = [59, sh[1] - 2.4];
      const hip = pol(neck, 92, L.T);
      const legN = freeLeg(hip, 98, 125, 70);
      const legF = freeLeg(add(hip, [-1.4, -0.7]), 100, 132, 75);
      const armN = reach(sh, hand, [1, 0.2]);
      let armF: Arm | undefined;
      if (o.has('archer')) armF = reach(add(sh, [-1.4, -0.7]), [80, 13], [0, 1]);
      if (o.has('onearm')) armF = reach(add(sh, [-1.4, -0.7]), add(sh, [5, 9]), [-1, 0]);
      return side({ hip, neck, head: pol(neck, -84, L.N), armN, armF, legN, legF, band: o.has('band') ? [[60, 13], legN.k] : undefined });
    },
  }),
  /* Tractions australiennes (sous une barre basse). */
  invrow: () => ({
    scene: [{ k: 'lowbar', x: 22, y: 50, w: 38 }],
    timing: 'up',
    pose: (t) => {
      const ank: P = [97, G - 3];
      const th = lerp(-170, -150, t);
      const k = pol(ank, th, L.SH);
      const hip = pol(k, th, L.TH);
      const neck = pol(hip, th, L.T);
      const sh = mix(neck, hip, 0.09);
      return side({ hip, neck, armN: reach(sh, [37, 51], [0.6, 1]), legN: { k, a: ank, t: [ank[0] + 3, G - 0.8] } });
    },
  }),
  /* Dips aux barres. */
  dips: (o) => ({
    scene: [{ k: 'dipbar', x: 46, y: 50, w: 26 }],
    vest: o.has('vest'),
    timing: 'pp',
    pose: (t) => {
      const d = o.has('partial') ? t * 0.5 : t;
      const hand: P = [58, 49];
      const sh: P = [lerp(57, 54, d), lerp(23.5, 38, d)];
      const lean = 6 + 16 * d;
      const neck = add(sh, [0.6, -2.4]);
      const hip = pol(neck, 90 + lean, L.T);
      const legN = freeLeg(hip, 96 + lean, 150, 80);
      return side({ hip, neck, head: pol(neck, -90 + lean, L.N), armN: reach(sh, hand, [-1, 0]), legN, legF: freeLeg(add(hip, [-1.4, -0.7]), 98 + lean, 155, 85) });
    },
  }),
  /* Dips sur une chaise / un banc. */
  benchdip: (o) => ({
    scene: [{ k: 'chair', x: 24, y: 70 }],
    timing: 'pp',
    pose: (t) => {
      const hand: P = [41, 69];
      const hip: P = [46, lerp(70, 84, t)];
      const neck = pol(hip, -88, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = o.has('knees') ? plantLeg(hip, 70, ANK, [0.2, -1]) : plantLeg(hip, 84, ANK, [0.2, -1]);
      return side({ hip, neck, armN: reach(sh, hand, [-1, 0]), legN });
    },
  }),
  /* Rowing (barre, haltère un bras). */
  row: (o) =>
    o.has('onearm')
      ? {
          scene: [{ k: 'bench', x: 46, y: 72, w: 46 }],
          props: { N: 'db' },
          timing: 'up',
          pose: (t) => {
            const hip: P = [54, 58];
            const neck = pol(hip, -4, L.T);
            const sh = mix(neck, hip, 0.09);
            const hand = mix(add(sh, [-1, 26]), add(hip, [8, 4]), t);
            const armN = reach(sh, hand, [-1, -0.6]);
            const armF = reach(add(sh, [-1.4, -0.7]), [82, 70.5], [-1, 0]);
            const legN = plantLeg(hip, 46, ANK, [1, 0]);
            const kF: P = [60, 70.5];
            const aF = pol(kF, 180, L.SH);
            return side({ hip, neck, armN, armF, legN, legF: { k: kF, a: aF, t: pol(aF, 160, L.FT) }, props: { N: { at: armN[1] } } });
          },
        }
      : {
          props: { C: 'plate' },
          timing: 'up',
          pose: (t) => {
            const ank: P = [56, ANK];
            const knee = pol(ank, -72, L.SH);
            const hip = pol(knee, -132, L.TH);
            const neck = pol(hip, -40, L.T);
            const sh = mix(neck, hip, 0.09);
            const hand = mix(add(sh, [0, 26.5]), add(hip, [9, 2]), t);
            const armN = reach(sh, hand, [-1, -0.5]);
            return side({ hip, neck, headTilt: -20, armN, legN: { k: knee, a: ank, t: [ank[0] + L.FT, G - 0.8] }, props: { C: { at: armN[1] } } });
          },
        },
  /* Curl (haltères, barre, marteau, incliné). */
  curl: (o) => {
    const incline = o.has('incline');
    return {
      scene: incline ? [{ k: 'incline', x: 30, y: 72, w: 40 }] : undefined,
      props: o.has('barbell') ? { C: 'plate' } : o.has('hammer') ? { N: 'dbside', F: 'dbside' } : { N: 'db', F: 'db' },
      timing: 'pp',
      pose: (t) => {
        let hip: P;
        let neck: P;
        let legN: Leg;
        if (incline) {
          hip = [52, 68];
          neck = pol(hip, -128, L.T);
          legN = plantLeg(hip, 78, ANK, [0.4, -1]);
        } else {
          const s = standing(53, 1);
          hip = s.hip;
          neck = s.neck;
          legN = plantLeg(hip, 60.5);
        }
        const sh = mix(neck, hip, 0.09);
        const up = incline ? 100 : 93;
        const e = pol(sh, up, L.UA);
        const fa = lerp(up, up - (incline ? 150 : 158), t);
        const armN: Arm = [e, pol(e, fa, L.FA)];
        const off: P = [-1.4, -0.7];
        const armF: Arm = [add(e, off), add(armN[1], off)];
        const props: Pose['props'] = o.has('barbell') ? { C: { at: armN[1] } } : { N: { at: armN[1], a: fa - 90 }, F: { at: armF[1], a: fa - 90 } };
        return side({ hip, neck, armN, armF, legN, props });
      },
    };
  },
  /* Extension triceps au-dessus de la tête. */
  overhead: () => ({
    props: { C: 'dbside' },
    timing: 'pp',
    pose: (t) => {
      const { hip, neck, sh } = standing(53, 0);
      const e = pol(sh, -98, L.UA);
      const fa = lerp(-92, -238, t);
      const armN: Arm = [e, pol(e, fa, L.FA)];
      return side({ hip, neck, armN, legN: plantLeg(hip, 60.5), props: { C: { at: armN[1], a: fa } } });
    },
  }),
  /* Kickback triceps, buste penché. */
  kickback: () => ({
    props: { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const ank: P = [58, ANK];
      const knee = pol(ank, -74, L.SH);
      const hip = pol(knee, -128, L.TH);
      const neck = pol(hip, -38, L.T);
      const sh = mix(neck, hip, 0.09);
      const back = angOf(neck, hip);
      const e = pol(sh, back + 8, L.UA);
      const fa = lerp(90, back - 4, t);
      const armN: Arm = [e, pol(e, fa, L.FA)];
      const off: P = [-1.4, -0.7];
      return side({ hip, neck, headTilt: -20, armN, armF: [add(e, off), add(armN[1], off)], legN: { k: knee, a: ank, t: [ank[0] + L.FT, G - 0.8] }, props: { N: { at: armN[1] }, F: { at: add(armN[1], off) } } });
    },
  }),
  /* Marche du fermier. */
  farmer: () => ({
    props: { N: 'bigdb', F: 'bigdb' },
    timing: 'loop',
    cycle: 1.1,
    pose: (_t, p) => {
      const s = Math.sin(p * Math.PI * 2);
      const hip: P = [58, 53.5 - Math.abs(Math.cos(p * Math.PI * 2)) * 0.8];
      const neck = pol(hip, -90, L.T);
      const sh = mix(neck, hip, 0.09);
      const leg = (ph: number) => freeLeg(hip, 90 - 16 * ph, 90 - 16 * ph + 22 * Math.max(0, -ph), 0);
      const armN = freeArm(sh, 91 + 3 * s, 90);
      const armF = freeArm(add(sh, [-1.4, -0.7]), 91 - 3 * s, 90);
      return side({ hip, neck, armN, armF, legN: leg(s), legF: leg(-s), props: { N: { at: armN[1] }, F: { at: armF[1] } } });
    },
  }),
  /* Gainage (genoux, avant-bras, bras tendus, lesté, jambe levée, long levier). */
  plank: (o) => {
    const high = o.has('high');
    const knees = o.has('knees');
    const long = o.has('long');
    const pivot: P = knees ? [40, G - 3] : [20, G - 7.5];
    return {
      scene: [{ k: 'mat', x: 14, y: G }],
      vest: o.has('vest'),
      timing: 'loop',
      cycle: 3.4,
      pose: (_t, p) => {
        const b = Math.sin(p * Math.PI * 2) * 0.5;
        const shY = high ? G - 1.5 - 26 : G - 2 - L.UA;
        const segs = knees ? L.TH + L.T * 0.91 : L.SH + L.TH + L.T * 0.91;
        const th = (-Math.asin(Math.min(1, (pivot[1] - shY) / segs)) / R) * (long ? 0.8 : 1) + b * 0.4;
        let pt = pivot;
        let k: P = pivot;
        if (!knees) {
          k = pol(pivot, th, L.SH);
          pt = k;
        }
        const hip = pol(pt, th, L.TH);
        const neck = pol(hip, th, L.T);
        const sh = mix(neck, hip, 0.09);
        let armN: Arm;
        if (high) armN = reach(sh, [sh[0] + 1, G - 1.5], [-1, 0]);
        else {
          const e: P = [sh[0] + (long ? 9 : 0), G - 2];
          armN = [e, [e[0] + 12, G - 1.6]];
        }
        const legN: Leg = knees ? { k: pivot, a: pol(pivot, 190, L.SH), t: pol(pol(pivot, 190, L.SH), 150, L.FT) } : { k, a: pivot, t: [pivot[0] + 2.2, G - 0.8] };
        const legF = o.has('leg') ? freeLeg(add(hip, [-1.4, -0.7]), 180 + th - 14, 180 + th - 14, 180 + th - 14 + 80) : undefined;
        return side({ hip, neck, headTilt: -10, armN, legN, legF });
      },
    };
  },
  /* Gainage latéral (vu du dos, corps en diagonale). */
  sideplank: (o) => ({
    scene: [{ k: 'mat', x: 14, y: G }],
    timing: 'loop',
    cycle: 3.4,
    pose: (_t, p) => {
      const b = Math.sin(p * Math.PI * 2) * 0.6;
      const high = o.has('high');
      const knees = o.has('knees');
      const sh: P = [30, high ? G - 27 : G - 15.5 + b * 0.2];
      const foot: P = knees ? [64, G - 3] : [98, G - 3];
      const th = angOf(foot, sh);
      const hip = pol(sh, th + 180, L.T * 0.91);
      const legN: Leg = knees ? { k: foot, a: pol(foot, -160, L.SH), t: pol(pol(foot, -160, L.SH), -120, L.FT) } : { k: mix(hip, foot, 0.5), a: foot, t: add(foot, [3, 2]) };
      const legF: Leg = o.has('leg') ? freeLeg(add(hip, [-1, -1.4]), th + 180 - 22, th + 180 - 22, th + 180 + 60) : { k: add(legN.k, [-0.4, -1.6]), a: add(legN.a, [0, -1.6]), t: add(legN.t, [0, -1.6]) };
      const armN: Arm = high ? reach(sh, [sh[0] - 1, G - 1.5], [1, 0]) : [[sh[0] + 1, G - 2], [sh[0] - 11, G - 2]];
      const armF = freeArm(add(sh, [0.5, -1.4]), -92, -92);
      return side({ hip, neck: pol(hip, angOf(hip, sh), L.T), head: pol(sh, th - 10, L.N + 2.4), armN, armF, legN, legF });
    },
  }),
  /* Crunch, sit-up, V-up. */
  crunch: (o) => ({
    scene: [{ k: 'mat', x: 18, y: G }],
    props: o.has('weight') ? { C: 'db' } : undefined,
    timing: 'pp',
    pose: (t) => {
      const hip: P = [62, G - 6];
      const lift = 32 * t;
      const neck = pol(hip, 180 + lift, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = o.has('legs') ? freeLeg(hip, -92, -2, -60) : plantLeg(hip, 82, ANK, [0.2, -1]);
      const head = pol(neck, 180 + lift + 14, L.N);
      let armN: Arm;
      let props: Pose['props'];
      if (o.has('weight')) {
        const hand = mix(neck, hip, 0.25);
        armN = reach(sh, add(hand, [0, -4]), [-0.2, -1]);
        props = { C: { at: add(armN[1], [0, -2]) } };
      } else armN = reach(sh, add(head, [1.5, -2]), [0.6, -1]);
      return side({ hip, neck, head, armN, legN, props });
    },
  }),
  situp: () => ({
    scene: [{ k: 'mat', x: 18, y: G }],
    props: { C: 'db' },
    timing: 'pp',
    pose: (t) => {
      const hip: P = [62, G - 6];
      const neck = pol(hip, 180 + 78 * t, L.T);
      const sh = mix(neck, hip, 0.09);
      const hand = pol(sh, 180 + 78 * t + 40, 7);
      const armN = reach(sh, hand, [0, 1]);
      return side({ hip, neck, armN, legN: plantLeg(hip, 82, ANK, [0.2, -1]), props: { C: { at: armN[1] } } });
    },
  }),
  vup: () => ({
    scene: [{ k: 'mat', x: 12, y: G }],
    timing: 'pp',
    pose: (t) => {
      const hip: P = [60, G - 6];
      const neck = pol(hip, 180 + 58 * t, L.T);
      const sh = mix(neck, hip, 0.09);
      const la = -58 * t - 2;
      const legN = freeLeg(hip, la, la, la - 70);
      const armN = freeArm(sh, lerp(178, -40, t), lerp(178, -40, t));
      return side({ hip, neck, armN, legN });
    },
  }),
  dragon: () => ({
    scene: [{ k: 'bench', x: 12, y: 72, w: 48 }],
    timing: 'pp',
    pose: (t) => {
      const sh: P = [26, 69];
      const th = lerp(-62, -12, t);
      const neck = add(sh, [-2.4, 0.3]);
      const hip = pol(sh, th, L.T * 0.91);
      const legN = freeLeg(hip, th, th, th - 70);
      return side({ hip, neck: pol(hip, angOf(hip, neck), L.T), head: pol(sh, 184, L.N + 2.2), armN: reach(sh, [14, 70], [0, -1]), legN });
    },
  }),
  /* Relevés de jambes allongé. */
  legraise: (o) => ({
    scene: [{ k: 'mat', x: 18, y: G }],
    timing: 'pp',
    pose: (t) => {
      const hip: P = [60, G - 6];
      const neck = pol(hip, 180, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = o.has('knees') ? freeLeg(hip, lerp(-4, -112, t), lerp(-4, -8, t), -70) : freeLeg(hip, -2 - 86 * t, -2 - 86 * t, -70 - 86 * t);
      return side({ hip, neck, head: pol(neck, 186, L.N), armN: [add(sh, [8, 3.5]), add(sh, [21, 4])], legN });
    },
  }),
  /* Relevés de jambes suspendu, toes to bar, front lever. */
  hangraise: (o) => ({
    scene: [{ k: 'pullbar', x: 26, y: 12, w: 70 }],
    timing: 'pp',
    pose: (t) => {
      const hand: P = [60, 13];
      const toes = o.has('toes');
      const sh: P = [58.5 - (toes ? 6 * t : 0), 39.5];
      const neck = add(sh, [0.5, -2.4]);
      const hip = pol(neck, 92 - (toes ? 30 * t : 0), L.T);
      const raise = toes ? 150 * t : 90 * t;
      const legN = o.has('knees') ? freeLeg(hip, 92 - 100 * t, 92, 20) : freeLeg(hip, 92 - raise, 92 - raise, 22 - raise);
      return side({ hip, neck, head: pol(neck, -86, L.N), armN: reach(sh, hand, [1, 0]), legN });
    },
  }),
  frontlever: () => ({
    scene: [{ k: 'pullbar', x: 26, y: 12, w: 70 }],
    timing: 'loop',
    cycle: 3,
    pose: (_t, p) => {
      const b = Math.sin(p * Math.PI * 2) * 0.6;
      const hand: P = [60, 13];
      const sh = pol(hand, 112, 26.5);
      const th = 2 + b;
      const hip = pol(sh, th, L.T * 0.91);
      const neck = pol(hip, 180 + th, L.T);
      const legN = freeLeg(hip, th, th, th - 70);
      return side({ hip, neck, armN: reach(sh, hand, [1, 0]), legN });
    },
  }),
  /* Russian twist (assis en V). */
  twist: (o) => ({
    scene: [{ k: 'mat', x: 20, y: G }],
    props: o.has('weight') ? { C: 'db' } : undefined,
    timing: 'loop',
    pose: (_t, p) => {
      const s = Math.sin(p * Math.PI * 2);
      const hip: P = [58, G - 6];
      const neck = pol(hip, -122, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = o.has('feet') ? plantLeg(hip, 86, ANK, [0.2, -1]) : freeLeg(hip, -38, 18, -40);
      const hand: P = add(sh, [13 + 5 * s, 6 - 2 * Math.abs(s)]);
      const armN = reach(add(sh, [1.2 * s, 0]), hand, [0, 1]);
      const armF = reach(add(sh, [-1.4 - 1.2 * s, -0.7]), hand, [0, 1]);
      return side({ hip, neck, armN, armF, legN, props: o.has('weight') ? { C: { at: hand } } : undefined });
    },
  }),
  /* Pont fessier / hip thrust. */
  bridge: (o) => {
    const bench = o.has('bench');
    return {
      scene: bench ? [{ k: 'bench', x: 8, y: 72, w: 26 }] : [{ k: 'mat', x: 16, y: G }],
      props: o.has('barbell') ? { C: 'plate' } : undefined,
      timing: 'up',
      pose: (t) => {
        const sh: P = bench ? [31, 70] : [36, G - 6];
        const hip: P = bench ? [56, lerp(86, 70, t)] : [58, lerp(G - 6, 76, t)];
        const neck = pol(hip, angOf(hip, sh), L.T);
        const legN = plantLeg(hip, bench ? 76 : 76, ANK, [0.3, -1]);
        const legF = o.has('single') ? freeLeg(add(hip, [-1.4, -0.7]), angOf(hip, legN.k), angOf(hip, legN.k), angOf(hip, legN.k) - 70) : undefined;
        const armN: Arm = bench ? reach(add(sh, [2, 0]), [24, 71], [0, -1]) : [add(sh, [8, 3]), add(sh, [20, 4])];
        return side({ hip, neck, head: pol(neck, angOf(hip, neck) + 4, L.N), armN, legN, legF, props: o.has('barbell') ? { C: { at: add(hip, [0, -7]) } } : undefined });
      },
    };
  },
  /* Mollets debout (au sol, sur une marche, avec haltère). */
  calf: (o) => {
    const step = o.has('step');
    const g = step ? G - 8 : G;
    return {
      scene: step ? [{ k: 'step', x: 46, y: G - 8, w: 26 }] : undefined,
      props: o.has('dumbbell') ? { N: 'db' } : undefined,
      timing: 'pp',
      pose: (t) => {
        const rise = lerp(step ? -2.5 : 0, 5, t);
        const toe: P = [64, g - 0.8];
        const ank: P = [toe[0] - L.FT + 1.5, g - 2.6 - rise];
        const knee: P = [ank[0] + 0.5, ank[1] - L.SH];
        const hip: P = [knee[0] - 0.5, knee[1] - L.TH];
        const neck = pol(hip, -89, L.T);
        const sh = mix(neck, hip, 0.09);
        const armN = freeArm(sh, 92, 90);
        return side({ hip, neck, armN, legN: { k: knee, a: ank, t: toe }, props: o.has('dumbbell') ? { N: { at: armN[1] } } : undefined });
      },
    };
  },
  calfseat: () => ({
    scene: [{ k: 'bench', x: 18, y: 72, w: 36 }],
    props: { C: 'db' },
    timing: 'pp',
    pose: (t) => {
      const rise = 4 * t;
      const hip: P = [42, 68 - rise * 0.2];
      const neck = pol(hip, -86, L.T);
      const sh = mix(neck, hip, 0.09);
      const toe: P = [68, G - 0.8];
      const ank: P = [62.5, G - 2.6 - rise];
      const knee = pol(ank, -92, L.SH);
      const leg: Leg = { k: knee, a: ank, t: toe };
      const w = add(knee, [-3, -4]);
      return side({ hip, neck, armN: reach(sh, add(w, [0, -2]), [0, 1]), legN: leg, props: { C: { at: w } } });
    },
  }),
  /* Shrugs (de face). */
  shrug: () => ({
    props: { N: 'db', F: 'db' },
    timing: 'pp',
    pose: (t) => {
      const up = 4.5 * t;
      const legs = frontLegs(60, 53);
      const sR: P = [71, 30 - up];
      const sL: P = [49, 30 - up];
      const armR = freeArm(sR, 86, 90);
      const armL = freeArm(sL, 94, 90);
      return frontPose({ shY: 30 - up, armL, armR, ...legs, props: { N: { at: armR[1] }, F: { at: armL[1] } } });
    },
  }),
  /* Superman (allongé sur le ventre). */
  superman: () => ({
    scene: [{ k: 'mat', x: 10, y: G }],
    timing: 'pp',
    pose: (t) => {
      const hip: P = [52, G - 6];
      const lift = 16 * t;
      const neck = pol(hip, -lift, L.T);
      const sh = mix(neck, hip, 0.09);
      const armN = freeArm(sh, -lift - 6, -lift - 8);
      const legN = freeLeg(hip, 180 + 12 * t, 180 + 14 * t, 180 + 14 * t + 80);
      return side({ hip, neck, head: pol(neck, -lift - 10, L.N), armN, legN });
    },
  }),
  backext: (o) => ({
    scene: [{ k: 'bench', x: 20, y: 72, w: 44 }],
    props: o.has('dumbbell') ? { C: 'db' } : undefined,
    timing: 'pp',
    pose: (t) => {
      const hip: P = [58, 68];
      const th = lerp(80, -4, t);
      const neck = pol(hip, th, L.T);
      const sh = mix(neck, hip, 0.09);
      const legN = freeLeg(hip, 182, 182, 260);
      const hand = mix(neck, hip, 0.2);
      return side({ hip, neck, armN: reach(sh, add(hand, [0, 0]), [0, 1]), legN });
    },
  }),
  /* Leg curl nordique (à genoux, chevilles bloquées). */
  nordic: (o) => ({
    scene: [{ k: 'pad', x: 30, y: G }, { k: 'anchor', x: 22, y: G - 7 }],
    timing: o.has('full') ? 'pp' : 'neg',
    pose: (t) => {
      const knee: P = [44, G - 3];
      const ank = pol(knee, 182, L.SH);
      const lean = 68 * t;
      const hip = pol(knee, -90 + lean, L.TH);
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const armN = reach(sh, pol(sh, lerp(110, 60, t), 16), [-1, 0]);
      return side({ hip, neck, armN, legN: { k: knee, a: ank, t: pol(ank, 160, L.FT) } });
    },
  }),
  /* Abduction debout (de face). */
  abduction: (o) => ({
    band: o.has('band'),
    timing: 'pp',
    pose: (t) => {
      const legs = frontLegs(58, 53, 6, 34 * t);
      const armR = freeArm([69, 30], 80, 80);
      const armL = freeArm([47, 30], 100, 100);
      return frontPose({ cx: 58, armL, armR, ...legs, band: o.has('band') ? [legs.legL.k, legs.legR.k] : undefined });
    },
  }),
  /* Mountain climbers (position de pompe, genoux qui alternent). */
  climber: () => ({
    scene: [{ k: 'mat', x: 14, y: G }],
    timing: 'loop',
    cycle: 0.9,
    pose: (_t, p) => {
      const s = Math.sin(p * Math.PI * 2);
      const toe: P = [24, G - 7.5]; // cheville du pied d'appui (talon levé)
      const sh: P = [76, G - 28];
      const hip = mix(toe, sh, 0.55);
      const hipA: P = [hip[0], hip[1] - 2];
      const neck = pol(hipA, angOf(hipA, sh), L.T);
      const drive = (k: number): Leg => {
        const a = angOf(hipA, toe);
        if (k <= 0) {
          const kn = pol(hipA, a, L.TH);
          return { k: kn, a: toe, t: [toe[0] + 2.2, G - 0.8] };
        }
        const th = lerp(a, 70, k);
        const kn = pol(hipA, th, L.TH);
        const an = pol(kn, th + 150 * k, L.SH);
        return { k: kn, a: an, t: pol(an, th + 120, L.FT) };
      };
      return side({ hip: hipA, neck, headTilt: -12, armN: reach(mix(neck, hipA, 0.09), [sh[0] + 1, G - 1.5], [-1, 0]), legN: drive(Math.max(0, s)), legF: drive(Math.max(0, -s)) });
    },
  }),
};

/* ---------- La vie dans la salle (pendant la récup) ---------- */
/** Vitesse de marche (unités du dessin par seconde) : le pied au sol recule de 18 en 60 % du cycle. */
export const WALK_CYCLE = 1.1;
/** Durée de la pause boisson (s) : ramasser, boire, souffler, reposer. */
export const DRINK_CYCLE = 6.4;
/** Angle de la basket posée à plat (cheville → pointe). */
const FLAT_DEG = 15.7;
export const WALK_SPEED = 18 / (0.6 * WALK_CYCLE);
Object.assign(PATTERNS, {
  /* Marche (sur place : la salle déplace le mannequin à la même vitesse).
     Le pied attaque par le talon, se déroule à plat, puis pousse sur la pointe ; le genou se plie en l'air. */
  walk: () => ({
    timing: 'loop',
    cycle: WALK_CYCLE,
    pose: (_t: number, p: number) => {
      const w = p * Math.PI * 2;
      const hip: P = [59, 53.9 - Math.abs(Math.sin(w - 0.3)) * 1.4];
      const neck = pol(hip, -86 + Math.sin(w * 2) * 0.8, L.T);
      const sh = mix(neck, hip, 0.09);
      const off: P = [-1.4, -0.7];
      // repères de la basket (posée à plat) : talon et avant du pied sous la cheville
      const HEEL: P = [-2.4, 2.2];
      const BALL: P = [7.7, 2.27];
      const foot = (a: P, th: number): P => pol(a, FLAT_DEG + th, L.FT);
      const step = (q: number, h: P): Leg => {
        q = ((q % 1) + 1) % 1;
        let a: P;
        let th: number;
        if (q < 0.6) {
          const s = q / 0.6;
          const ax = h[0] + 9 - 18 * s; // la cheville recule à la vitesse du sol
          if (s < 0.16) {
            th = -14 * (1 - ease(s / 0.16)); // attaque du talon, pointe levée
            const H: P = [ax + HEEL[0], ANK + HEEL[1]];
            a = add(H, rot([-HEEL[0], -HEEL[1]], th));
          } else if (s < 0.62) {
            th = 0;
            a = [ax, ANK];
          } else {
            th = 34 * ease((s - 0.62) / 0.38); // le talon se lève, appui sur la pointe
            const B: P = [ax + BALL[0], ANK + BALL[1]];
            a = add(B, rot([-BALL[0], -BALL[1]], th));
          }
        } else {
          const s = (q - 0.6) / 0.4;
          const a0: P = [h[0] - 9 + BALL[0], ANK + BALL[1]];
          const from = add(a0, rot([-BALL[0], -BALL[1]], 34));
          const H: P = [h[0] + 9 + HEEL[0], ANK + HEEL[1]];
          const to = add(H, rot([-HEEL[0], -HEEL[1]], -14));
          const e = ease(s);
          // le pied passe juste au-dessus du sol : le talon remonte derrière, puis la jambe se tend devant
          a = [lerp(from[0], to[0], e), lerp(from[1], to[1], s) - Math.sin(Math.PI * Math.pow(s, 0.6)) * 3.4];
          th = lerp(34, -14, e);
        }
        const [k, a2] = limb(h, a, L.TH, L.SH, [1, 0]);
        return { k, a: a2, t: foot(a2, th) };
      };
      const arm = (q: number, s0: P): Arm => {
        const c = Math.cos(q * Math.PI * 2);
        const a = 90 + 26 * c;
        return freeArm(s0, a, a - 16 - 24 * Math.max(0, -c));
      };
      return side({ hip, neck, headTilt: 3, armN: arm(p, sh), armF: arm(p + 0.5, add(sh, off)), legN: step(p, hip), legF: step(p + 0.5, add(hip, off)) });
    },
  }),
  /* Pause boisson : il ramasse sa gourde par terre, boit la main sur la hanche, souffle, puis la repose. */
  drink: () => ({
    timing: 'loop',
    cycle: DRINK_CYCLE,
    props: { N: 'bottle' },
    pose: (_t: number, p: number) => {
      const seg = (a: number, b: number) => ease(Math.min(1, Math.max(0, (p - a) / (b - a))));
      // se baisser pour prendre (0 → 0,16) puis pour reposer (0,74 → 0,9)
      const bend = p < 0.3 ? seg(0, 0.13) * (1 - seg(0.17, 0.3)) : seg(0.74, 0.86) * (1 - seg(0.9, 1));
      const up = seg(0.3, 0.4) * (1 - seg(0.64, 0.74)); // gourde à la bouche
      const ahh = seg(0.64, 0.69) * (1 - seg(0.72, 0.8)); // il souffle, satisfait
      const gulp = p >= 0.42 && p < 0.64 ? Math.sin(((p - 0.42) / 0.22) * Math.PI * 6) * 1.5 : 0;
      const held = p >= 0.13 && p < 0.87; // la gourde est dans sa main
      const hipY = 53 + bend * 14 - ahh * 0.6;
      const hip: P = [54 - bend * 3, hipY];
      const lean = 2 + bend * 64 - up * 5 - ahh * 3;
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const head = pol(neck, angOf(hip, neck) - up * 18 + gulp - ahh * 8 + bend * 10, L.N);
      const mouth = add(head, rot([4.6, 2.6], angOf(neck, head) + 90));
      const ang = -125 * up;
      const cap: P = [Math.sin(ang * R), -Math.cos(ang * R)];
      const atMouth: P = [mouth[0] - cap[0] * 7.4, mouth[1] - cap[1] * 7.4];
      const floor: P = [70, G - 5.2]; // la gourde posée au sol (même place que dans la salle)
      const rest: P = add(sh, [3, 24]); // tenue le long du corps
      // il saisit la gourde par le goulot, puis la tient par le milieu une fois relevé
      const neckOf: P = [floor[0], floor[1] - 4.6];
      let hand: P;
      if (bend > 0.001) hand = mix(rest, neckOf, bend);
      else hand = mix(rest, atMouth, up);
      const bottle: P = held ? add(hand, [0, 4.6 * bend]) : floor;
      const off: P = [-1.4, -0.7];
      const sF = add(sh, off);
      // l'autre main sur la hanche pendant qu'il boit, sinon le long du corps (ou sur le genou en se baissant)
      const onHip = seg(0.32, 0.42) * (1 - seg(0.66, 0.76));
      const hipHand: P = add(hip, [-2.6, -4]);
      const knee: P = add(hip, [10, 2]);
      const loose = freeArm(sF, 96 - bend * 40, 90 - bend * 30);
      const armF: Arm = onHip > 0.02 ? reach(sF, mix(loose[1], hipHand, onHip), [-1, 0.2]) : bend > 0.3 ? reach(sF, mix(loose[1], knee, bend), [0.4, 1]) : loose;
      return side({
        hip,
        neck,
        head,
        armN: reach(sh, hand, [0.4, 1]),
        armF,
        legN: plantLeg(hip, 56.5),
        legF: plantLeg(add(hip, off), 50.5),
        props: { N: { at: bottle, a: held ? ang : 0 } },
      });
    },
  }),
  /* Étirements : bras au ciel puis on descend vers les pieds. */
  stretch: () => ({
    timing: 'loop',
    cycle: 6.5,
    pose: (_t: number, p: number) => {
      const up = p < 0.15 ? ease(p / 0.15) : p < 0.35 ? 1 : p < 0.45 ? 1 - ease((p - 0.35) / 0.1) : 0;
      const fold = p < 0.42 ? 0 : p < 0.55 ? ease((p - 0.42) / 0.13) : p < 0.85 ? 1 : p < 0.97 ? 1 - ease((p - 0.85) / 0.12) : 0;
      const bob = p >= 0.55 && p < 0.85 ? Math.sin((p - 0.55) * Math.PI * 6.6) * 3 : 0;
      const hip: P = [59 - fold * 5, 53 - up * 1.4 + fold * 1.2];
      const lean = 2 - up * 7 + fold * (74 + bob);
      const neck = pol(hip, -90 + lean, L.T);
      const sh = mix(neck, hip, 0.09);
      const off: P = [-1.4, -0.7];
      const ua = up > 0 ? lerp(94, -82, up) : 94 + fold * 6;
      const fa = up > 0 ? lerp(88, -86, up) : 90 + fold * 6;
      return side({
        hip,
        neck,
        headTilt: -up * 14 + fold * 12,
        armN: freeArm(sh, ua, fa),
        armF: freeArm(add(sh, off), ua + 4, fa + 4),
        legN: plantLeg(hip, 60.5, ANK, [1, 0]),
        legF: plantLeg(add(hip, off), 56.5, ANK, [1, 0]),
      });
    },
  }),
} as Record<string, (o: Opts) => Def>);

/** Lit « pushup:knees:vest » → définition du mouvement. */
function build(anim: string): Def {
  const [name, ...opts] = anim.split(':');
  const make = PATTERNS[name] || PATTERNS.stand;
  return make(new Set(opts));
}

/** Position dans le mouvement (0 → 1) selon le rythme. */
function phaseT(def: Def, p: number): number {
  switch (def.timing) {
    case 'loop':
    case 'hold':
      return p;
    case 'neg':
      // montée rapide, descente lente (négatives)
      if (p < 0.15) return ease(p / 0.15);
      if (p < 0.25) return 1;
      if (p < 0.9) return 1 - ease((p - 0.25) / 0.65);
      return 0;
    case 'up':
    case 'pp':
    default:
      if (p < 0.4) return ease(p / 0.4);
      if (p < 0.5) return 1;
      if (p < 0.9) return 1 - ease((p - 0.5) / 0.4);
      return 0;
  }
}

/* ---------- Le corps : formes dessinées dans le repère de chaque segment ----------
   Repère d'un membre : origine à l'articulation du haut, +y le long du segment, +x côté « devant ».
   Repère du buste : origine aux hanches, -y vers le cou, +x côté ventre. Repère de la tête : +x vers le visage. */
const SH_ = {
  upper: 'M-3.4,-0.6 C-3.9,4 -3.2,10 -2.4,14.6 L2.4,14.6 C3.1,10 3.9,4 3.5,-0.6 C2.2,-3.2 -2.1,-3.2 -3.4,-0.6 Z',
  biceps: 'M0.5,2.8 C3.4,3.4 4.3,8.6 3,12.4 C2.3,13.7 0.8,13.3 0.5,11.7 C0.1,8.6 0,5.4 0.5,2.8 Z',
  triceps: 'M-0.4,1.6 C-3.7,2.4 -4.2,8.8 -2.9,13 C-2.1,13.9 -0.6,13.1 -0.4,11.4 C-0.1,8 -0.1,4.6 -0.4,1.6 Z',
  delt: 'M-3.9,0.8 C-4.5,-3.1 -1.6,-4.8 1,-4.4 C3.6,-4 4.6,-1.3 4,1.5 C3.3,4.5 1.6,6.8 0,7.4 C-1.9,6.6 -3.5,4.1 -3.9,0.8 Z',
  fore: 'M-2.8,-0.6 C-3.2,4 -2.4,9 -1.7,12.6 L1.7,12.6 C2.2,9 3.2,4 2.8,-0.6 C1.5,-2.3 -1.5,-2.3 -2.8,-0.6 Z',
  foreM: 'M0.2,0.8 C2.7,1.6 3.1,5.2 1.9,7.9 C1.2,8.7 0.3,7.7 0.2,6.4 C0,4.6 0,2.6 0.2,0.8 Z',
  thigh: 'M-4.7,-2.8 C-5.3,5 -4.5,13 -3.3,20.2 L3.2,20.2 C4,13 4.7,5 4.4,-2.8 Z',
  quad: 'M0.4,1 C4.1,1.8 4.9,9 3.9,15.6 C3.3,18.4 1.4,18.7 0.8,16.8 C0,12 -0.2,5.6 0.4,1 Z',
  ham: 'M-0.4,2 C-4.1,3 -4.7,10 -3.7,15.8 C-3.1,18.1 -1.2,18.3 -0.8,16.4 C-0.2,12 -0.1,6.4 -0.4,2 Z',
  shorts: 'M-5.1,-3 C-5.5,1 -5.3,4.6 -4.9,7.8 L4.7,7.8 C5,4.6 5.1,1 4.7,-3 Z',
  shin: 'M-3.2,-0.8 C-3.7,6 -2.9,13 -2,19.2 L2,19.2 C2.6,13 3.4,6 3.1,-0.8 Z',
  calf: 'M-0.6,1.2 C-4.3,2.5 -4.5,8.2 -2.5,11.9 C-1.7,12.9 -0.6,12.1 -0.5,10.6 C-0.3,7.6 -0.4,4.3 -0.6,1.2 Z',
  shoe: 'M2.6,-2.5 C3.5,0 3.5,3 2.2,5.5 C1.4,7.2 0,8 -1.3,7.8 L-2.5,7.6 L-2.5,-2.7 C-1,-3.8 1.5,-3.6 2.6,-2.5 Z',
  sole: 'M-2.5,-2.7 L-2.5,7.7 L-3.6,7.5 L-3.6,-2.6 Z',
  torso: 'M-2.4,-27.6 C-4.9,-26.4 -6.5,-23 -6.1,-19 C-5.7,-15.4 -3.9,-13 -3.7,-10.6 C-3.5,-7 -6.3,-3.2 -5.9,1 C-5.5,4.3 -2.4,5.3 0.2,4.7 C2.7,4.1 4.7,2 4.9,-1.2 C5.1,-5 4.5,-8.4 4.9,-12.2 C5.3,-14.6 6.7,-16.6 6.7,-19.8 C6.7,-23.4 4.5,-26.6 2.4,-27.6 Z',
  neck: 'M-2.3,-25 C-2.5,-28 -2.1,-30.4 -1.7,-32 L2.1,-32 C2.4,-30.4 2.6,-28 2.5,-25 Z',
  pec: 'M1.1,-24.6 C4.1,-24.6 6.7,-22.1 6.5,-19 C6.3,-17.2 4.7,-16.1 2.6,-16.3 C1.2,-16.5 0.6,-18.6 0.6,-20.6 C0.6,-22.4 0.6,-23.7 1.1,-24.6 Z',
  abs: 'M2.1,-15.2 h2.6 a1.1,1.1 0 0 1 1.1,1.1 v1.4 a1.1,1.1 0 0 1 -1.1,1.1 h-2.6 Z M2.1,-11.1 h2.4 a1.1,1.1 0 0 1 1.1,1.1 v1.4 a1.1,1.1 0 0 1 -1.1,1.1 h-2.4 Z M2.1,-7 h2.4 a1.1,1.1 0 0 1 1.1,1.1 v1.5 a1.1,1.1 0 0 1 -1.1,1.1 h-2.4 Z',
  obl: 'M-0.6,-14.2 C1.4,-13.1 2,-9 1.6,-4.6 C0.6,-3.8 -0.6,-4.6 -0.8,-6 C-1.2,-9 -1.2,-12 -0.6,-14.2 Z',
  lat: 'M-1.2,-24.2 C-4.7,-23.1 -6.1,-19.6 -5.5,-16.4 C-4.9,-13.6 -3.3,-12.2 -1.6,-12.6 C-0.6,-15 -0.4,-20 -1.2,-24.2 Z',
  low: 'M-1.8,-11.2 C-3.7,-10.1 -3.9,-6.6 -3.3,-4.6 C-2.5,-3.8 -1.4,-4.4 -1.2,-5.6 C-1,-7.4 -1.2,-9.5 -1.8,-11.2 Z',
  trap: 'M-1.6,-27.4 C-3.7,-26.8 -5.3,-25.5 -5.8,-23.6 C-4.1,-23.8 -2.2,-24.7 -0.7,-25.8 Z',
  glute: 'M-1,-2.6 C-4.3,-3.4 -6.5,-0.7 -6.1,2 C-5.7,4.5 -3,5.1 -1,4.1 C0,2.6 0,-0.6 -1,-2.6 Z',
  hips: 'M-6.1,-4.6 C-6.7,-1 -6.5,3 -5.5,5.6 L4.9,5.6 C5.5,3 5.5,-1 5.1,-4.6 C2,-5.6 -3,-5.6 -6.1,-4.6 Z',
  belt: 'M-6,-4.4 C-2,-5.3 2,-5.3 5,-4.4',
  vest: 'M-6.6,-24.4 C-6.9,-19 -6.4,-13 -5.2,-8.6 L5.4,-8.6 C6.6,-13 7.2,-19 6.7,-24 C4,-26.6 -3.6,-26.8 -6.6,-24.4 Z',
  head: 'M-5.6,-0.4 C-6,-4.7 -3.2,-7.1 0.2,-6.9 C3.6,-6.7 5.6,-4.5 5.7,-1.5 L6.5,0.3 L5.7,0.9 C5.7,2.6 5.1,4.3 3.7,5.1 C2.2,5.7 0.4,5.5 -1,4.9 C-3.8,4.1 -5.4,2.4 -5.6,-0.4 Z',
  hair: 'M-5.9,0.9 C-6.7,-4.4 -3.4,-7.7 0.4,-7.4 C3.5,-7.2 5.5,-5.5 5.9,-3 C3.9,-4.1 1.6,-4.3 -0.4,-3.7 C-2.4,-3.1 -3.7,-1 -3.9,1.7 C-4.7,1.7 -5.5,1.5 -5.9,0.9 Z',
  band: 'M-5.9,-2.5 C-2,-4.6 3,-4.7 5.9,-3.3 L5.8,-1.6 C3,-2.9 -2,-2.7 -5.8,-0.7 Z',
  knot: 'M-5.6,-1.8 C-7,-2.4 -8.4,-1.6 -8.8,-0.2 C-7.6,-0.6 -6.6,-0.4 -5.6,0 Z',
};
// vue de face : muscles centrés sur les membres
const FR_ = {
  biceps: 'M-1.9,3.4 C-2.9,6.4 -2.4,10.4 -0.8,12.6 C0.7,13 2.1,11 2.3,8.2 C2.5,5.8 1.5,3.6 0,3.2 C-0.8,3.1 -1.5,3.2 -1.9,3.4 Z',
  quad: 'M-3.4,3 C-4,8 -3.4,14 -1.4,18 C-0.2,18.8 1.4,18.2 2.1,16.4 C2.9,11.8 2.8,6.4 2.2,2.8 C0.6,1.6 -2.2,1.6 -3.4,3 Z',
  calf: 'M-2.8,1.6 C-3.9,4 -3.6,7.6 -2.4,10.2 C-1.8,7.6 -1.8,4 -2.8,1.6 Z M2.4,2.2 C3.3,4.6 3.1,7.6 2.1,9.6 C1.6,7 1.6,4.6 2.4,2.2 Z',
  foreM: 'M-2.2,0.4 C-2.6,3 -2,6 -0.7,7.8 C0.4,6.2 1.1,3.2 1,0.4 C0,-0.4 -1.4,-0.4 -2.2,0.4 Z',
  torso: 'M-2.3,-29 C-4.6,-27.8 -7.4,-26.8 -9.2,-26 C-11.4,-25.2 -11.8,-23 -10.9,-20.6 C-9.7,-17.6 -8.7,-14.6 -8.2,-12.2 C-7.4,-8 -6.6,-3.8 -6.7,-0.2 C-6.8,1.9 -7.4,3.7 -7.6,5.8 L0,5.8 L0,-29 Z',
  pec: 'M-0.5,-24.8 C-3.1,-25.8 -6.7,-25.8 -8.8,-24.2 C-9.6,-22 -8.9,-19.6 -7.1,-18.2 C-4.9,-17.2 -2.1,-17.4 -0.5,-18.4 Z',
  abs: 'M-3.9,-16.6 h3.2 v3.3 h-3.2 Z M-3.9,-12.8 h3.2 v3.3 h-3.2 Z M-3.9,-9 h3.2 v3.3 h-3.2 Z',
  obl: 'M-4.7,-15.6 C-6.5,-14.4 -7.4,-10.8 -7.1,-7.2 C-6.8,-4.2 -6,-1.8 -4.4,-0.4 C-4.2,-5.4 -4.3,-10.8 -4.7,-15.6 Z',
  trap: 'M-2.6,-28.6 C-4.7,-27.8 -6.7,-27 -8.3,-26.4 C-6.5,-25.7 -4.4,-25.8 -2.9,-26.6 Z',
  hips: 'M0,-0.6 L-7.1,-0.6 C-7.6,1.4 -7.9,3.4 -8,5.4 C-5,6.4 -2.4,6.6 0,6.2 Z',
  head: 'M0,-6.6 C3.2,-6.6 4.9,-4.1 4.8,-0.8 C4.7,2.4 2.9,4.6 0,4.7 C-2.9,4.6 -4.7,2.4 -4.8,-0.8 C-4.9,-4.1 -3.2,-6.6 0,-6.6 Z',
  hair: 'M-4.9,-0.4 C-5.3,-4.5 -3.2,-7.3 0,-7.3 C3.2,-7.3 5.3,-4.5 4.9,-0.4 C4.2,-2.4 2.4,-3.9 0,-3.8 C-2.4,-3.9 -4.2,-2.4 -4.9,-0.4 Z',
  band: 'M-4.8,-2.2 C-2.2,-3.6 2.2,-3.6 4.8,-2.2 L4.9,-0.8 C2.2,-2.2 -2.2,-2.2 -4.9,-0.8 Z',
};

/* ---------- Mannequin de profil (dessin v2) ----------
   Mêmes repères que les formes ci-dessus (origine à l'articulation du haut, +y le long du segment, +x devant),
   sans traits intérieurs : un contour commun entoure chaque groupe (corps, bras proche, membres éloignés),
   les articulations se fondent. */
const SV = {
  torso: 'M-2.4,-27.6 C-3.8,-27 -4.9,-26 -5.6,-24.4 C-6.7,-22.6 -6.9,-19.6 -6.4,-16.6 C-5.9,-13.6 -4.8,-11.4 -4.7,-8.6 C-4.6,-6.2 -5.8,-3.6 -6,-0.6 C-6.1,2 -5.6,3.8 -4.8,4.8 L4.6,4.8 C5.4,3 5.4,0.4 5.1,-2 C4.8,-5 5.2,-8.6 5.6,-11.6 C6.1,-14.4 7.3,-16.8 7.3,-19.8 C7.3,-23.2 5.4,-25.8 2.3,-27.4 Z',
  neck: 'M-2.5,-25 C-2.7,-28.2 -2.4,-30.6 -1.9,-32.6 L2.2,-32.6 C2.6,-30.6 2.8,-28.2 2.6,-25 Z',
  pec: 'M1.6,-25.2 C4.8,-25 7.1,-22.6 7,-19.6 C6.9,-17.6 5.4,-16.4 3.2,-16.6 C1.8,-16.8 1.1,-18.8 1.1,-20.8 C1.1,-22.6 1.1,-24.1 1.6,-25.2 Z',
  abs: 'M2.7,-15.2 h2.2 a1.2,1.2 0 0 1 1,1.3 v1.2 a1.1,1.1 0 0 1 -1.1,1.1 h-2.1 Z M2.6,-11 h2.1 a1.1,1.1 0 0 1 1.1,1.1 v1.3 a1.1,1.1 0 0 1 -1.1,1.1 h-2.1 Z M2.6,-6.8 h2 a1.1,1.1 0 0 1 1.1,1.1 v1.4 a1.1,1.1 0 0 1 -1.1,1.1 h-2 Z',
  obl: 'M-0.4,-14.4 C1.6,-13.2 2.1,-9 1.7,-4.6 C0.7,-3.8 -0.5,-4.6 -0.7,-6 C-1.1,-9 -1.1,-12.2 -0.4,-14.4 Z',
  lat: 'M-1.4,-24.4 C-5.2,-23.3 -6.6,-19.6 -6,-16.2 C-5.4,-13.4 -3.6,-12 -1.8,-12.4 C-0.8,-15 -0.6,-20.2 -1.4,-24.4 Z',
  low: 'M-1.9,-11.2 C-3.8,-10 -4,-6.6 -3.4,-4.6 C-2.6,-3.8 -1.5,-4.4 -1.3,-5.6 C-1.1,-7.4 -1.3,-9.5 -1.9,-11.2 Z',
  trap: 'M-1.6,-27.6 C-3.8,-27 -5.4,-25.7 -6,-23.6 C-4.2,-23.8 -2.2,-24.8 -0.7,-26 Z',
  hips: 'M-6.4,-4.8 C-7,-1 -6.8,3 -5.7,5.8 L5.3,5.8 C5.9,3 5.9,-1 5.5,-4.8 C2.2,-5.9 -3.2,-5.9 -6.4,-4.8 Z',
  belt: 'M-6.3,-4.4 C-2.2,-5.4 2.2,-5.4 5.4,-4.4',
  glute: 'M-1.2,-2.4 C-4.5,-3.2 -6.6,-0.5 -6.2,2.1 C-5.8,4.5 -3.1,5.1 -1.1,4.1 C-0.1,2.6 -0.1,-0.5 -1.2,-2.4 Z',
  chest: 'M1.2,-16.9 C3,-16 5.2,-16 6.6,-17.1 M1.6,-15.4 C1.7,-11 1.8,-7 1.9,-3.6',
  upper: 'M-3.5,0 C-3.5,-2.1 -1.8,-3.6 0,-3.6 C1.9,-3.6 3.6,-2.1 3.6,0.2 C3.9,4.2 3.3,9.8 2.6,14.5 C2.4,16.1 1.2,17 0,17 C-1.2,17 -2.4,16.1 -2.6,14.5 C-3.4,9.8 -3.8,4.2 -3.5,0 Z',
  biceps: 'M0.6,2.4 C3.6,3 4.1,8.4 3,12.2 C2.3,13.4 1,13 0.7,11.6 C0.3,8.6 0.2,5.2 0.6,2.4 Z',
  triceps: 'M-0.4,1.4 C-3.8,2.2 -4.1,8.6 -2.9,12.8 C-2.1,13.6 -0.7,12.8 -0.5,11.2 C-0.2,7.8 -0.1,4.4 -0.4,1.4 Z',
  delt: 'M-3.6,0.4 C-4,-3 -1.6,-4.3 0.8,-4 C3.4,-3.7 4.3,-1.4 3.8,1.3 C3.2,4.1 1.6,6.2 0.1,6.8 C-1.8,6.1 -3.2,3.7 -3.6,0.4 Z',
  fore: 'M-2.7,-0.4 C-2.8,-2 -1.5,-3 0,-3 C1.6,-3 2.9,-2 2.9,-0.2 C3.3,3.6 2.6,8.2 1.8,12 L-1.8,12 C-2.4,8.2 -3.1,3.6 -2.7,-0.4 Z',
  foreM: 'M0.3,0.6 C2.9,1.4 3.2,5 2.1,7.8 C1.4,8.6 0.4,7.6 0.3,6.4 C0.1,4.6 0.1,2.6 0.3,0.6 Z',
  hand: 'M-1.9,11.2 C-2.4,13 -2.3,15.3 -1.6,16.9 C-1.1,17.9 0.6,18 1.3,17.1 C1.9,16.1 2,14.7 1.9,13.7 C2.6,14 3.1,14.6 3.5,15.3 C3.9,15.5 4.3,15.1 4.1,14.5 C3.6,13.2 2.7,11.9 1.8,11.2 Z',
  fist: 'M-2,11.1 C-2.7,12.5 -2.7,14.8 -1.9,16 C-1,17 1.4,17 2.3,16 C3.1,15.1 3.1,13.6 2.7,12.7 L1.8,11.1 Z',
  knuckles: 'M-1.4,15.2 C-0.2,15.9 1.2,15.9 2.2,15.2',
  thigh: 'M-5.3,-2.8 C-5.9,4.6 -5,12.4 -3.5,19.6 C-3.2,21.7 -1.7,22.9 0,22.9 C1.8,22.9 3.3,21.7 3.5,19.6 C4.5,12.4 5.4,4.6 5,-2.8 Z',
  quad: 'M0.6,1.2 C4.6,2 5.4,9.4 4.3,15.8 C3.6,18.4 1.7,18.8 1,16.8 C0.2,12 0,5.8 0.6,1.2 Z',
  ham: 'M-0.6,2 C-4.6,3 -5.3,10.2 -4.1,15.8 C-3.4,18.1 -1.4,18.3 -0.9,16.4 C-0.3,12 -0.2,6.4 -0.6,2 Z',
  shorts: 'M-5.7,-3 C-6.1,1 -5.9,4.8 -5.5,8.4 C-1.9,9.1 1.9,9.1 5.3,8.2 C5.6,4.6 5.7,1 5.3,-3 Z',
  stripe: 'M4.8,-2.2 C5.1,1.8 5.1,5 4.8,7.7',
  shin: 'M-3.2,-1 C-3.4,-2.7 -1.7,-3.6 0,-3.6 C1.7,-3.6 3.3,-2.7 3.2,-1 C3.4,5 2.6,12.4 2,19.6 L-2,19.6 C-2.8,15.6 -4,11 -4.3,7.4 C-4.5,4.8 -3.9,1.8 -3.2,-1 Z',
  calf: 'M-0.8,1.6 C-4.6,3 -4.9,8.6 -2.8,12.2 C-1.9,13.1 -0.8,12.3 -0.7,10.8 C-0.5,7.8 -0.6,4.6 -0.8,1.6 Z',
  sock: 'M-2.2,16.6 L2.1,16.6 L1.9,19.8 L-2,19.8 Z',
  // basket dessinée « à plat » (x vers l'avant, y vers le bas, sol à y = 2,6), tournée pour le repère du pied
  sole: 'M-3.2,1 C-3.4,2 -3,2.6 -2,2.6 L8.2,2.6 C9.3,2.6 9.8,1.9 9.6,1 Z',
  shoe: 'M-2.9,-2.9 C-1.6,-3.7 0.9,-3.7 1.9,-2.7 C3.4,-2.3 5.2,-1.9 6.9,-1.5 C8.8,-1.1 9.8,-0.1 9.6,1.1 L-3.2,1.1 C-3.5,-0.3 -3.4,-1.7 -2.9,-2.9 Z',
  heel: 'M-3.2,1.1 C-3.5,-0.3 -3.4,-1.6 -2.9,-2.8 C-2.2,-3.2 -1.4,-3.4 -0.6,-3.4 C-0.1,-1.2 -0.4,0.2 -1,1.1 Z',
  toe: 'M6.4,-1.5 C8.4,-1.2 9.7,-0.2 9.6,1 L6.6,1 C6.1,0 6.1,-0.9 6.4,-1.5 Z',
  shoeSt: 'M1.2,0.6 L3.2,-1.9 M2.9,0.6 L4.9,-1.6',
  laces: 'M2.2,-2.6 L3.2,-2 M3.5,-2.2 L4.5,-1.6 M4.8,-1.8 L5.7,-1.2',
  // tête : origine au centre, +x le visage
  head: 'M-6,-0.6 C-6.4,-5.2 -3.4,-7.6 0.2,-7.5 C3.8,-7.4 6,-5.2 6.1,-1.9 C6.3,-1.3 6.6,-0.6 7.1,0.4 C7.3,0.9 7,1.2 6.4,1.3 C6.5,2.1 6.5,2.9 6.2,3.5 C6.3,4.2 5.7,4.9 4.9,5.2 C3.6,5.9 1.9,6 0.4,5.6 C-2.8,4.8 -5.6,3 -6,-0.6 Z',
  hair: 'M-6.2,0.4 C-7,-4.8 -3.6,-8.2 0.4,-8 C3.6,-7.9 5.8,-6.2 6.2,-3.6 C4.4,-4.8 2.2,-5.1 0,-4.6 C-2,-4.1 -3.6,-2.2 -3.9,0.4 C-4.8,1 -5.7,1 -6.2,0.4 Z',
  band: 'M-6.3,-2.8 C-2,-5.2 3.4,-5.3 6.3,-3.6 L6.2,-1.7 C3.2,-3.1 -2,-2.9 -6.2,-0.8 Z',
  ribbons: 'M0.2,-0.4 C-1.6,0 -3.4,1.2 -4.6,3.3 C-3.7,3.1 -2.8,3.4 -2.2,3.9 C-1.5,2.4 -0.6,1.2 0.6,0.5 Z M0,0.2 C-0.9,1.7 -1.5,3.8 -1.6,6.1 C-1,5.6 -0.2,5.6 0.4,6 C0.3,3.9 0.4,2 0.9,0.6 Z',
  ear: 'M-1.4,-1.2 C-0.2,-1.3 0.4,0.2 0.1,1.4 C-0.2,2.5 -1.4,2.8 -2.1,2.1 C-2.7,1.3 -2.6,-1 -1.4,-1.2 Z',
  earIn: 'M-1.4,-0.3 C-0.7,0.1 -0.6,1 -1.1,1.6',
  eye: 'M3.1,-1 C3.5,-1.7 4.6,-1.7 5,-1 C4.6,-0.4 3.5,-0.4 3.1,-1 Z',
  brow: 'M2.7,-2.8 C3.6,-3.4 4.6,-3.3 5.4,-2.7',
  smile: 'M4.3,3.1 C4.9,3.6 5.6,3.5 6,3',
  nose: 'M6.5,0.5 C6.4,0.9 6.1,1.2 5.7,1.2',
};
/** Basket : du dessin « à plat » au repère du pied (cheville → pointe à 15,7° sous l'horizontale). */
const SHOE_TF = 'rotate(74.3)';
/** Nœud du bandeau, dans le repère de la tête. */
const KNOT: P = [-6.1, -1.9];

type Refs = Record<string, SVGElement | null>;

function setLine(el: SVGElement | null, a: P, b: P) {
  if (!el) return;
  el.setAttribute('x1', a[0].toFixed(2));
  el.setAttribute('y1', a[1].toFixed(2));
  el.setAttribute('x2', b[0].toFixed(2));
  el.setAttribute('y2', b[1].toFixed(2));
}
function setTf(el: SVGElement | null | undefined, at: P, a = 0, sy = 1) {
  el?.setAttribute('transform', `translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${a.toFixed(1)})${sy !== 1 ? ` scale(1 ${sy.toFixed(3)})` : ''}`);
}

/** Applique une pose au dessin (et à la copie qui dessine le contour, clé + « O »). */
function paint(r: Refs, pose: Pose, now = 0) {
  const T = (k: string, at: P, a = 0, sy = 1) => {
    setTf(r[k], at, a, sy);
    setTf(r[k + 'O'], at, a, sy);
  };
  const PL = (k: string, a: P, c: P) => T(k, a, angOf(a, c) - 90);
  const tdir = angOf(pose.hip, pose.neck);
  const tlen = Math.hypot(pose.neck[0] - pose.hip[0], pose.neck[1] - pose.hip[1]);
  T('torso', pose.hip, tdir + 90, tlen / L.T);
  const ha = angOf(pose.neck, pose.head) + 90;
  T('head', pose.head, ha);
  // rubans du bandeau : ils pendent vers le sol (on compense l'inclinaison de la tête) et flottent un peu
  const rib = `rotate(${(-ha * 0.85 + (now ? Math.sin(now / 260) * 6 - 2 : 0)).toFixed(1)})`;
  r.rib?.setAttribute('transform', rib);
  r.ribO?.setAttribute('transform', rib);
  for (const s of ['N', 'F'] as const) {
    const leg = s === 'N' ? pose.legN : pose.legF;
    const arm = s === 'N' ? pose.armN : pose.armF;
    PL('thigh' + s, s === 'N' ? pose.hipN : pose.hipF, leg.k);
    PL('shin' + s, leg.k, leg.a);
    PL('foot' + s, leg.a, leg.t);
    PL('upper' + s, s === 'N' ? pose.sN : pose.sF, arm[0]);
    PL('fore' + s, arm[0], arm[1]);
    // main posée au sol (pompes, gainage) : à plat, doigts vers l'avant
    const hk = r['hand' + s];
    if (hk && !hk.hasAttribute('data-grip')) {
      const flat = arm[1][1] > G - 4.5;
      const tf = flat ? `rotate(${(-angOf(arm[0], arm[1])).toFixed(1)} 0 11.2) translate(0 11.2) scale(0.72 1) translate(0 -11.2)` : '';
      hk.setAttribute('transform', tf);
      r['hand' + s + 'O']?.setAttribute('transform', tf);
    }
    // main derrière la tête (abdos) : cachée, elle passerait devant le visage
    const hidden = Math.hypot(arm[1][0] - pose.head[0], arm[1][1] - pose.head[1]) < 7.5 ? '0' : '1';
    r['hand' + s]?.setAttribute('opacity', hidden);
    r['hand' + s + 'O']?.setAttribute('opacity', hidden);
  }
  for (const k of ['N', 'F', 'C'] as const) {
    const p = pose.props?.[k];
    if (p && r['prop' + k]) setTf(r['prop' + k], p.at, p.a || 0);
  }
  if (pose.band && r.bandl) setLine(r.bandl, pose.band[0], pose.band[1]);
  if (r.shadow) {
    const x = (pose.legN.a[0] + pose.legF.a[0] + pose.hip[0] * 2) / 4;
    const air = pose.air || 0;
    r.shadow.setAttribute('cx', x.toFixed(1));
    r.shadow.setAttribute('rx', (17 - air * 0.6).toFixed(1));
    r.shadow.setAttribute('opacity', (0.5 - air * 0.02).toFixed(2));
  }
}

/* ---------- Boucle d'animation partagée ---------- */
const subs = new Set<(now: number) => void>();
let raf = 0;
function loop(now: number) {
  subs.forEach((f) => f(now));
  raf = subs.size ? requestAnimationFrame(loop) : 0;
}
function subscribe(f: (now: number) => void) {
  subs.add(f);
  if (!raf) raf = requestAnimationFrame(loop);
  return () => {
    subs.delete(f);
  };
}

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* ---------- Décor ---------- */
function SceneItem({ s }: { s: Scene }) {
  const w = s.w || 30;
  switch (s.k) {
    case 'bench':
      return (
        <g className="ath-gear">
          <rect x={s.x} y={s.y} width={w} height={4.5} rx={2} className="ath-pad" />
          <rect x={s.x + 3} y={s.y + 4.5} width={2.6} height={G - s.y - 4.5} rx={1} />
          <rect x={s.x + w - 5.6} y={s.y + 4.5} width={2.6} height={G - s.y - 4.5} rx={1} />
        </g>
      );
    case 'incline':
      return (
        <g className="ath-gear">
          <rect x={s.x + w * 0.55} y={s.y} width={w * 0.45} height={4.5} rx={2} className="ath-pad" />
          <rect x={s.x} y={s.y} width={w * 0.62} height={4.5} rx={2} className="ath-pad" transform={`rotate(-30 ${s.x + w * 0.58} ${s.y + 2})`} />
          <rect x={s.x + w * 0.6} y={s.y + 4.5} width={2.6} height={G - s.y - 4.5} rx={1} />
          <rect x={s.x + w - 4} y={s.y + 4.5} width={2.6} height={G - s.y - 4.5} rx={1} />
        </g>
      );
    case 'pullbar':
      return (
        <g className="ath-gear">
          <rect x={s.x} y={s.y - 1.6} width={w} height={3.2} rx={1.6} className="ath-metal" />
          <rect x={s.x - 2} y={s.y - 4} width={3} height={G - s.y + 4} rx={1.2} />
          <rect x={s.x + w - 1} y={s.y - 4} width={3} height={G - s.y + 4} rx={1.2} />
        </g>
      );
    case 'lowbar':
      return (
        <g className="ath-gear">
          <rect x={s.x} y={s.y - 1.5} width={w} height={3} rx={1.5} className="ath-metal" />
          <rect x={s.x + 1} y={s.y} width={2.6} height={G - s.y} rx={1} />
          <rect x={s.x + w - 3.6} y={s.y} width={2.6} height={G - s.y} rx={1} />
        </g>
      );
    case 'dipbar':
      return (
        <g className="ath-gear">
          <rect x={s.x} y={s.y - 1.5} width={w} height={3.2} rx={1.6} className="ath-metal" />
          <rect x={s.x + 2} y={s.y} width={2.6} height={G - s.y} rx={1} />
          <rect x={s.x + w - 4.6} y={s.y} width={2.6} height={G - s.y} rx={1} />
        </g>
      );
    case 'wall':
      return <rect x={s.x} y={-8} width={6} height={G + 8} rx={1.5} className="ath-wall" />;
    case 'chair':
      return (
        <g className="ath-gear">
          <rect x={s.x} y={s.y} width={18} height={3.6} rx={1.5} className="ath-pad" />
          <rect x={s.x} y={s.y - 22} width={3} height={22} rx={1.5} />
          <rect x={s.x + 1} y={s.y + 3.6} width={2.4} height={G - s.y - 3.6} rx={1} />
          <rect x={s.x + 14.6} y={s.y + 3.6} width={2.4} height={G - s.y - 3.6} rx={1} />
        </g>
      );
    case 'step':
    case 'box':
      return <rect x={s.x} y={s.y} width={w} height={G - s.y} rx={2} className="ath-box" />;
    case 'blocks':
      return (
        <g className="ath-box">
          <rect x={s.x} y={s.y} width={10} height={G - s.y} rx={1.5} />
        </g>
      );
    case 'mat':
      return <rect x={s.x} y={G - 1.2} width={92} height={2.4} rx={1.2} className="ath-mat" />;
    case 'pad':
      return <rect x={s.x} y={G - 2.4} width={22} height={2.8} rx={1.4} className="ath-mat" />;
    case 'anchor':
      return <rect x={s.x} y={s.y} width={7} height={G - s.y} rx={1.5} className="ath-gear-b" />;
    case 'post':
      return <rect x={s.x - 1.5} y={s.y} width={3} height={G - s.y} rx={1.2} className="ath-gear-b" />;
    default:
      return null;
  }
}

function PropShape({ k }: { k: Kind }) {
  switch (k) {
    case 'db':
      return (
        <g className="ath-db">
          <circle cx={1.3} cy={-1} r={3.6} className="ath-db-back" />
          <circle r={3.6} />
          <circle r={1.3} className="ath-db-hub" />
        </g>
      );
    case 'bigdb':
      return (
        <g className="ath-db">
          <circle cx={1.4} cy={-1.1} r={4.6} className="ath-db-back" />
          <circle r={4.6} />
          <circle r={1.5} className="ath-db-hub" />
        </g>
      );
    case 'dbside':
      return (
        <g className="ath-db">
          <rect x={-5} y={-0.8} width={10} height={1.6} rx={0.8} className="ath-db-hub" />
          <rect x={-6.2} y={-3.2} width={3} height={6.4} rx={1} />
          <rect x={3.2} y={-3.2} width={3} height={6.4} rx={1} />
        </g>
      );
    case 'plate':
      return (
        <g className="ath-plate">
          <circle cx={1.6} cy={-1.2} r={8.6} className="ath-plate-back" />
          <circle r={8.6} />
          <circle r={5.4} className="ath-plate-ring" />
          <circle r={1.5} className="ath-db-hub" />
        </g>
      );
    case 'kb':
      return (
        <g className="ath-kb">
          <path d="M-2.6,-3.2 A2.8,2.8 0 0 1 2.6,-3.2" className="ath-kb-handle" />
          <circle cy={1.8} r={4.4} />
        </g>
      );
    case 'bottle':
      return (
        <g className="ath-bottle">
          <rect x={-2.2} y={-5.2} width={4.4} height={10.4} rx={1.8} className="ath-bottle-body" />
          <rect x={-2.2} y={-1.4} width={4.4} height={3.2} className="ath-bottle-label" />
          <rect x={-1.3} y={-7.4} width={2.6} height={2.6} rx={0.7} className="ath-bottle-cap" />
        </g>
      );
    default:
      return null;
  }
}

/** Mannequin qui réalise un mouvement en boucle. */
export function Athlete({
  anim,
  muscles = [],
  tempo = 3,
  size = 160,
  t0,
  paused = false,
  phase,
  mirror = false,
  bare = false,
  fit = true,
  className = '',
  label,
}: {
  anim: string;
  muscles?: MuscleId[];
  tempo?: number;
  size?: number;
  t0?: number; // départ de l'animation (ms, horloge performance) pour se caler sur un chrono
  paused?: boolean;
  phase?: number; // image fixe à cette position du cycle (0 → 1)
  mirror?: boolean; // vu de l'autre côté (côté gauche d'un exercice unilatéral, marche vers la gauche)
  bare?: boolean; // sans son matériel (posé dans la salle de sport, qui le dessine)
  fit?: boolean; // cadrage au plus près (sinon cadre fixe, pour la salle de sport)
  className?: string;
  label?: string;
}) {
  const id = 'at' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const def = useMemo(() => build(anim), [anim]);
  const front = useMemo(() => !!def.pose(0, 0).front, [def]);
  // mains : poing fermé quand il tient une charge, une barre ou un élastique
  const grip = !!(def.props?.N || def.props?.F || def.props?.C || def.band || (def.scene || []).some((sc) => ['pullbar', 'lowbar', 'dipbar', 'post', 'anchor'].includes(sc.k)));
  // cadrage : on coupe le vide au-dessus des exercices au sol
  const top = useMemo(() => {
    let min = 99;
    for (let i = 0; i <= 8; i++) {
      const p = i / 8;
      const ps = def.pose(phaseT(def, p), p);
      const pts: P[] = [ps.head, ps.neck, ps.hip, ...ps.armN, ...ps.armF, ps.legN.k, ps.legN.a, ps.legN.t, ps.legF.k, ps.legF.a, ps.legF.t];
      for (const pt of pts) min = Math.min(min, pt[1]);
      for (const k of ['N', 'F', 'C'] as const) if (ps.props?.[k]) min = Math.min(min, ps.props[k]!.at[1] - 4);
    }
    for (const sc of def.scene || []) min = Math.min(min, sc.k === 'wall' ? -8 : sc.k === 'chair' ? sc.y - 22 : sc.y);
    return fit ? Math.max(-8, Math.min(40, Math.floor(min - 10))) : -10;
  }, [def, fit]);
  const vh = 98 - top;
  const refs = useRef<Refs>({});
  const root = useRef<SVGSVGElement>(null);
  const start = useRef(t0 ?? (typeof performance !== 'undefined' ? performance.now() : 0));
  if (t0 !== undefined) start.current = t0;
  const cycle = def.cycle || Math.max(1, tempo);
  const set = useMemo(() => {
    const cache: Record<string, (el: SVGElement | null) => void> = {};
    return (k: string) =>
      (cache[k] ||= (el: SVGElement | null) => {
        refs.current[k] = el;
      });
  }, []);

  useLayoutEffect(() => {
    const draw = (now: number) => {
      const p = (((now - start.current) / 1000 / cycle) % 1 + 1) % 1;
      paint(refs.current, def.pose(phaseT(def, p), p), now);
    };
    if (phase !== undefined) {
      paint(refs.current, def.pose(phaseT(def, phase), phase));
      return;
    }
    // image fixe : position la plus parlante du mouvement
    if (reduced()) {
      paint(refs.current, def.pose(def.timing === 'loop' ? 0.25 : 1, 0.25));
      return;
    }
    draw(performance.now());
    if (paused) return;
    let visible = true;
    let unsub: (() => void) | null = null;
    let last = 0;
    const tick = (now: number) => {
      if (now - last < 30) return;
      last = now;
      draw(now);
    };
    const on = () => {
      if (!unsub && visible) unsub = subscribe(tick);
    };
    const off = () => {
      unsub?.();
      unsub = null;
    };
    const io =
      typeof IntersectionObserver !== 'undefined' && root.current
        ? new IntersectionObserver((ents) => {
            visible = ents.some((e) => e.isIntersecting);
            if (visible) on();
            else off();
          })
        : null;
    if (io && root.current) io.observe(root.current);
    on();
    return () => {
      off();
      io?.disconnect();
    };
  }, [def, cycle, paused, phase]);

  const lim = `url(#${id}-lim)`;
  const hot = `url(#${id}-on)`;
  // un muscle : coloré s'il est ciblé
  const M = (m: MuscleId, d: string, extra = '') => {
    const on = muscles.includes(m);
    return <path d={d} className={`a-m${on ? ' on' : ''}${extra}`} style={on ? { fill: hot } : undefined} />;
  };
  const F = front ? FR_ : null;

  const Leg = (s: 'N' | 'F') => (
    <g key={'leg' + s}>
      <g ref={set('thigh' + s)}>
        <g transform="scale(1.16 1)">
        <path d={SH_.thigh} className="a-skin" style={{ fill: lim }} />
        {F ? M('quadriceps', F.quad) : (
          <>
            {M('quadriceps', SH_.quad)}
            {M('ischios', SH_.ham)}
          </>
        )}
        <path d={SH_.shorts} className="a-shorts" style={{ fill: `url(#${id}-sh)` }} />
        <path d={F ? 'M-4.6,-2 C-4.9,1.6 -4.8,4.8 -4.5,7.4' : 'M4.2,-2.4 C4.5,1.6 4.5,4.8 4.2,7.4'} className="a-stripe" />
        </g>
      </g>
      <g ref={set('shin' + s)}>
        <g transform="scale(1.14 1)">
        <path d={SH_.shin} className="a-skin" style={{ fill: lim }} />
        <circle r={3.2} className="a-skin a-knee" style={{ fill: lim }} />
        {F ? M('mollets', F.calf) : M('mollets', SH_.calf)}
        {F ? (
          <>
            <path d="M-2.8,17.8 L2.7,17.8 C3.9,19.1 4.4,20.6 4.3,22.2 L-4.1,22.2 C-4.6,20.6 -4,19.1 -2.8,17.8 Z" className="a-shoe" />
            <path d="M-4.2,21.8 L4.4,21.8 L4.3,23.6 L-4.1,23.6 Z" className="a-sole" />
            <path d="M-1.6,19.4 L1.6,19.4" className="a-lace" />
          </>
        ) : null}
        </g>
      </g>
      {F ? (
        <g ref={set('foot' + s)} />
      ) : (
        <g ref={set('foot' + s)}>
          <path d={SH_.sole} className="a-sole" />
          <path d={SH_.shoe} className="a-shoe" />
          <path d="M0.4,0.2 L2.3,3.4" className="a-lace" />
        </g>
      )}
    </g>
  );
  const Arm = (s: 'N' | 'F') => (
    <g key={'arm' + s}>
      <g ref={set('upper' + s)}>
        <g transform="scale(1.2 1)">
        <path d={SH_.upper} className="a-skin" style={{ fill: lim }} />
        {F ? M('biceps', F.biceps) : (
          <>
            {M('biceps', SH_.biceps)}
            {M('triceps', SH_.triceps)}
          </>
        )}
        {M('epaules', SH_.delt, ' a-delt')}
        </g>
      </g>
      <g ref={set('fore' + s)}>
        <g transform="scale(1.15 1)">
        <circle r={2.7} className="a-skin" style={{ fill: lim }} />
        <path d={SH_.fore} className="a-skin" style={{ fill: lim }} />
        {M('avant-bras', F ? F.foreM : SH_.foreM)}
        <ellipse cy={13.6} rx={2.3} ry={2.7} className="a-skin a-hand" style={{ fill: lim }} />
        </g>
      </g>
    </g>
  );
  const Torso = () =>
    F ? (
      <g ref={set('torso')}>
        <path d="M-2.3,-25 C-2.5,-28 -2.1,-30.4 -1.7,-32 L1.7,-32 C2.1,-30.4 2.5,-28 2.3,-25 Z" className="a-skin" style={{ fill: lim }} />
        {[1, -1].map((k) => (
          <g key={k} transform={`scale(${k} 1)`}>
            <path d={F.torso} className="a-skin" style={{ fill: `url(#${id}-tor)` }} />
            {M('trapezes', F.trap)}
            {M('pecs', F.pec)}
            {M('obliques', F.obl)}
            {M('abdos', F.abs)}
            <path d={F.hips} className="a-shorts" style={{ fill: `url(#${id}-sh)` }} />
          </g>
        ))}
        <path d="M0,-24.6 V-18.6" className="a-line" />
        <path d="M-6.6,-0.2 H6.6" className="a-belt" />
        {def.vest ? <path d={SH_.vest} className="a-vest" transform="scale(1.3 1)" /> : null}
      </g>
    ) : (
      <g ref={set('torso')}>
        <g transform="scale(1.12 1)">
        <path d={SH_.neck} className="a-skin" style={{ fill: lim }} />
        <path d={SH_.torso} className="a-skin" style={{ fill: `url(#${id}-tor)` }} />
        {M('trapezes', SH_.trap)}
        {M('dos', SH_.lat)}
        {M('lombaires', SH_.low)}
        {M('pecs', SH_.pec)}
        {M('obliques', SH_.obl)}
        {M('abdos', SH_.abs)}
        <path d={SH_.hips} className="a-shorts" style={{ fill: `url(#${id}-sh)` }} />
        <path d={SH_.belt} className="a-belt" />
        {M('fessiers', SH_.glute, ' a-glute')}
        {def.vest ? <path d={SH_.vest} className="a-vest" /> : null}
        </g>
      </g>
    );
  const Head = () =>
    F ? (
      <g ref={set('head')}>
        <ellipse cx={-4.9} cy={-0.4} rx={0.9} ry={1.5} className="a-skin" style={{ fill: lim }} />
        <ellipse cx={4.9} cy={-0.4} rx={0.9} ry={1.5} className="a-skin" style={{ fill: lim }} />
        <path d={F.head} className="a-skin" style={{ fill: `url(#${id}-head)` }} />
        <path d={F.hair} className="a-hair" />
        <path d={F.band} className="a-band" />
        <circle cx={-1.7} cy={0.2} r={0.62} className="a-dot" />
        <circle cx={1.7} cy={0.2} r={0.62} className="a-dot" />
        <path d="M-1,2.4 Q0,3.1 1,2.4" className="a-face" />
      </g>
    ) : (
      <g ref={set('head')}>
        <path d={SH_.head} className="a-skin" style={{ fill: `url(#${id}-head)` }} />
        <path d={SH_.hair} className="a-hair" />
        <ellipse cx={-1.4} cy={0.6} rx={1.1} ry={1.6} className="a-skin a-ear" style={{ fill: lim }} />
        <path d={SH_.knot} className="a-band" />
        <path d={SH_.band} className="a-band" />
        <circle cx={3.5} cy={-0.9} r={0.68} className="a-dot" />
        <path d="M3.5,2.7 Q4.4,3.1 5,2.6" className="a-face" />
      </g>
    );

  /* ----- Vue de profil (v2) : chaque groupe est dessiné deux fois, contour puis couleurs ----- */
  const R_ = (k: string, ol: boolean) => set(k + (ol ? 'O' : ''));
  const skin = (d: string, ol: boolean, fill = lim) => <path d={d} className={ol ? 'a-ol' : 'a-sk'} style={ol ? undefined : { fill }} />;
  const MM = (m: MuscleId, d: string) => {
    const on = muscles.includes(m);
    return <path d={d} className={`a-mm${on ? ' on' : ''}`} style={on ? { fill: hot } : undefined} />;
  };
  const shorts = (d: string, ol: boolean) => <path d={d} className={ol ? 'a-ol' : 'a-shorts'} style={ol ? undefined : { fill: `url(#${id}-sh)` }} />;
  const LegS = (s: 'N' | 'F', ol: boolean) => (
    <g key={'leg' + s + ol}>
      <g ref={R_('thigh' + s, ol)}>
        {skin(SV.thigh, ol)}
        {ol ? null : (
          <>
            {MM('quadriceps', SV.quad)}
            {MM('ischios', SV.ham)}
          </>
        )}
        {shorts(SV.shorts, ol)}
        {ol ? null : <path d={SV.stripe} className="a-stripe" />}
      </g>
      <g ref={R_('shin' + s, ol)}>
        {skin(SV.shin, ol)}
        {ol ? null : (
          <>
            {MM('mollets', SV.calf)}
            <path d={SV.sock} className="a-sock" />
          </>
        )}
      </g>
      <g ref={R_('foot' + s, ol)}>
        <g transform={SHOE_TF}>
          {ol ? (
            <>
              <path d={SV.shoe} className="a-ol" />
              <path d={SV.sole} className="a-ol" />
            </>
          ) : (
            <>
              <path d={SV.shoe} className="a-shoe2" />
              <path d={SV.toe} className="a-toe" />
              <path d={SV.heel} className="a-heel" />
              <path d={SV.sole} className="a-sole2" />
              <path d={SV.shoeSt} className="a-shoe-st" />
              <path d={SV.laces} className="a-laces" />
            </>
          )}
        </g>
      </g>
    </g>
  );
  const ArmS = (s: 'N' | 'F', ol: boolean) => (
    <g key={'arm' + s + ol}>
      <g ref={R_('upper' + s, ol)}>
        {skin(SV.upper, ol)}
        {ol ? null : (
          <>
            {MM('biceps', SV.biceps)}
            {MM('triceps', SV.triceps)}
            {MM('epaules', SV.delt)}
          </>
        )}
      </g>
      <g ref={R_('fore' + s, ol)}>
        {skin(SV.fore, ol)}
        {ol ? null : MM('avant-bras', SV.foreM)}
        <g ref={R_('hand' + s, ol)} data-grip={grip ? '' : undefined}>
          {skin(grip ? SV.fist : SV.hand, ol)}
          {!ol && grip ? <path d={SV.knuckles} className="a-def" /> : null}
        </g>
      </g>
    </g>
  );
  const TorsoS = (ol: boolean) => (
    <g ref={R_('torso', ol)} key={'torso' + ol}>
      {skin(SV.neck, ol)}
      {skin(SV.torso, ol, `url(#${id}-tor)`)}
      {ol ? null : (
        <>
          {MM('trapezes', SV.trap)}
          {MM('dos', SV.lat)}
          {MM('lombaires', SV.low)}
          {MM('pecs', SV.pec)}
          {MM('obliques', SV.obl)}
          {MM('abdos', SV.abs)}
          <path d={SV.chest} className="a-def" />
        </>
      )}
      {shorts(SV.hips, ol)}
      {ol ? null : (
        <>
          <path d={SV.belt} className="a-belt" />
          {MM('fessiers', SV.glute)}
          {def.vest ? <path d={SH_.vest} className="a-vest" transform="scale(1.12 1)" /> : null}
        </>
      )}
    </g>
  );
  const HeadS = (ol: boolean) => (
    <g ref={R_('head', ol)} key={'head' + ol}>
      <g transform={`translate(${KNOT[0]} ${KNOT[1]})`}>
        <g ref={R_('rib', ol)}>
          <path d={SV.ribbons} className={ol ? 'a-ol' : 'a-band'} />
        </g>
      </g>
      {skin(SV.head, ol, `url(#${id}-head)`)}
      <path d={SV.hair} className={ol ? 'a-ol' : 'a-hair'} />
      <path d={SV.band} className={ol ? 'a-ol' : 'a-band'} />
      {ol ? null : (
        <>
          <path d={SV.ear} className="a-sk" style={{ fill: lim }} />
          <path d={SV.earIn} className="a-def" />
          <circle cx={KNOT[0] + 0.2} cy={KNOT[1]} r={1} className="a-knot" />
          <path d={SV.eye} className="a-eyew" />
          <circle cx={4.25} cy={-1} r={0.5} className="a-pupil" />
          <path d={SV.brow} className="a-brow" />
          <path d={SV.nose} className="a-def" />
          <path d={SV.smile} className="a-face" />
        </>
      )}
    </g>
  );

  return (
    <svg
      ref={root}
      className={`ath${front ? ' front' : ' v2'} ${className}`}
      viewBox={`-4 ${top} 128 ${vh}`}
      width={size}
      height={(size * vh) / 128}
      role="img"
      aria-label={label || 'Démonstration du mouvement'}
    >
      <defs>
        <linearGradient id={`${id}-lim`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" className="a-g-lo" />
          <stop offset="0.5" className="a-g-mid" />
          <stop offset="1" className="a-g-hi" />
        </linearGradient>
        <linearGradient id={`${id}-tor`} x1="0" x2="1" y1="0" y2="0.2">
          <stop offset="0" className="a-g-lo" />
          <stop offset="0.55" className="a-g-mid" />
          <stop offset="1" className="a-g-hi" />
        </linearGradient>
        <radialGradient id={`${id}-head`} cx="0.62" cy="0.32" r="0.8">
          <stop offset="0" className="a-g-hi" />
          <stop offset="0.6" className="a-g-mid" />
          <stop offset="1" className="a-g-lo" />
        </radialGradient>
        <linearGradient id={`${id}-on`} x1="0" x2="0.6" y1="0" y2="1">
          <stop offset="0" className="a-g-on-hi" />
          <stop offset="1" className="a-g-on" />
        </linearGradient>
        <linearGradient id={`${id}-sh`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" className="a-g-sh-hi" />
          <stop offset="1" className="a-g-sh" />
        </linearGradient>
      </defs>
      <g transform={mirror ? 'translate(120 0) scale(-1 1)' : undefined}>
      <ellipse ref={set('shadow')} className="a-shadow" cx={60} cy={G + 0.6} rx={17} ry={2.2} />
      {bare
        ? null
        : (def.scene || []).map((sc, i) => (
            <SceneItem key={i} s={sc} />
          ))}
      {front ? (
        <>
          <g className="a-far">
            {Leg('F')}
            {def.props?.F ? (
              <g ref={set('propF')}>
                <PropShape k={def.props.F} />
              </g>
            ) : null}
            {Arm('F')}
            {def.props?.C && def.behind ? (
              <g ref={set('propC')}>
                <PropShape k={def.props.C} />
              </g>
            ) : null}
          </g>
          {Torso()}
          {Head()}
          {Leg('N')}
          {Arm('N')}
        </>
      ) : (
        <>
          {/* membres éloignés, un peu plus sombres */}
          <g className="a-far">
            {LegS('F', true)}
            {ArmS('F', true)}
            {LegS('F', false)}
            {def.props?.F ? (
              <g ref={set('propF')}>
                <PropShape k={def.props.F} />
              </g>
            ) : null}
            {ArmS('F', false)}
            {def.props?.C && def.behind ? (
              <g ref={set('propC')}>
                <PropShape k={def.props.C} />
              </g>
            ) : null}
          </g>
          {/* corps : tronc, tête et jambe proche, d'un seul contour */}
          {TorsoS(true)}
          {HeadS(true)}
          {LegS('N', true)}
          {TorsoS(false)}
          {HeadS(false)}
          {LegS('N', false)}
          {/* bras proche, avec son contour par-dessus le corps */}
          {ArmS('N', true)}
          {ArmS('N', false)}
        </>
      )}
      {def.props?.N ? (
        <g ref={set('propN')}>
          <PropShape k={def.props.N} />
        </g>
      ) : null}
      {def.props?.C && !def.behind ? (
        <g ref={set('propC')}>
          <PropShape k={def.props.C} />
        </g>
      ) : null}
      {def.band ? <line ref={set('bandl')} className="ath-band" strokeWidth={1.6} /> : null}
      </g>
    </svg>
  );
}

/** Matériel d'un mouvement (banc, barre…), dessiné à part dans la salle de sport ;
 *  `dropped` : ses charges posées au sol pendant la récup. */
export function GymGear({ anim, dropped = false }: { anim: string; dropped?: boolean }) {
  const def = useMemo(() => build(anim), [anim]);
  const scene = def.scene || [];
  const kinds = [def.props?.N, def.props?.F, def.props?.C].filter((k): k is Kind => !!k && k !== 'bottle');
  const floor: { k: Kind; at: P }[] = [];
  kinds.forEach((k, i) => {
    const x = 48 + i * 16;
    if (k === 'db' || k === 'bigdb' || k === 'dbside') floor.push({ k: 'dbside', at: [x, G - 3.2] });
    else if (k === 'kb') floor.push({ k, at: [x, G - 6.2] });
    else if (k === 'plate') floor.push({ k, at: [x + 6, G - 8.6] });
  });
  return (
    <>
      {scene.map((sc, i) => (
        <SceneItem key={i} s={sc} />
      ))}
      {dropped
        ? floor.map((f, i) => (
            <g key={i} transform={`translate(${f.at[0]} ${f.at[1]})`} className="gg-drop">
              <PropShape k={f.k} />
            </g>
          ))
        : null}
    </>
  );
}

/** Tous les mouvements dessinables (pour les tests visuels). */
export const ANIMS = Object.keys(PATTERNS);
