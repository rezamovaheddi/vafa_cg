import type { NextRequest } from "next/server";

export const runtime = "nodejs";

async function proxy(
  request: NextRequest,
  context: RouteContext<"/api/v1/[...path]">,
) {
  const { path } = await context.params;
  const url = new URL(process.env.VAFA_API_URL || "http://127.0.0.1:8090");
  url.pathname = "/api/v1/" + path.map(encodeURIComponent).join("/");
  url.search = request.nextUrl.search;
  const headers = new Headers();
  for (const name of [
    "content-type",
    "cookie",
    "origin",
    "x-vafa-csrf",
    "idempotency-key",
  ]) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  try {
    const upstream = await fetch(url, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method)
        ? undefined
        : await request.text(),
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(17_000),
    });
    const output = new Headers({ "Cache-Control": "no-store" });
    for (const cookie of upstream.headers.getSetCookie())
      output.append("Set-Cookie", cookie);
    const location = upstream.headers.get("location");
    if (location) output.set("Location", location);
    const type = upstream.headers.get("content-type");
    if (type) output.set("Content-Type", type);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: output,
    });
  } catch {
    return Response.json({ error: "api_unavailable" }, { status: 503 });
  }
}

export {
  proxy as GET,
  proxy as POST,
  proxy as PATCH,
  proxy as PUT,
  proxy as DELETE,
};
