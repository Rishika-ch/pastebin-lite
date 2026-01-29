import { redis } from "@/lib/redis";

function getNow(request) {
  if (process.env.TEST_MODE === "1") {
    const header = request.headers.get("x-test-now-ms");
    if (header) return Number(header);
  }
  return Date.now();
}

export async function GET(request, context) {
  const params = await context.params;
  const id = params.id;
  const key = `paste:${id}`;

  const paste = await redis.get(key);

  if (!paste) {
    return new Response(
      JSON.stringify({ error: "not found" }),
      { status: 404 }
    );
  }

  const now = getNow(request);

  // TTL check
  if (paste.expires_at && now >= paste.expires_at) {
    await redis.del(key);
    return new Response(
      JSON.stringify({ error: "expired" }),
      { status: 404 }
    );
  }

  // view count check
  if (paste.remaining_views !== null) {
    if (paste.remaining_views <= 0) {
      await redis.del(key);
      return new Response(
        JSON.stringify({ error: "view limit exceeded" }),
        { status: 404 }
      );
    }

    paste.remaining_views -= 1;
    await redis.set(key, paste);
  }

  return Response.json({
    content: paste.content,
    remaining_views: paste.remaining_views,
    expires_at: paste.expires_at
      ? new Date(paste.expires_at).toISOString()
      : null,
  });
}
