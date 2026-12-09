export type NumericalState = readonly number[];
export type NumericalDerivative = (time: number, state: NumericalState) => number[];

export function rk4Step(
  derivative: NumericalDerivative,
  time: number,
  state: NumericalState,
  stepSize: number,
): number[] {
  const k1 = derivative(time, state);
  const k2 = derivative(time + stepSize / 2, addScaled(state, k1, stepSize / 2));
  const k3 = derivative(time + stepSize / 2, addScaled(state, k2, stepSize / 2));
  const k4 = derivative(time + stepSize, addScaled(state, k3, stepSize));

  if ([k1, k2, k3, k4].some((stage) => stage.length !== state.length)) {
    throw new Error('RK4 derivative must return one value per state component.');
  }

  return state.map((value, index) =>
    value + (stepSize / 6) * (k1[index] + 2 * k2[index] + 2 * k3[index] + k4[index]),
  );
}

function addScaled(state: NumericalState, derivative: NumericalState, scale: number): number[] {
  if (state.length !== derivative.length) {
    throw new Error('RK4 derivative must return one value per state component.');
  }
  return state.map((value, index) => value + derivative[index] * scale);
}
