// Mouvements dessinés en illustrations (planches d'images) à la place du squelette vectoriel.
// Chaque planche est une suite d'images clés, recalées sur le tapis ; l'appli les enchaîne
// au rythme de la répétition, avec un fondu court entre deux images.
import pu1 from '../assets/sprites/pushup/f1.webp';
import pu2 from '../assets/sprites/pushup/f2.webp';
import pu3 from '../assets/sprites/pushup/f3.webp';
import pu4 from '../assets/sprites/pushup/f4.webp';

export interface Sprite {
  /** images clés : en haut, mi-descente, en bas, mi-remontée */
  frames: string[];
  /** taille d'une image (px) */
  w: number;
  h: number;
  /** tapis dans l'image (px) : gauche, haut, droite, bas */
  mat: [number, number, number, number];
  /** position du tapis dans le dessin du mannequin (x gauche, longueur, y du bas) */
  at: { x: number; len: number; y: number };
}

export const SPRITES: Record<string, Sprite> = {
  pushup: { frames: [pu1, pu2, pu3, pu4], w: 329, h: 241, mat: [5, 198, 323, 235], at: { x: 12, len: 96, y: 96.4 } },
};

/** Boîte de l'image dans le repère du mannequin. */
export function spriteBox(s: Sprite) {
  const k = s.at.len / (s.mat[2] - s.mat[0]);
  return { x: s.at.x - s.mat[0] * k, y: s.at.y - s.mat[3] * k, w: s.w * k, h: s.h * k };
}

/**
 * Opacité de chaque image pour une position `t` du mouvement (0 en haut → 1 en bas)
 * et un sens (descente ou remontée). On passe d'une image à la suivante d'un coup,
 * au milieu du trajet, comme un dessin animé : un fondu superposerait deux poses
 * (effet de « double »).
 */
export function spriteWeights(n: number, t: number, down: boolean): number[] {
  const w = new Array(n).fill(0);
  if (n < 4) {
    w[0] = 1;
    return w;
  }
  // chemin d'images : descente 0 → 1 → 2, remontée 2 → 3 → 0
  const path = down ? [0, 1, 2] : [2, 3, 0];
  const u = down ? t : 1 - t; // avancement sur le trajet (0 → 1)
  const seg = Math.min(1, Math.floor(u * 2));
  const local = u * 2 - seg;
  const a = path[seg];
  const b = path[seg + 1];
  // une seule image visible à la fois (deux images superposées laisseraient voir celle du dessous)
  w[local < 0.5 ? a : b] = 1;
  return w;
}
