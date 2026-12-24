import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const appended: { src?: string }[] = [];
let store: Record<string, string>;

async function load(id = "123") {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_META_PIXEL_ID", id);
  return import("./meta-pixel");
}

beforeEach(() => {
  store = {};
  appended.length = 0;
  const target = new EventTarget();
  vi.stubGlobal("window", Object.assign(target, {
    location: { hostname: "example.test" },
    localStorage: { getItem: (k: string) => store[k] ?? null, setItem: (k: string, v: string) => void (store[k] = v), removeItem: (k: string) => void delete store[k] },
  }));
  vi.stubGlobal("document", { cookie: "", createElement: () => ({}), head: { appendChild: (el: object) => appended.push(el) } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("Meta pixel consent", () => {
  it("loads nothing before a choice or after Reject", async () => {
    const p = await load();
    p.startPixel();
    p.trackLead("contact_form");
    p.saveConsent("denied");
    p.startPixel();
    p.trackPageView();
    expect(appended).toHaveLength(0);
    expect(window.fbq).toBeUndefined();
  });

  it("loads once after Accept and queues events in order", async () => {
    const p = await load();
    p.saveConsent("granted");
    p.startPixel();
    p.startPixel();
    p.trackPageView();
    p.trackLead("quote_calculator");
    expect(appended).toHaveLength(1);
    const calls = window.fbq!.queue.filter((c) => c[0] !== "consent");
    expect(calls).toEqual([["set", "autoConfig", false, "123"], ["init", "123"], ["track", "PageView"], ["track", "Lead", { content_name: "quote_calculator" }]]);
  });

  it("stops sending when consent is withdrawn", async () => {
    const p = await load();
    p.saveConsent("granted");
    p.startPixel();
    p.saveConsent(null);
    const before = window.fbq!.queue.length;
    p.trackCall();
    expect(window.fbq!.queue).toHaveLength(before);
    expect(window.fbq!.queue.at(-1)).toEqual(["consent", "revoke"]);
  });

  it("is off without a pixel ID", async () => {
    const p = await load("");
    p.saveConsent("granted");
    p.startPixel();
    expect(appended).toHaveLength(0);
  });
});
