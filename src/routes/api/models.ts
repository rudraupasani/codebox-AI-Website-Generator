import { createFileRoute } from "@tanstack/react-router";
import { fetchGeminiModels, getDefaultGeminiModel, resolveGeminiApiKey } from "@/server/gemini";

export const Route = createFileRoute("/api/models")({
  server: {
    handlers: {
      GET: async () => {
        const apiKey = resolveGeminiApiKey();
        const { models, source } = await fetchGeminiModels(apiKey);

        return Response.json({
          provider: "gemini",
          defaultModel: getDefaultGeminiModel(),
          source,
          models,
        });
      },
    },
  },
});
