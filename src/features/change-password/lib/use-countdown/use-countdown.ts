"use client";

import { useCallback, useEffect, useState } from "react";

interface UseCountdownReturn {
  secondsLeft: number;
  /** Volta ao total e recomeca a contar. */
  restart: () => void;
}

/** Contagem regressiva de segundos inteiros, de `totalSeconds` ate zero, um tique por segundo. */
export function useCountdown(totalSeconds: number): UseCountdownReturn {
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const timeout = setTimeout(() => setSecondsLeft(secondsLeft - 1), 1000);

    return () => clearTimeout(timeout);
  }, [secondsLeft]);

  const restart = useCallback(() => setSecondsLeft(totalSeconds), [totalSeconds]);

  return { secondsLeft, restart };
}
