const mockUuid = (seed: number): string =>
  `00000000-0000-4000-8000-${seed.toString(16).padStart(12, "0").slice(-12)}`;

export const testUtil = { mockUuid };
