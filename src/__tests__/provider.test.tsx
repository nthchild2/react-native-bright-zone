import { cleanup, render, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BrightnessDriver, KeepAwakeDriver } from "../index";

let main: typeof import("../index");
let core: typeof import("../core");
let expoScreen: (typeof import("../../test/fakes/expo-brightness"))["screen"];
let expoAwake: (typeof import("../../test/fakes/expo-keep-awake"))["awake"];

async function settle() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
}

/** A brightness driver of our own, as an app that does not use Expo would write. */
function ownScreen(start = 0.3) {
  const state = { brightness: start, fail: false };
  const driver: BrightnessDriver = {
    read: async () => state.brightness,
    write: async (level) => {
      if (state.fail) throw new Error("refused");
      state.brightness = level;
    },
    restore: async (original) => {
      state.brightness = original;
    },
  };
  return Object.assign(state, { driver });
}

function ownKeepAwake() {
  const tags = new Set<string>();
  const driver: KeepAwakeDriver = {
    activate: async (tag) => void tags.add(tag),
    deactivate: async (tag) => void tags.delete(tag),
  };
  return { tags, driver };
}

beforeEach(async () => {
  vi.resetModules();
  ({ screen: expoScreen } = await import("../../test/fakes/expo-brightness"));
  ({ awake: expoAwake } = await import("../../test/fakes/expo-keep-awake"));
  main = await import("../index");
  core = await import("../core");
});

afterEach(() => cleanup());

describe("BrightZoneProvider", () => {
  it("uses the brightness driver it is given instead of Expo's", async () => {
    const own = ownScreen(0.3);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <main.BrightZoneProvider brightness={own.driver}>{children}</main.BrightZoneProvider>
    );

    const { unmount } = renderHook(() => main.useBrightScreen(), { wrapper });
    await settle();
    expect(own.brightness).toBe(1);
    expect(expoScreen.calls).toEqual([]);

    unmount();
    await settle();
    expect(own.brightness).toBe(0.3);
  });

  it("uses the keep-awake driver it is given instead of Expo's", async () => {
    const own = ownKeepAwake();
    const wrapper = ({ children }: { children: ReactNode }) => (
      <main.BrightZoneProvider keepAwake={own.driver}>{children}</main.BrightZoneProvider>
    );

    const { unmount } = renderHook(() => main.useStayAwake(), { wrapper });
    await settle();
    expect(own.tags.size).toBe(1);
    expect(expoAwake.size).toBe(0);

    unmount();
    await settle();
    expect(own.tags.size).toBe(0);
  });

  it("falls back to Expo for the driver it is not given", async () => {
    const own = ownScreen(0.3);
    render(
      <main.BrightZoneProvider brightness={own.driver}>
        <main.BrightZone />
      </main.BrightZoneProvider>,
    );
    await settle();
    expect(own.brightness).toBe(1);
    expect(expoAwake.size).toBe(1);
  });

  it("reports a refused change to onError instead of logging it", async () => {
    const own = ownScreen(0.3);
    own.fail = true;
    const errors: unknown[] = [];
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

    render(
      <main.BrightZoneProvider brightness={own.driver} onError={(error) => errors.push(error)}>
        <main.BrightZone />
      </main.BrightZoneProvider>,
    );
    await settle();

    expect(errors).toHaveLength(1);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("the core entry, for apps without Expo", () => {
  it("works with the drivers given to the provider", async () => {
    const own = ownScreen(0.3);
    const awake = ownKeepAwake();
    const view = render(
      <core.BrightZoneProvider brightness={own.driver} keepAwake={awake.driver}>
        <core.BrightZone />
      </core.BrightZoneProvider>,
    );
    await settle();
    expect(own.brightness).toBe(1);
    expect(awake.tags.size).toBe(1);
    expect(expoScreen.calls).toEqual([]);
    expect(expoAwake.size).toBe(0);

    view.unmount();
    await settle();
    expect(own.brightness).toBe(0.3);
    expect(awake.tags.size).toBe(0);
  });

  it("lets the screen sleep normally when no keep-awake driver is given", async () => {
    const own = ownScreen(0.3);
    render(
      <core.BrightZoneProvider brightness={own.driver}>
        <core.BrightZone />
      </core.BrightZoneProvider>,
    );
    await settle();
    expect(own.brightness).toBe(1);
    expect(expoAwake.size).toBe(0);
  });

  it("says what is missing when used without a provider", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => core.useBrightScreen())).toThrow(/BrightZoneProvider/);
    error.mockRestore();
  });
});
