import { describe, expect, it } from "vitest";
import { createBrightnessController, type BrightnessDriver } from "../controller";

/** A screen that remembers its brightness and every call made to it. */
function fakeScreen(start = 0.4) {
  const screen = { brightness: start, calls: [] as string[], failWrites: false };
  const driver: BrightnessDriver = {
    async read() {
      screen.calls.push("read");
      return screen.brightness;
    },
    async write(level) {
      if (screen.failWrites) throw new Error("write failed");
      screen.calls.push(`write ${level}`);
      screen.brightness = level;
    },
    async restore(original) {
      screen.calls.push(`restore ${original}`);
      screen.brightness = original;
    },
  };
  return Object.assign(screen, { driver });
}

describe("createBrightnessController", () => {
  it("raises the brightness while held and puts the original back on release", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    const release = controller.acquire(1);
    await controller.idle();
    expect(screen.brightness).toBe(1);

    release();
    await controller.idle();
    expect(screen.brightness).toBe(0.4);
  });

  it("stays raised until the last holder releases", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    const first = controller.acquire(1);
    const second = controller.acquire(1);
    first();
    await controller.idle();
    expect(screen.brightness).toBe(1);

    second();
    await controller.idle();
    expect(screen.brightness).toBe(0.4);
    expect(screen.calls.filter((call) => call.startsWith("restore"))).toHaveLength(1);
  });

  it("uses the highest level among holders, and drops to the next one when it leaves", async () => {
    const screen = fakeScreen(0.2);
    const controller = createBrightnessController(screen.driver);

    const low = controller.acquire(0.6);
    const high = controller.acquire(1);
    await controller.idle();
    expect(screen.brightness).toBe(1);

    high();
    await controller.idle();
    expect(screen.brightness).toBe(0.6);

    low();
    await controller.idle();
    expect(screen.brightness).toBe(0.2);
  });

  it("reads the original brightness only once while it is raised", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    const first = controller.acquire(0.8);
    await controller.idle();
    const second = controller.acquire(1);
    await controller.idle();
    first();
    second();
    await controller.idle();

    expect(screen.calls.filter((call) => call === "read")).toHaveLength(1);
    expect(screen.brightness).toBe(0.4);
  });

  it("ignores a second call to the same release", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    const first = controller.acquire(1);
    const second = controller.acquire(1);
    first();
    first();
    await controller.idle();

    expect(screen.brightness).toBe(1);
    second();
    await controller.idle();
    expect(screen.brightness).toBe(0.4);
  });

  it("ends at the original brightness when released before the first change finishes", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    controller.acquire(1)();
    await controller.idle();

    expect(screen.brightness).toBe(0.4);
  });

  it("gives the brightness back while the app is in the background and raises it again on return", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    controller.acquire(1);
    await controller.idle();

    controller.suspend();
    await controller.idle();
    expect(screen.brightness).toBe(0.4);

    controller.resume();
    await controller.idle();
    expect(screen.brightness).toBe(1);
  });

  it("restores to what the user chose while the app was away", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    const release = controller.acquire(1);
    controller.suspend();
    await controller.idle();
    screen.brightness = 0.7; // changed from the system controls

    controller.resume();
    await controller.idle();
    release();
    await controller.idle();

    expect(screen.brightness).toBe(0.7);
  });

  it("touches nothing when suspended and resumed with no holders", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    controller.suspend();
    controller.resume();
    await controller.idle();

    expect(screen.calls).toEqual([]);
  });

  it("keeps the level between 0 and 1", async () => {
    const screen = fakeScreen(0.4);
    const controller = createBrightnessController(screen.driver);

    controller.acquire(5);
    await controller.idle();
    expect(screen.brightness).toBe(1);
  });

  it("reports a failed change and still works afterwards", async () => {
    const screen = fakeScreen(0.4);
    const errors: unknown[] = [];
    const controller = createBrightnessController(screen.driver, { onError: (error) => errors.push(error) });

    screen.failWrites = true;
    const release = controller.acquire(1);
    await controller.idle();
    expect(errors).toHaveLength(1);

    screen.failWrites = false;
    release();
    const again = controller.acquire(1);
    await controller.idle();
    expect(screen.brightness).toBe(1);

    again();
    await controller.idle();
    expect(screen.brightness).toBe(0.4);
  });

  it("does nothing when told an app state it already knows", async () => {
    const screen = fakeScreen(0.4);
    const errors: unknown[] = [];
    const controller = createBrightnessController(screen.driver, { onError: (error) => errors.push(error) });

    screen.failWrites = true;
    controller.acquire(1);
    controller.resume(); // already in the foreground
    await controller.idle();

    expect(errors).toHaveLength(1);
  });

  it("never makes the screen dimmer than the user had it", async () => {
    const screen = fakeScreen(0.9);
    const controller = createBrightnessController(screen.driver);

    const release = controller.acquire(0.8);
    await controller.idle();
    expect(screen.brightness).toBe(0.9);

    release();
    await controller.idle();
    expect(screen.brightness).toBe(0.9);
  });

  it("still goes above the user's setting when a brighter holder joins", async () => {
    const screen = fakeScreen(0.9);
    const controller = createBrightnessController(screen.driver);

    controller.acquire(0.8);
    const brighter = controller.acquire(1);
    await controller.idle();
    expect(screen.brightness).toBe(1);

    brighter();
    await controller.idle();
    expect(screen.brightness).toBe(0.9);
  });
});
