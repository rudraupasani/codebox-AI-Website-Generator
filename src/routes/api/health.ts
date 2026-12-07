import { createFileRoute } from "@tanstack/react-router";
import { getDefaultGeminiModel, resolveGeminiApiKey } from "@/server/gemini";

export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: async () => {
        const serverConfigured = Boolean(resolveGeminiApiKey());

        return Response.json({
          ok: true,
          provider: "gemini",
          serverConfigured,
          defaultModel: getDefaultGeminiModel(),
          timestamp: new Date().toISOString(),
        });
      },
    },
  },
});
