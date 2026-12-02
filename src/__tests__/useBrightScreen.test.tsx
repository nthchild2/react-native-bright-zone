import { cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
type Module = typeof import("../index");
let lib: Module;
let screen: (typeof import("../../test/fakes/expo-brightness"))["screen"];
let awake: (typeof import("../../test/fakes/expo-keep-awake"))["awake"];
let Platform: (typeof import("../../test/fakes/react-native"))["Platform"];
let setAppState: (typeof import("../../test/fakes/react-native"))["setAppState"];

/** Lets the queued brightness changes reach the fake screen. */
async function settle() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
}

beforeEach(async () => {
  // The library keeps one controller per app, so every test loads a fresh copy of it
  // and of the stand-ins it talks to.
  vi.resetModules();
  ({ screen } = await import("../../test/fakes/expo-brightness"));
  ({ awake } = await import("../../test/fakes/expo-keep-awake"));
  ({ Platform, setAppState } = await import("../../test/fakes/react-native"));
  lib = await import("../index");
});

afterEach(() => cleanup());

describe("useBrightScreen", () => {
  it("raises the brightness on mount and restores it on unmount", async () => {
    const { unmount } = renderHook(() => lib.useBrightScreen());
    await settle();
    expect(screen.brightness).toBe(1);

    unmount();
    await settle();
    expect(screen.brightness).toBe(0.4);
  });

  it("uses the level it is given", async () => {
    renderHook(() => lib.useBrightScreen({ level: 0.8 }));
    await settle();
    expect(screen.brightness).toBe(0.8);
  });

  it("does nothing while it is not active", async () => {
    renderHook(() => lib.useBrightScreen({ active: false }));
    await settle();
    expect(screen.calls).toEqual([]);
  });

  it("restores the brightness when it stops being active", async () => {
    const { rerender } = renderHook(({ active }) => lib.useBrightScreen({ active }), {
      initialProps: { active: true },
    });
    await settle();
    expect(screen.brightness).toBe(1);

    rerender({ active: false });
    await settle();
    expect(screen.brightness).toBe(0.4);
  });

  it("stays bright while a second user is still mounted", async () => {
    const first = renderHook(() => lib.useBrightScreen());
    const second = renderHook(() => lib.useBrightScreen());
    await settle();

    first.unmount();
    await settle();
    expect(screen.brightness).toBe(1);

    second.unmount();
    await settle();
    expect(screen.brightness).toBe(0.4);
  });

  it("gives the brightness back in the background and raises it again on return", async () => {
    renderHook(() => lib.useBrightScreen());
    await settle();

    setAppState("background");
    await settle();
    expect(screen.brightness).toBe(0.4);

    setAppState("active");
    await settle();
    expect(screen.brightness).toBe(1);
  });

  it("hands control back to the system on Android instead of pinning the old value", async () => {
    Platform.OS = "android";
    const { unmount } = renderHook(() => lib.useBrightScreen());
    await settle();
    expect(screen.usingSystem).toBe(false);

    unmount();
    await settle();
    expect(screen.usingSystem).toBe(true);
    expect(screen.calls).not.toContain("set 0.4");
  });

  it("does not touch the brightness on the web", async () => {
    Platform.OS = "web";
    const { unmount } = renderHook(() => lib.useBrightScreen());
    await settle();
    unmount();
    await settle();
    expect(screen.calls).toEqual([]);
  });

  it("leaves the sleep timer alone: staying awake is a separate hook", async () => {
    renderHook(() => lib.useBrightScreen());
    await settle();
    expect(awake.size).toBe(0);
  });
});

describe("useStayAwake", () => {
  it("keeps the screen awake while mounted, and lets it sleep afterwards", async () => {
    const { unmount } = renderHook(() => lib.useStayAwake());
    await settle();
    expect(awake.size).toBe(1);

    unmount();
    await settle();
    expect(awake.size).toBe(0);
  });

  it("does nothing while it is not active", async () => {
    renderHook(() => lib.useStayAwake(false));
    await settle();
    expect(awake.size).toBe(0);
  });

  it("does not touch the brightness", async () => {
    renderHook(() => lib.useStayAwake());
    await settle();
    expect(screen.calls).toEqual([]);
  });
});

describe("BrightZone", () => {
  it("raises the brightness while it is on screen and shows its children", async () => {
    const view = render(
      <lib.BrightZone>
        <span>ticket</span>
      </lib.BrightZone>,
    );
    await settle();
    expect(view.getByText("ticket")).toBeTruthy();
    expect(screen.brightness).toBe(1);

    view.unmount();
    await settle();
    expect(screen.brightness).toBe(0.4);
  });

  it("stays dim when active is false", async () => {
    render(
      <lib.BrightZone active={false}>
        <span>ticket</span>
      </lib.BrightZone>,
    );
    await settle();
    expect(screen.calls).toEqual([]);
  });

  it("keeps the screen awake too, unless told not to", async () => {
    const view = render(<lib.BrightZone />);
    await settle();
    expect(awake.size).toBe(1);
    view.unmount();

    render(<lib.BrightZone keepAwake={false} />);
    await settle();
    expect(awake.size).toBe(0);
  });
});
