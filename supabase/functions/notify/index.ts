// Jeremiah AI push notifications. Called every 5 min by pg_cron, or with {test:true,key,who} from the phone.
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-cron" };
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
// Keys live in the hq_config table, created on first run. No secrets in code.
async function config() {
  const { data } = await db.from("hq_config").select("*").eq("id", 1).maybeSingle();
  if (data) return data;
  const k = webpush.generateVAPIDKeys();
  const row = { id: 1, pub: k.publicKey, priv: k.privateKey, cron: crypto.randomUUID() };
  await db.from("hq_config").insert(row);
  const { data: again } = await db.from("hq_config").select("*").eq("id", 1).maybeSingle();
  return again || row;
}

const pick = (a: string[]) => a[Math.floor(Math.random() * a.length)];
function ams() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Amsterdam", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, hour: +p.hour, min: +p.minute };
}
// Amsterdam wall time -> epoch ms (handles CET/CEST)
function amsToMs(date: string, time: string) {
  const guess = new Date(`${date}T${time || "23:59"}:00Z`).getTime();
  const off = (t: number) => { const d = new Date(t); const s = d.toLocaleString("en-US", { timeZone: "Europe/Amsterdam" }); return new Date(s + " UTC").getTime() - t; };
  return guess - off(guess);
}
async function once(key: string) { const { error } = await db.from("hq_sent").insert({ key }); return !error; }
async function send(subs: any[], who: string | null, title: string, body: string, tag: string) {
  for (const s of subs.filter((x) => !who || x.who === who)) {
    try { await webpush.sendNotification(s.sub, JSON.stringify({ title, body, tag })); }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("hq_subs").delete().eq("endpoint", s.endpoint); }
  }
}
function money(S: any, who: string, date: string) {
  const pre = date.slice(0, 7), b = (S.budgets && S.budgets[who]) || S.budget || { limit: 0, cats: [] };
  const ex = (S.expenses || []).filter((e: any) => e.date?.startsWith(pre) && (e.who || S.people?.[0]) === who);
  const spent = ex.reduce((a: number, e: any) => a + +e.amount, 0);
  const [y, m, d] = date.split("-").map(Number); const dim = new Date(y, m, 0).getDate(), daysLeft = dim - d + 1;
  const bills = (S.bills || []).filter((x: any) => (x.who || S.people?.[0]) === who && x.day >= d).reduce((a: number, x: any) => a + +x.amount, 0);
  const perDay = Math.max(0, (b.limit - spent - bills) / daysLeft);
  const cats = (b.cats || []).map((c: any) => { const s = ex.filter((e: any) => e.cat === c.name).reduce((a: number, e: any) => a + +e.amount, 0); return { ...c, spent: s, pct: c.limit ? s / c.limit : 0 }; });
  return { spent, limit: +b.limit || 0, perDay, cats };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const body = await req.json().catch(() => ({}));
  const C = await config();
  webpush.setVapidDetails("https://visheshbonagiri01-create.github.io/jeremiah/", C.pub, C.priv);
  if (body.vapid) return new Response(JSON.stringify({ pub: C.pub }), { headers: { ...cors, "Content-Type": "application/json" } });
  const { data: subsAll } = await db.from("hq_subs").select("*");
  if (body.test) {
    const { data } = await db.from("hq_state").select("key").eq("key", body.key).maybeSingle();
    if (!data) return new Response("no", { status: 403, headers: cors });
    await send((subsAll || []).filter((s: any) => s.space === body.key), body.who, "Jeremiah", "Notifications work. Now go be productive, chud.", "test");
    return new Response("sent", { headers: cors });
  }
  if (req.headers.get("x-cron") !== C.cron) return new Response("no", { status: 403, headers: cors });

  const { data: rows } = await db.from("hq_state").select("key,state");
  const { date, hour } = ams(); const now = Date.now();
  for (const row of rows || []) {
    const S = row.state; if (!S || !S.todos) continue;
    const subs = (subsAll || []).filter((s: any) => s.space === row.key); if (!subs.length) continue;
    const people: string[] = S.people || [S.settings?.name || "Vishesh"];
    const cur = S.settings?.cur || "€";
    const evs = (S.events || []).map((e: any) => ({ ...e, at: amsToMs(e.date, e.time) }));
    const dls = evs.filter((e: any) => /deadline|exam|presentation|due/i.test(e.title) && e.at > now).sort((a: any, b: any) => a.at - b.at);
    const habitsOf = (p: string) => (S.habits || []).filter((h: any) => (h.who || people[0]) === p);

    for (const p of people) {
      const M = money(S, p, date);
      // 1. Morning briefing 9:00-11:59
      if (hour >= 9 && hour < 12 && await once(`am:${row.key}:${p}:${date}`)) {
        const open = (S.todos || []).filter((t: any) => !t.done).length;
        const dl = dls[0] ? `${dls[0].title.replace(/^deadline\s*/i, "")} in ${Math.max(1, Math.round((dls[0].at - now) / 864e5))}d. ` : "";
        await send(subs, p, `Morning, ${p} ☀️`, `${dl}${open} task${open === 1 ? "" : "s"} open. ${cur}${Math.round(M.perDay)} to spend today. ${pick(["Lock in.", "Let's get it, chud.", "No excuses today.", "Main character energy only."])}`, "am");
      }
      // 3. Habit nag 21:00-22:59
      if (hour >= 21 && hour < 23) {
        const miss = habitsOf(p).filter((h: any) => !(h.log || {})[date]);
        if (miss.length && await once(`nag:${row.key}:${p}:${date}`))
          await send(subs, p, "Jeremiah is watching 👀", `${miss.map((h: any) => h.name).join(", ")} still not done. ${pick(["Jeremiah is disappointed but not surprised.", "Chud behaviour. Fix it.", "You have till midnight."])}`, "nag");
      }
      // 4. Budget alerts
      const mon = date.slice(0, 7);
      for (const c of M.cats) {
        if (c.pct >= 1 && await once(`b100:${row.key}:${p}:${c.name}:${mon}`)) await send(subs, p, `${c.name} budget: cooked 💀`, `${cur}${Math.round(c.spent)} of ${cur}${c.limit} gone. Step away from the app, chud.`, "budget");
        else if (c.pct >= .8 && c.pct < 1 && await once(`b80:${row.key}:${p}:${c.name}:${mon}`)) await send(subs, p, `${c.name} at ${Math.round(c.pct * 100)}%`, `${cur}${Math.round(c.limit - c.spent)} left on ${c.name.toLowerCase()} this month. Careful.`, "budget");
      }
      if (M.limit && M.spent > M.limit && await once(`bover:${row.key}:${p}:${mon}`)) await send(subs, p, "Over budget 🚨", `${cur}${Math.round(M.spent - M.limit)} over this month. Your bank account is filing a complaint.`, "budget");
      // 5. Partner pings
      for (const h of habitsOf(p)) {
        if ((h.log || {})[date] && await once(`hb:${row.key}:${h.id}:${date}`))
          for (const other of people.filter((x) => x !== p)) await send(subs, other, `${p} did ${h.name} ✅`, pick(["Your move, chud.", "Don't fall behind.", "Are you gonna let that slide?", "Respect. Now do yours."]), "partner");
      }
    }
    // 2. Deadlines: 1 day and 2 hours before (everyone)
    for (const e of dls) {
      const left = e.at - now, name = e.title.replace(/^deadline\s*/i, "");
      if (left <= 864e5 && left > 2 * 36e5 && await once(`d24:${row.key}:${e.id}`)) await send(subs, null, `⏰ ${name} due tomorrow`, `${e.time ? "At " + e.time + ". " : ""}Get it done today, future you will thank you.`, "deadline");
      if (left <= 2 * 36e5 && left > 0 && await once(`d2:${row.key}:${e.id}`)) await send(subs, null, `🚨 ${name} in 2 hours`, "This is not a drill, chud.", "deadline");
    }
  }
  await db.from("hq_sent").delete().lt("at", new Date(now - 40 * 864e5).toISOString());
  return new Response("ok", { headers: cors });
});
