import { createClient } from "@supabase/supabase-js";

export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);

export type Card = {
  id: string;
  created_at: string;
  name: string;
  tagline: string | null;
  front_path: string;
  back_path: string;
  claps: number;
};

export function photoUrl(path: string): string {
  return supabase.storage.from("cards").getPublicUrl(path).data.publicUrl;
}

// Cards already on screen (wall, latest), so opening one shows it at once.
const seenCards = new Map<string, Card>();

export function rememberCard(card: Card) {
  seenCards.set(card.id, card);
}

export function recallCard(id: string): Card | null {
  return seenCards.get(id) ?? null;
}

// Owner token: only this browser can delete the card it created.
const OWNER_PREFIX = "flipwall:owner:";
const NEW_KEY = "flipwall:new";
const tokenKey = (id: string) => `${OWNER_PREFIX}${id}`;

// Browser storage is not reactive; these let components re-read it.
const storageListeners = new Set<() => void>();
const notifyStorage = () => storageListeners.forEach((listener) => listener());

export function subscribeStorage(listener: () => void) {
  storageListeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    storageListeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function newOwnerToken(): string {
  return crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
}

export function saveOwnerToken(id: string, token: string) {
  try {
    localStorage.setItem(tokenKey(id), token);
  } catch {
    // Private mode: the card still publishes, it just cannot be deleted later.
  }
  notifyStorage();
}

export function getOwnerToken(id: string): string | null {
  try {
    return localStorage.getItem(tokenKey(id));
  } catch {
    return null;
  }
}

export function forgetOwnerToken(id: string) {
  try {
    localStorage.removeItem(tokenKey(id));
  } catch {}
  notifyStorage();
}

// The ids of the cards this browser owns, comma-joined: a string snapshot
// stays equal between reads, which useSyncExternalStore needs.
export function ownedCardIds(): string {
  try {
    const ids: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key?.startsWith(OWNER_PREFIX)) ids.push(key.slice(OWNER_PREFIX.length));
    }
    return ids.sort().join(",");
  } catch {
    return "";
  }
}

// Set on publish, so the card page can greet its owner once.
export function markJustPublished(id: string) {
  try {
    sessionStorage.setItem(NEW_KEY, id);
  } catch {}
  notifyStorage();
}

export function isJustPublished(id: string): boolean {
  try {
    return sessionStorage.getItem(NEW_KEY) === id;
  } catch {
    return false;
  }
}

export function clearJustPublished() {
  try {
    sessionStorage.removeItem(NEW_KEY);
  } catch {}
  notifyStorage();
}

// The newest clap count this tab has seen per card. A page that comes back
// after Back reads it at once, before its own refetch returns.
const clapCounts = new Map<string, number>();
const clapListeners = new Set<() => void>();
let clapVersion = 0;

export function noteClaps(id: string, claps: number) {
  if ((clapCounts.get(id) ?? -1) >= claps) return;
  clapCounts.set(id, claps);
  clapVersion++;
  clapListeners.forEach((listener) => listener());
}

export function subscribeClaps(listener: () => void) {
  clapListeners.add(listener);
  return () => {
    clapListeners.delete(listener);
  };
}

export const clapsVersion = () => clapVersion;

// Claps only grow, so the larger of the two counts is the newer one.
export function withSeenClaps(card: Card): Card {
  const seen = clapCounts.get(card.id);
  return seen !== undefined && seen > card.claps ? { ...card, claps: seen } : card;
}
