// Stands in for expo-keep-awake in tests: remembers which tags are keeping the screen on.
export const awake = new Set<string>();

export async function activateKeepAwakeAsync(tag = "default") {
  awake.add(tag);
}

export async function deactivateKeepAwake(tag = "default") {
  awake.delete(tag);
}

export function resetKeepAwake() {
  awake.clear();
}
