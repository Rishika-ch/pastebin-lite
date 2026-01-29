import { redis } from "@/lib/redis";
import { nanoid } from "nanoid";

export async function POST(request) {
  try {
    const body = await request.json();
    const { content, ttl_seconds, max_views } = body;

    // validation
    if (!content || typeof content !== "string" || content.trim() === "") {
      return new Response(
        JSON.stringify({ error: "content is required" }),
        { status: 400 }
      );
    }

    if (ttl_seconds !== undefined && (!Number.isInteger(ttl_seconds) || ttl_seconds < 1)) {
      return new Response(
        JSON.stringify({ error: "ttl_seconds must be integer >= 1" }),
        { status: 400 }
      );
    }

    if (max_views !== undefined && (!Number.isInteger(max_views) || max_views < 1)) {
      return new Response(
        JSON.stringify({ error: "max_views must be integer >= 1" }),
        { status: 400 }
      );
    }

    const id = nanoid(8);

    const now = Date.now();
    const expires_at = ttl_seconds ? now + ttl_seconds * 1000 : null;

    const paste = {
      content,
      expires_at,
      remaining_views: max_views ?? null,
    };

    await redis.set(`paste:${id}`, paste);

    return Response.json({
      id,
      url: `${request.nextUrl.origin}/p/${id}`,
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ error: "invalid request" }),
      { status: 400 }
    );
  }
}
