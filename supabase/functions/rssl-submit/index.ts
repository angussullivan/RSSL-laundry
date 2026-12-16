// Proposed rssl-submit update for survey version 3.
// Do not deploy this until survey/TRAVEL_V3_MIGRATION.sql has been applied.
//
// The live function source is not in this repository, and this session could
// not read it from the Supabase project. This file matches the public contract
// the kiosk and smoke tests already rely on, and adds travel_mode and
// travel_time to the insert. Before replacing the live function, compare it
// with the dashboard copy. If that copy also updates
// public.rssl_survey_notify_state, keep that part. This file does not write
// to any table except public.rssl_customer_surveys.

const ORIGIN = "https://www.reservoirlaundry.com.au";
const KIOSK_ID = Deno.env.get("RSSL_KIOSK_ID") ??
  "kiosk_7181fe33998ca6b970ef3a99c2d6760f1b2f";

const TRAVEL_MODE = new Set(["walked", "train", "bus", "car", "taxi", "bike"]);
const TRAVEL_TIME = new Set(["under_5", "5_15", "15_30", "over_30"]);
const VISIT = new Set(["first", "repeat", "unsure"]);
const DISCOVERY = new Set([
  "google_maps", "google_search", "walk_by", "recommendation", "other", "unsure",
]);
const GOOGLE_TODAY = new Set(["maps", "search", "both", "no", "unsure"]);
const EXPERIENCE = new Set(["excellent", "good", "needs_work", "not_finished"]);
const IMPROVEMENT = new Set([
  "nothing", "machines", "cleanliness", "prices", "payment", "instructions", "other",
]);
const REASON = new Set([
  "location", "hours", "reviews", "price", "card", "machine", "referral", "other",
]);
const CONTEXT = new Set([
  "resident", "work_study", "staying_nearby", "visiting_area", "prefer_not",
]);
const DETAIL = new Set(["host_referral", "apple_maps", "other"]);

function cors(status: number, body?: string): Response {
  return new Response(body ?? null, {
    status,
    headers: {
      "Access-Control-Allow-Origin": ORIGIN,
      "Access-Control-Allow-Headers": "content-type, x-rssl-kiosk",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Content-Type": "application/json",
    },
  });
}

function optional(value: unknown, allowed: Set<string>): string | null {
  if (value == null || value === "") return null;
  if (typeof value !== "string" || !allowed.has(value)) {
    throw new Error("invalid");
  }
  return value;
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return cors(204);
  if (request.method !== "POST") return cors(405, "{}");
  if (request.headers.get("x-rssl-kiosk") !== KIOSK_ID) return cors(401, "{}");

  let input: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid");
    input = parsed as Record<string, unknown>;
    if (typeof input.submission_id !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(input.submission_id)) {
      throw new Error("invalid");
    }
  } catch {
    return cors(400, "{}");
  }

  let row: Record<string, unknown>;
  try {
    row = {
      submission_id: input.submission_id,
      answered_at: typeof input.answered_at === "string" ? input.answered_at : new Date().toISOString(),
      visit_type: optional(input.visit_type, VISIT),
      discovery_source: optional(input.discovery_source, DISCOVERY),
      google_today: optional(input.google_today, GOOGLE_TODAY),
      experience: optional(input.experience, EXPERIENCE),
      improvement: optional(input.improvement, IMPROVEMENT),
      choice_reason: optional(input.choice_reason, REASON),
      customer_context: optional(input.customer_context, CONTEXT),
      discovery_detail: optional(input.discovery_detail, DETAIL),
      survey_language: typeof input.survey_language === "string" ? input.survey_language : null,
      survey_version: input.survey_version == null ? null : Number(input.survey_version),
      travel_mode: optional(input.travel_mode, TRAVEL_MODE),
      travel_time: optional(input.travel_time, TRAVEL_TIME),
    };
    if (row.survey_version != null && ![1, 2, 3].includes(row.survey_version as number)) {
      throw new Error("invalid");
    }
  } catch {
    return cors(400, "{}");
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !serviceKey) return cors(500, "{}");

  const inserted = await fetch(`${supabaseUrl}/rest/v1/rssl_customer_surveys`, {
    method: "POST",
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      Prefer: "return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (inserted.status === 409 || inserted.status === 23505) return cors(409, "{}");
  if (inserted.ok) return cors(201, "{}");
  const detail = await inserted.text();
  if (/23505|duplicate key|unique constraint/i.test(detail)) return cors(409, detail);
  return cors(inserted.status === 400 ? 400 : 500, detail);
});
