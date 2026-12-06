// Staff-only endpoint: look up members, add stamps, redeem rewards.
// Protected by the STAFF_PIN environment variable, with a lockout after repeated wrong PINs.
import { timingSafeEqual, createHash } from "node:crypto";
import { GOAL, REWARD_TEXT, store, normPhone, cleanName, key, json, readBody } from "../shared/lib.mjs";

const MAX_FAILS = 8;
const LOCK_MS = 15 * 60 * 1000;
const DOUBLE_TAP_MS = 60 * 1000; // blocks accidental double stamps within a minute

const hash = (v) => createHash("sha256").update(String(v)).digest();
const pinOk = (given) => {
  const real = process.env.STAFF_PIN;
  if (!real) return false;
  return timingSafeEqual(hash(given), hash(real));
};

const view = (m) => ({
  name: m.name,
  phoneLast4: m.phone.slice(-4),
  stamps: m.stamps,
  lifetime: m.lifetime,
  redeemed: m.redeemed,
  goal: GOAL,
  reward: REWARD_TEXT,
  ready: m.stamps >= GOAL,
  history: m.history.slice(0, 10),
});

export default async (req, context) => {
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);
  if (!process.env.STAFF_PIN) return json({ error: "Staff PIN is not set up yet. Add STAFF_PIN in Netlify settings." }, 500);

  const s = store();
  const ip = (context && context.ip) || "unknown";
  const lockKey = `locks/${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
  const lock = (await s.get(lockKey, { type: "json" })) || { fails: 0, until: 0 };
  const now = Date.now();

  if (lock.until > now) {
    const mins = Math.ceil((lock.until - now) / 60000);
    return json({ error: `Too many wrong PINs. Try again in ${mins} min.` }, 429);
  }

  const body = await readBody(req);
  if (!pinOk(body.pin)) {
    lock.fails = (lock.until && lock.until <= now) ? 1 : lock.fails + 1;
    lock.until = lock.fails >= MAX_FAILS ? now + LOCK_MS : 0;
    await s.setJSON(lockKey, lock);
    return json({ error: "Wrong PIN." }, 401);
  }
  if (lock.fails) await s.delete(lockKey);

  if (body.action === "login") return json({ ok: true, goal: GOAL, reward: REWARD_TEXT });

  const phone = normPhone(body.phone);
  if (!phone) return json({ error: "Enter a 10-digit phone number." }, 400);
  const k = key(phone);
  let m = await s.get(k, { type: "json" });
  const iso = new Date(now).toISOString();
  const log = (type, n) => { m.history.unshift({ type, n, at: iso }); m.history = m.history.slice(0, 50); };

  switch (body.action) {
    case "lookup":
      if (!m) return json({ ok: true, found: false });
      return json({ ok: true, found: true, member: view(m) });

    case "join": {
      if (m) return json({ ok: true, found: true, member: view(m), note: "Already a member." });
      const name = cleanName(body.name);
      if (!name) return json({ error: "Enter the customer's first name." }, 400);
      m = { phone, name, stamps: 0, lifetime: 0, redeemed: 0, created: iso, lastStamp: null, history: [] };
      log("joined", 0);
      await s.setJSON(k, m);
      return json({ ok: true, found: true, member: view(m), note: "Customer added." });
    }

    case "stamp": {
      if (!m) return json({ error: "No member with that number. Add them first." }, 404);
      const n = Math.min(5, Math.max(1, parseInt(body.count, 10) || 1));
      if (!body.force && m.lastStamp && now - Date.parse(m.lastStamp) < DOUBLE_TAP_MS) {
        return json({ error: "Stamped less than a minute ago. Tap again to confirm.", confirm: true }, 409);
      }
      m.stamps += n; m.lifetime += n; m.lastStamp = iso;
      log("stamp", n);
      await s.setJSON(k, m);
      return json({ ok: true, found: true, member: view(m), note: `+${n} stamp${n > 1 ? "s" : ""}.` });
    }

    case "redeem": {
      if (!m) return json({ error: "No member with that number." }, 404);
      if (m.stamps < GOAL) return json({ error: `Needs ${GOAL - m.stamps} more stamp(s) first.` }, 400);
      m.stamps -= GOAL; m.redeemed += 1;
      log("redeemed", GOAL);
      await s.setJSON(k, m);
      return json({ ok: true, found: true, member: view(m), note: `Reward redeemed: ${REWARD_TEXT}.` });
    }

    case "undo": {
      if (!m) return json({ error: "No member with that number." }, 404);
      const last = m.history.find((h) => h.type === "stamp");
      if (!last) return json({ error: "No stamp to undo." }, 400);
      m.stamps = Math.max(0, m.stamps - last.n); m.lifetime = Math.max(0, m.lifetime - last.n);
      last.type = "undone";
      await s.setJSON(k, m);
      return json({ ok: true, found: true, member: view(m), note: "Last stamp removed." });
    }

    default:
      return json({ error: "Unknown action" }, 400);
  }
};

export const config = { path: "/api/staff" };
