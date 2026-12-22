// Mannequin « pantin » : les pièces détachées illustrées (dessinées à part, une par segment)
// accrochées au squelette du mannequin. Chaque pièce donne son articulation (pivot, en px de l'image),
// la direction du segment dans l'image et son échelle : longueur ramenée à celle de l'os.
import head from '../assets/puppet/head.webp';
import rib from '../assets/puppet/rib.webp';
import torso from '../assets/puppet/torso.webp';
import upper from '../assets/puppet/upper.webp';
import fore from '../assets/puppet/fore.webp';
import hand from '../assets/puppet/hand.webp';
import fist from '../assets/puppet/fist.webp';
import thigh from '../assets/puppet/thigh.webp';
import shin from '../assets/puppet/shin.webp';
import foot from '../assets/puppet/foot.webp';

export interface Piece {
  src: string;
  w: number;
  h: number;
  /** articulation (origin du segment), en px de l'image */
  at: [number, number];
  /** transformation de l'image vers le repère du segment (origine à l'articulation, +y le long de l'os) */
  tf: string;
}

const R = 180 / Math.PI;
/**
 * Pièce d'un membre : de l'articulation `a` à l'articulation `b` (px), ramenée à `len` unités le long de l'os.
 * `wide` : épaisseur relative (1 = mêmes proportions que le dessin).
 */
function limb(src: string, w: number, h: number, a: [number, number], b: [number, number], len: number, wide = 1): Piece {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const px = Math.hypot(dx, dy);
  const rot = 90 - Math.atan2(dy, dx) * R; // aligne a→b sur +y
  const ky = len / px;
  return { src, w, h, at: a, tf: `scale(${(ky * wide).toFixed(4)} ${ky.toFixed(4)}) rotate(${rot.toFixed(2)}) translate(${-a[0]} ${-a[1]})` };
}
/** Tronc : origine aux hanches `hip`, l'épaule `sh` placée à `len` unités vers -y. */
function trunk(src: string, w: number, h: number, hip: [number, number], sh: [number, number], len: number): Piece {
  const dx = hip[0] - sh[0];
  const dy = hip[1] - sh[1];
  const k = len / Math.hypot(dx, dy);
  const rot = 90 - Math.atan2(dy, dx) * R;
  return { src, w, h, at: hip, tf: `scale(${k.toFixed(4)}) rotate(${rot.toFixed(2)}) translate(${-hip[0]} ${-hip[1]})` };
}
/** Pièce rigide : `rot` degrés, échelle `k`. */
function rigid(src: string, w: number, h: number, a: [number, number], k: number, rot = 0, sx = 1): Piece {
  return { src, w, h, at: a, tf: `scale(${(k * sx).toFixed(4)} ${k.toFixed(4)}) rotate(${rot}) translate(${-a[0]} ${-a[1]})` };
}

/** Poignet : à cette fraction de l'avant-bras (la main tient la charge au bout de l'os). */
export const WRIST = 0.86;
/** Échelle du tronc (unités par px) : sert de référence aux autres pièces. */
const KT = 24.57 / 225.7;

export const PUPPET = {
  // tronc : origine aux hanches, l'épaule à (0, -24,6) ; le cou est vers -y
  torso: trunk(torso, 154, 379, [80, 345], [62, 120], 24.57),
  head: rigid(head, 144, 184, [67, 84], KT * 0.98),
  rib: rigid(rib, 86, 141, [78, 52], KT * 0.98),
  /** nœud du bandeau, dans le repère de la tête */
  ribAt: [(14 - 67) * KT * 0.98, (66 - 84) * KT * 0.98] as [number, number],
  upper: limb(upper, 94, 221, [51, 55], [40, 188], 14.5),
  fore: limb(fore, 91, 192, [36, 34], [65, 165], 13.5 * WRIST, 1.08),
  hand: limb(hand, 99, 150, [32, 34], [50, 128], 8.4),
  fist: limb(fist, 91, 114, [32, 33], [48, 80], 4.6),
  thigh: limb(thigh, 128, 279, [70, 45], [66, 240], 20, 1.04),
  shin: limb(shin, 100, 267, [60, 40], [44, 238], 19, 1.04),
  // basket : la cheville est dans la chaussure, l'os du pied va vers la pointe (15,7° sous l'horizontale)
  foot: rigid(foot, 153, 122, [45, 78], 0.081, 90 - 15.7),
};
