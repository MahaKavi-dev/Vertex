import { useEffect, useRef } from "react";

import { useUIStore } from "../../stores/uiStore";

export default function SimulationTimer() {
  const simulationRunning = useUIStore(
    (state) => state.simulationRunning
  );

  const resetKey = useUIStore(
    (state) => state.resetKey
  );

  const setSimulationTime = useUIStore(
    (state) => state.setSimulationTime
  );

  const timeRef = useRef(0);

  useEffect(() => {
    timeRef.current = 0;
  }, [resetKey]);

  useEffect(() => {
    if (!simulationRunning) {
      return;
    }

    let animationFrame: number;

    let previousTime =
      performance.now();

    const update = (
      currentTime: number
    ) => {
      const delta =
        (currentTime -
          previousTime) /
        1000;

      previousTime = currentTime;

      timeRef.current += delta;

      setSimulationTime(
        timeRef.current
      );

      animationFrame =
        requestAnimationFrame(
          update
        );
    };

    animationFrame =
      requestAnimationFrame(
        update
      );

    return () => {
      cancelAnimationFrame(
        animationFrame
      );
    };
  }, [
    simulationRunning,
    setSimulationTime,
  ]);

  return null;
}