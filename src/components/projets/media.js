import model from '../../assets/projets/classeur.glb?url';
import lys from '../../assets/projets/lys.webp';
import moski from '../../assets/projets/moski.webp';
import ollama from '../../assets/projets/ollama.webp';
import regard from '../../assets/projets/regard.webp';
import urbanflow from '../../assets/projets/urbanflow.webp';

/** Meuble modélisé dans Blender, exporté en GLB. */
export const modelUrl = model;

/** Image de chaque fiche. `top` la cadre en hauteur (0 : haut, 1 : bas). */
export const covers = {
  lys: { src: lys, top: 0.42 },
  regard: { src: regard },
  ollama: { src: ollama },
  urbanflow: { src: urbanflow },
  moski: { src: moski, top: 0.16 },
};
