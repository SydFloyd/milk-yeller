import { AsyncLocalStorage } from "node:async_hooks";
import type { Pool } from "@neondatabase/serverless";

export interface R2BucketLike {
  put(
    key: string,
    data: ArrayBuffer,
    options: {
      httpMetadata: { contentType: string; cacheControl: string };
    },
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
  get(key: string): Promise<unknown>;
  head(key: string): Promise<unknown>;
}

type Bindings = { env?: Record<string, unknown>; mediaBucket?: R2BucketLike };
type RequestContext = Bindings & { pool?: Pool };
export const requestContext = new AsyncLocalStorage<RequestContext>();

export function setting(name: string) {
  const value = requestContext.getStore()?.env?.[name];
  return typeof value === "string" ? value : process.env[name];
}

// A Worker socket belongs to the request that opened it. Rendering can keep
// querying after fetch has returned headers, until the last chunk is read.
export function withRequestContext(bindings: Bindings, handle: () => Promise<Response>) {
  const context: RequestContext = { ...bindings };
  return requestContext.run(context, async () => {
    let closing: Promise<void> | undefined;
    const close = () => (closing ??= context.pool?.end() ?? Promise.resolve());

    try {
      const response = await handle();
      if (!response.body) {
        await close();
        return response;
      }

      const reader = response.body.getReader();
      const stream = new ReadableStream<Uint8Array>({
        async pull(controller) {
          try {
            const chunk = await requestContext.run(context, () => reader.read());
            if (!chunk.done) {
              controller.enqueue(chunk.value);
              return;
            }
            await close();
            controller.close();
          } catch (error) {
            await close();
            controller.error(error);
          }
        },
        async cancel(reason) {
          try {
            await requestContext.run(context, () => reader.cancel(reason));
          } finally {
            await close();
          }
        },
      });
      return new Response(stream, response);
    } catch (error) {
      await close();
      throw error;
    }
  });
}
