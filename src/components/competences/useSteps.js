import { useEffect, useRef, useState } from 'react';

const STEP = 1700;
const HOLD = 3400;

/**
 * Fait défiler les étapes d'une illustration, en boucle, tant que `playing`.
 *
 * L'état de départ est la dernière étape : sans JavaScript, ou si le système
 * demande moins de mouvement, l'image est complète.
 */
export const useSteps = (last, playing) => {
  const [step, setStep] = useState(last);
  const started = useRef(false);

  useEffect(() => {
    if (!playing) return undefined;

    let delay = STEP;
    if (step === 0) delay = 600;
    if (step === last) delay = started.current ? HOLD : 300;

    const timer = setTimeout(() => {
      started.current = true;
      setStep(step === last ? 0 : step + 1);
    }, delay);

    return () => clearTimeout(timer);
  }, [step, last, playing]);

  return [step, setStep];
};
