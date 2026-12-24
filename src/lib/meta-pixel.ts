/**
 * META PIXEL (Facebook/Instagram ad tracking)
 *
 * Nothing is loaded from Meta, and no cookie is set, until the visitor clicks
 * "Accept" on the cookie banner. We only send page addresses and the names of
 * the actions below – never names, phone numbers, emails or messages.
 *
 * Set NEXT_PUBLIC_META_PIXEL_ID in Vercel. Leave it blank to switch it all off.
 */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim() ?? "";
export const trackingEnabled = /^\d+$/.test(META_PIXEL_ID);

export type ConsentChoice = "granted" | "denied";
export const CONSENT_KEY = "tt-cookie-choice";
const CONSENT_EVENT = "tt-cookie-choice-changed";

type Fbq = {
  (...args: unknown[]): void;
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: unknown;
  loaded: boolean;
  version: string;
  disablePushState?: boolean;
};
declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

// Used when the browser blocks storage, so the choice still holds for this visit
let memoryChoice: ConsentChoice | null = null;

export function readConsent(): ConsentChoice | null {
  try {
    const value = window.localStorage.getItem(CONSENT_KEY);
    return value === "granted" || value === "denied" ? value : memoryChoice;
  } catch {
    return memoryChoice;
  }
}

/** Saves the choice, or clears it (null) so the banner is shown again. */
export function saveConsent(choice: ConsentChoice | null) {
  memoryChoice = choice;
  try {
    if (choice) window.localStorage.setItem(CONSENT_KEY, choice);
    else window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // Storage blocked: memoryChoice covers this visit
  }
  if (choice !== "granted") stopPixel();
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

export function subscribeConsent(callback: () => void) {
  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/** Loads Meta's script. Does nothing without consent, or if already loaded. */
export function startPixel() {
  if (!trackingEnabled || readConsent() !== "granted") return;
  if (window.fbq) {
    window.fbq("consent", "grant");
    return;
  }
  const fbq = function (...args: unknown[]) {
    if (fbq.callMethod) fbq.callMethod(...args);
    else fbq.queue.push(args);
  } as Fbq;
  fbq.queue = [];
  fbq.push = fbq;
  fbq.loaded = true;
  fbq.version = "2.0";
  fbq.disablePushState = true; // we send page views ourselves, once per page
  window.fbq = fbq;
  window._fbq = fbq;
  const script = document.createElement("script");
  script.async = true;
  script.src = "https://connect.facebook.net/en_US/fbevents.js";
  document.head.appendChild(script);
  // Stops Meta automatically collecting button text and page details
  fbq("set", "autoConfig", false, META_PIXEL_ID);
  fbq("init", META_PIXEL_ID);
}

function stopPixel() {
  window.fbq?.("consent", "revoke");
  const host = window.location.hostname;
  for (const name of ["_fbp", "_fbc"]) {
    document.cookie = `${name}=; Max-Age=0; path=/`;
    document.cookie = `${name}=; Max-Age=0; path=/; domain=.${host}`;
  }
}

/** Sends one action to Meta – only if the visitor accepted. */
function send(method: "track" | "trackCustom", event: string, details?: Record<string, string>) {
  if (typeof window === "undefined" || readConsent() !== "granted" || !window.fbq) return;
  if (details) window.fbq(method, event, details);
  else window.fbq(method, event);
}

export const trackPageView = () => send("track", "PageView");
/** Someone sent a quote enquiry or booking request – the one that matters most. */
export const trackLead = (source: "quote_calculator" | "contact_form") => send("track", "Lead", { content_name: source });
/** Someone tapped a phone number. */
export const trackCall = () => send("track", "Contact", { content_name: "phone_call" });
/** Someone got as far as seeing their price. */
export const trackEstimateSeen = () => send("trackCustom", "EstimateSeen");
