// Public endpoint used by the website: join the program or check your stamps.
// Customers can never add stamps here — only staff.mjs (PIN-protected) can.
import { GOAL, REWARD_TEXT, store, normPhone, cleanName, key, json, readBody } from "../shared/lib.mjs";

export default async (req) => {
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  const body = await readBody(req);
  const phone = normPhone(body.phone);
  if (!phone) return json({ error: "Enter a 10-digit phone number." }, 400);

  const s = store();
  const member = await s.get(key(phone), { type: "json" });

  if (body.action === "join") {
    const name = cleanName(body.name);
    if (!name) return json({ error: "Enter your first name." }, 400);
    if (member) {
      return json({ ok: true, already: true, stamps: member.stamps, goal: GOAL, reward: REWARD_TEXT });
    }
    const now = new Date().toISOString();
    await s.setJSON(key(phone), {
      phone, name, stamps: 0, lifetime: 0, redeemed: 0, created: now, lastStamp: null, history: [],
    });
    return json({ ok: true, created: true, stamps: 0, goal: GOAL, reward: REWARD_TEXT });
  }

  if (body.action === "check") {
    if (!member) return json({ ok: true, found: false, goal: GOAL, reward: REWARD_TEXT });
    // Only stamp counts are shared publicly — no name or history.
    return json({ ok: true, found: true, stamps: member.stamps, goal: GOAL, reward: REWARD_TEXT, ready: member.stamps >= GOAL });
  }

  return json({ error: "Unknown action" }, 400);
};

export const config = { path: "/api/rewards" };
