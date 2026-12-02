import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

type Module = typeof import("../qr");
let lib: Module;
let screen: (typeof import("../../test/fakes/expo-brightness"))["screen"];

async function settle() {
  for (let i = 0; i < 20; i += 1) await Promise.resolve();
}

function propsOf(view: ReturnType<typeof render>) {
  return JSON.parse(view.getByTestId("qr").getAttribute("data-props") ?? "{}");
}

beforeEach(async () => {
  vi.resetModules();
  ({ screen } = await import("../../test/fakes/expo-brightness"));
  lib = await import("../qr");
});

afterEach(() => cleanup());

describe("BrightQRCode", () => {
  it("draws the value in black on white, whatever the app's theme", () => {
    const view = render(<lib.BrightQRCode value="TICKET-123" />);
    expect(propsOf(view)).toMatchObject({ value: "TICKET-123", size: 200, color: "#000000", backgroundColor: "#FFFFFF", ecl: "M" });
  });

  it("leaves a white margin around the code so scanners can find its edges", () => {
    const view = render(<lib.BrightQRCode value="x" size={240} />);
    expect(propsOf(view).quietZone).toBe(24);
  });

  it("takes every option of the QR library, under the library's own names", () => {
    const view = render(<lib.BrightQRCode value="x" size={120} color="#112233" backgroundColor="#FAFAFA" ecl="H" quietZone={4} logoSize={32} />);
    expect(propsOf(view)).toMatchObject({ size: 120, color: "#112233", backgroundColor: "#FAFAFA", ecl: "H", quietZone: 4, logoSize: 32 });
  });

  it("keeps its own options away from the QR library", () => {
    const view = render(<lib.BrightQRCode value="x" level={0.9} keepAwake={false} active />);
    expect(propsOf(view)).not.toHaveProperty("level");
    expect(propsOf(view)).not.toHaveProperty("keepAwake");
    expect(propsOf(view)).not.toHaveProperty("active");
  });

  it("raises the brightness while shown and restores it when removed", async () => {
    const view = render(<lib.BrightQRCode value="x" />);
    await settle();
    expect(screen.brightness).toBe(1);

    view.unmount();
    await settle();
    expect(screen.brightness).toBe(0.4);
  });

  it("stays dim when active is false", async () => {
    render(<lib.BrightQRCode value="x" active={false} />);
    await settle();
    expect(screen.calls).toEqual([]);
  });
});
