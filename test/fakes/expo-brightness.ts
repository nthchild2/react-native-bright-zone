// Stands in for expo-brightness in tests: a screen that remembers its brightness.
export const screen = { brightness: 0.4, usingSystem: true, calls: [] as string[] };

export async function getBrightnessAsync() {
  screen.calls.push("get");
  return screen.brightness;
}

export async function setBrightnessAsync(level: number) {
  screen.calls.push(`set ${level}`);
  screen.brightness = level;
  screen.usingSystem = false;
}

export async function restoreSystemBrightnessAsync() {
  screen.calls.push("restoreSystem");
  screen.usingSystem = true;
}

export function resetScreen() {
  screen.brightness = 0.4;
  screen.usingSystem = true;
  screen.calls = [];
}
