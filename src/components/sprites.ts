// Mouvements dessinés en illustrations (planches d'images) à la place du squelette vectoriel.
// Une planche donne la descente du mouvement, de la position haute à la position basse ;
// l'appli la joue à l'aller puis au retour, au rythme de la répétition.
import pu1 from '../assets/sprites/pushup/f1.webp';
import pu2 from '../assets/sprites/pushup/f2.webp';
import pu3 from '../assets/sprites/pushup/f3.webp';
import pu4 from '../assets/sprites/pushup/f4.webp';
import pu5 from '../assets/sprites/pushup/f5.webp';
import pu6 from '../assets/sprites/pushup/f6.webp';
import pu7 from '../assets/sprites/pushup/f7.webp';
import pu8 from '../assets/sprites/pushup/f8.webp';

export interface Sprite {
  /** images de la descente, de la position haute (0) à la position basse */
  frames: string[];
  /** position de chaque image dans le mouvement (0 en haut → 1 en bas), mesurée sur le dessin */
  pos: number[];
  /** taille d'une image (px) */
  w: number;
  h: number;
  /** tapis dans l'image (px) : gauche, haut, droite, bas */
  mat: [number, number, number, number];
  /** position du tapis dans le dessin du mannequin (x gauche, longueur, y du bas) */
  at: { x: number; len: number; y: number };
}

/** Positions tirées de la hauteur de la tête au-dessus du tapis, image par image. */
const fromHeights = (h: number[]) => h.map((v) => (h[0] - v) / (h[0] - h[h.length - 1]));

export const SPRITES: Record<string, Sprite> = {
  pushup: {
    frames: [pu1, pu2, pu3, pu4, pu5, pu6, pu7, pu8],
    pos: fromHeights([231, 202, 198, 194, 193, 167, 136, 129]),
    w: 330,
    h: 241,
    mat: [6, 177, 322, 235],
    at: { x: 12, len: 96, y: 96.4 },
  },
};

/** Boîte de l'image dans le repère du mannequin. */
export function spriteBox(s: Sprite) {
  const k = s.at.len / (s.mat[2] - s.mat[0]);
  return { x: s.at.x - s.mat[0] * k, y: s.at.y - s.mat[3] * k, w: s.w * k, h: s.h * k };
}

/**
 * Image à montrer pour une position `t` du mouvement (0 en haut → 1 en bas) : la plus proche.
 * Une seule image est visible à la fois, comme un dessin animé : un fondu superposerait
 * deux poses (effet de « double »).
 */
export function spriteFrame(s: Sprite, t: number): number {
  let best = 0;
  for (let i = 1; i < s.pos.length; i++) if (Math.abs(s.pos[i] - t) < Math.abs(s.pos[best] - t)) best = i;
  return best;
}
