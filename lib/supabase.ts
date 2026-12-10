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

// Owner token: only this browser can delete the card it created.
const tokenKey = (id: string) => `flipwall:owner:${id}`;

export function newOwnerToken(): string {
  return crypto.randomUUID().replaceAll("-", "") + crypto.randomUUID().replaceAll("-", "");
}

export function saveOwnerToken(id: string, token: string) {
  try {
    localStorage.setItem(tokenKey(id), token);
  } catch {
    // Private mode: the card still publishes, it just cannot be deleted later.
  }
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
}
