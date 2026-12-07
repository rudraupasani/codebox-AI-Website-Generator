import { createFileRoute } from "@tanstack/react-router";
import {
  GeminiApiError,
  GenerateRequestSchema,
  generateWithGemini,
  resolveGeminiApiKey,
  streamGeminiGeneration,
} from "@/server/gemini";

export const Route = createFileRoute("/api/generate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let rawBody: unknown;
        try {
          rawBody = await request.json();
        } catch {
          return Response.json(
            { error: "Invalid JSON request body.", code: "BAD_JSON" },
            { status: 400 },
          );
        }

        const parsed = GenerateRequestSchema.safeParse(rawBody);
        if (!parsed.success) {
          return Response.json(
            {
              error: parsed.error.issues[0]?.message ?? "Invalid generation request.",
              code: "VALIDATION_ERROR",
              issues: parsed.error.issues,
            },
            { status: 400 },
          );
        }

        const apiKey = resolveGeminiApiKey();
        if (!apiKey) {
          return Response.json(
            {
              error: "AI generation service is not configured on the server.",
              code: "MISSING_API_KEY",
              hint: "Set GEMINI_API_KEY in the server .env file and restart the dev server.",
            },
            { status: 503 },
          );
        }

        const payload = parsed.data;

        if (payload.stream) {
          const stream = streamGeminiGeneration({
            payload,
            apiKey,
            signal: request.signal,
          });

          return new Response(stream, {
            status: 200,
            headers: {
              "Content-Type": "text/event-stream; charset=utf-8",
              "Cache-Control": "no-cache, no-transform",
              Connection: "keep-alive",
            },
          });
        }

        const abortController = new AbortController();
        const timeoutId = setTimeout(() => abortController.abort(), 90_000);
        const onRequestAbort = () => abortController.abort();
        request.signal.addEventListener("abort", onRequestAbort, { once: true });

        try {
          const result = await generateWithGemini({
            payload,
            apiKey,
            signal: abortController.signal,
          });
          return Response.json(result);
        } catch (error) {
          if (error instanceof GeminiApiError) {
            return Response.json(
              { error: error.message, code: error.code, hint: error.hint },
              { status: error.status },
            );
          }
          const message = error instanceof Error ? error.message : "Unexpected backend error";
          return Response.json({ error: message, code: "INTERNAL_ERROR" }, { status: 500 });
        } finally {
          clearTimeout(timeoutId);
          request.signal.removeEventListener("abort", onRequestAbort);
        }
      },
    },
  },
});
