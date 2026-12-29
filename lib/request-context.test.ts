import type { Pool } from "@neondatabase/serverless";
import { describe, expect, it, vi } from "vitest";
import { requestContext, withRequestContext } from "./request-context";

describe("per-request pool", () => {
  it.each(["read", "cancel", "error", "no body", "throw"])(
    "closes once on %s",
    async (mode) => {
      const end = vi.fn(async () => {});
      const response = withRequestContext({}, async () => {
        requestContext.getStore()!.pool = { end } as unknown as Pool;
        if (mode === "throw") throw Error("handler");
        if (mode === "no body") return new Response(null, { status: 204 });
        return new Response(
          new ReadableStream({
            start(controller) {
              controller.enqueue(Uint8Array.of(65));
              if (mode === "read") controller.close();
            },
            pull(controller) {
              if (mode === "error") controller.error(Error("stream"));
            },
          }),
        );
      });
      if (mode === "throw") await expect(response).rejects.toThrow("handler");
      else {
        const result = await response;
        if (mode === "no body") expect(result.status).toBe(204);
        else {
          expect(end).not.toHaveBeenCalled();
          if (mode === "cancel") await result.body!.cancel();
          if (mode === "read") expect(await result.text()).toBe("A");
          if (mode === "error") await expect(result.text()).rejects.toThrow("stream");
        }
      }
      expect(end).toHaveBeenCalledTimes(1);
      expect(requestContext.getStore()).toBeUndefined();
    },
  );
});
