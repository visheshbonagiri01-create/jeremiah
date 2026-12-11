// Supabase Edge Function "ics": fetches your iCloud calendar feed for the dashboard
// (browsers can't read iCloud directly because of CORS).
import { createClient } from "npm:@supabase/supabase-js@2";
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey" };
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  const key = new URL(req.url).searchParams.get("k") ?? "";
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data } = await db.from("hq_state").select("state").eq("key", key).maybeSingle();
  let url: string = data?.state?.settings?.ics ?? "";
  if (!url) return new Response("no calendar", { status: 404, headers: cors });
  url = url.replace(/^webcal:/, "https:");
  if (!/^https:\/\/[\w.-]*icloud\.com\//.test(url)) return new Response("only iCloud links", { status: 400, headers: cors });
  const r = await fetch(url);
  return new Response(await r.text(), { headers: { ...cors, "Content-Type": "text/calendar" } });
});
