// Shared helpers for the Fiesta rewards functions.
import { getStore } from "@netlify/blobs";

export const GOAL = Math.max(2, parseInt(process.env.REWARD_GOAL || "10", 10) || 10);
export const REWARD_TEXT = process.env.REWARD_TEXT || "a free sandwich";

export const store = () => getStore({ name: "fiesta-rewards", consistency: "strong" });

// Accepts "(718) 555-1234", "+1 718 555 1234", etc. Returns 10 digits or null.
export function normPhone(raw) {
  let d = String(raw || "").replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("1")) d = d.slice(1);
  return /^\d{10}$/.test(d) ? d : null;
}

export function cleanName(raw) {
  return String(raw || "").replace(/[^\p{L}\p{M}\s'.-]/gu, "").trim().slice(0, 30);
}

export const key = (phone) => `members/${phone}`;

export const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export async function readBody(req) {
  try { return await req.json(); } catch { return {}; }
}
