import { cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let lib: typeof import("../navigation");
let screen: (typeof import("../../test/fakes/expo-brightness"))["screen"];
let navigation: (typeof import("../../test/fakes/react-navigation-native"))["navigation"];

async function settle() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
}

beforeEach(async () => {
  vi.resetModules();
  ({ screen } = await import("../../test/fakes/expo-brightness"));
  ({ navigation } = await import("../../test/fakes/react-navigation-native"));
  navigation.focused = true;
  lib = await import("../navigation");
});

afterEach(() => cleanup());

describe("FocusBrightZone", () => {
  it("is bright while its screen is focused", async () => {
    render(<lib.FocusBrightZone />);
    await settle();
    expect(screen.brightness).toBe(1);
  });

  it("restores the brightness when another screen covers it, though it stays mounted", async () => {
    const view = render(<lib.FocusBrightZone />);
    await settle();

    navigation.focused = false;
    view.rerender(<lib.FocusBrightZone />);
    await settle();
    expect(screen.brightness).toBe(0.4);

    navigation.focused = true;
    view.rerender(<lib.FocusBrightZone />);
    await settle();
    expect(screen.brightness).toBe(1);
  });

  it("stays dim on a focused screen when active is false", async () => {
    render(<lib.FocusBrightZone active={false} />);
    await settle();
    expect(screen.calls).toEqual([]);
  });
});

describe("useBrightScreenOnFocus", () => {
  it("follows the focus of the screen it is used in", async () => {
    const { rerender } = renderHook(() => lib.useBrightScreenOnFocus());
    await settle();
    expect(screen.brightness).toBe(1);

    navigation.focused = false;
    rerender();
    await settle();
    expect(screen.brightness).toBe(0.4);
  });
});
