import { redis } from "@/lib/redis";
import { notFound } from "next/navigation";

function getNow(headers) {
  if (process.env.TEST_MODE === "1") {
    const header = headers.get("x-test-now-ms");
    if (header) return Number(header);
  }
  return Date.now();
}

export default async function PastePage(props) {
  const params = await props.params;
  const headers = props.headers;

  const id = params.id;
  const key = `paste:${id}`;

  const paste = await redis.get(key);

  if (!paste) {
    notFound();
  }

  const now = getNow(headers);

  // TTL check
  if (paste.expires_at && now >= paste.expires_at) {
    await redis.del(key);
    notFound();
  }

  // view count check
  if (paste.remaining_views !== null) {
    if (paste.remaining_views <= 0) {
      await redis.del(key);
      notFound();
    }

    paste.remaining_views -= 1;
    await redis.set(key, paste);
  }

  return (
    <main style={{ padding: 20, whiteSpace: "pre-wrap" }}>
      <h1>Paste</h1>
      <pre>{paste.content}</pre>
    </main>
  );
}
