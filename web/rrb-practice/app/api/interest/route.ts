import { z } from "zod";
import { getDb } from "@/db";
import { enquiries } from "@/db/schema";
import { gte, count } from "drizzle-orm";

const form = z.object({
  email: z.string().trim().email().max(254).transform(value => value.toLowerCase()),
  consent: z.literal(true),
  website: z.literal(""),
}).strict();

function reply(status: number) {
  return Response.json({ ok: status === 200 }, { status, headers: { "Cache-Control":"no-store" } });
}

export async function POST(req: Request) {
  if (req.headers.get("sec-fetch-site") === "cross-site") return reply(403);
  if (req.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return reply(415);
  if (Number(req.headers.get("content-length")) > 1400) return reply(413);
  const body = await req.text().catch(() => "");
  if (body.length > 1400) return reply(413);
  let payload: unknown;
  try { payload = JSON.parse(body); } catch { return reply(400); }
  const data = form.safeParse(payload);
  if (!data.success) return reply(400);

  try {
    const db = getDb();
    const [recent] = await db.select({ total: count() }).from(enquiries)
      .where(gte(enquiries.requestedAt, new Date(Date.now() - 600_000)));
    if (recent.total >= 120) return reply(429);
    // Same response for new and existing requests. There is no public read route.
    await db.insert(enquiries).values({ email: data.data.email, requestedAt: new Date() })
      .onConflictDoNothing({target: enquiries.email});
    return reply(200);
  } catch {
    return reply(503);
  }
}
