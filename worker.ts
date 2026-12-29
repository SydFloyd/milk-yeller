import handler from "vinext/server/fetch-handler";
import { type R2BucketLike, withRequestContext } from "./lib/request-context";

type Env = Record<string, unknown> & { MEDIA_BUCKET?: R2BucketLike };

function secure(response: Response, path: string) {
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  headers.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (/^\/(?:admin|api)(?:\/|\.rsc$|$)|^\/(?:rss|sitemap)\.xml\/?$/.test(path)) {
    headers.set("Cache-Control", "no-store");
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

const worker = {
  async fetch(
    request: Request,
    env: Env,
    ctx: { waitUntil(promise: Promise<unknown>): void },
  ) {
    const url = new URL(request.url);
    if (url.hostname === "www.milk-yeller.com") {
      url.protocol = "https:";
      url.hostname = "milk-yeller.com";
      url.port = "";
      return secure(Response.redirect(url, 308), url.pathname);
    }

    const response = await withRequestContext(
      { env, mediaBucket: env.MEDIA_BUCKET },
      () => handler.fetch(request, env, ctx),
    );
    return secure(response, url.pathname);
  },
};

export default worker;
