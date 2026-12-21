import type { Config } from "@netlify/functions";
import { eq } from "drizzle-orm";
import { db } from "../../db/index.js";
import { trackerState } from "../../db/schema.js";

const ROW_ID = "shared";
const MAX_BYTES = 2_000_000;

function isValidState(x: any): boolean {
  return (
    x && typeof x === "object" && !Array.isArray(x) &&
    x.done && typeof x.done === "object" && !Array.isArray(x.done) &&
    Array.isArray(x.order) &&
    Object.values(x.done).every((v) => typeof v === "boolean")
  );
}

export default async (req: Request) => {
  if (req.method === "GET") {
    const [row] = await db.select().from(trackerState).where(eq(trackerState.id, ROW_ID));
    return Response.json(
      { state: row?.data ?? null, updatedAt: row?.updatedAt ?? null },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (req.method === "PUT" || req.method === "POST") {
    const text = await req.text();
    if (text.length > MAX_BYTES) return new Response("Payload too large", { status: 413 });
    let body: any;
    try { body = JSON.parse(text); } catch { return new Response("Invalid JSON", { status: 400 }); }
    const state = body?.state;
    if (!isValidState(state)) return new Response("Invalid progress data", { status: 400 });
    const now = new Date();
    await db
      .insert(trackerState)
      .values({ id: ROW_ID, data: state, updatedAt: now })
      .onConflictDoUpdate({ target: trackerState.id, set: { data: state, updatedAt: now } });
    return Response.json({ ok: true, updatedAt: now });
  }

  return new Response("Method not allowed", { status: 405 });
};

export const config: Config = { path: "/api/progress" };
