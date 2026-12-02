/** The three things the controller needs from the device. */
export interface BrightnessDriver {
  /** Current brightness, from 0 to 1. */
  read(): Promise<number>;
  write(level: number): Promise<void>;
  /** Puts the screen back. `original` is what `read` returned before the first `write`. */
  restore(original: number): Promise<void>;
}

export interface BrightnessController {
  /** Asks for the screen to be at least this bright. Returns the function that gives it back. */
  acquire(level: number): () => void;
  /** The app left the foreground: give the brightness back until `resume`. */
  suspend(): void;
  resume(): void;
  /** Resolves once every change asked for so far has reached the screen. */
  idle(): Promise<void>;
}

/**
 * Keeps one screen bright for as long as anyone holds it, and restores it when
 * the last holder lets go. Several holders can overlap: the brightest wins.
 *
 * Changes are applied one at a time, in order. Each one looks at what is being
 * held at the moment it runs, so asking and letting go in quick succession
 * always ends in the right place.
 */
export function createBrightnessController(
  driver: BrightnessDriver,
  options: { onError?: (error: unknown) => void } = {},
): BrightnessController {
  const holders = new Map<symbol, number>();
  let suspended = false;
  /** What we last wrote to the screen, or null while it is the user's own setting. */
  let applied: number | null = null;
  let original = 0;
  let queue: Promise<void> = Promise.resolve();

  function wanted(): number | null {
    if (suspended || holders.size === 0) return null;
    return Math.max(...holders.values());
  }

  async function apply() {
    const asked = wanted();
    if (asked === null) {
      if (applied === null) return;
      applied = null;
      await driver.restore(original);
      return;
    }

    if (applied === null) original = await driver.read();
    // Only ever brighter: someone who already has the screen at full should not see it drop.
    const target = Math.max(asked, original);
    if (target === applied) return;
    await driver.write(target);
    applied = target;
  }

  function sync() {
    queue = queue.then(apply).catch((error) => options.onError?.(error));
  }

  return {
    acquire(level) {
      const id = Symbol("holder");
      holders.set(id, Math.min(1, Math.max(0, level)));
      sync();
      return () => {
        if (holders.delete(id)) sync();
      };
    },
    suspend() {
      if (suspended) return;
      suspended = true;
      sync();
    },
    resume() {
      if (!suspended) return;
      suspended = false;
      sync();
    },
    idle() {
      return queue;
    },
  };
}
