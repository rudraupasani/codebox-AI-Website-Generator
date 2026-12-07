import { z } from "zod";
import {
  DESIGN_MODES,
  type DesignMode,
  type GenerationItem,
  type GenerationStep,
} from "@/lib/design-generator";
import { SYSTEM_PROMPT, buildUserPrompt } from "./system-prompt";

export const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";

export interface GeminiModelInfo {
  id: string;
  label: string;
  description: string;
  badge: string;
}

const GEMINI_FREE_MODEL_IDS = ["gemini-3.5-flash-lite"] as const;

export const GEMINI_CURATED_MODELS: GeminiModelInfo[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    description: "Fast, lightweight design generation",
    badge: "Free tier",
  },
];

export function getDefaultGeminiModel(): string {
  const configuredModel = process.env.GEMINI_DEFAULT_MODEL?.trim();
  return GEMINI_FREE_MODEL_IDS.find((id) => id === configuredModel) ?? GEMINI_FREE_MODEL_IDS[0];
}

export function resolveGeminiApiKey(): string | undefined {
  const serverKey = process.env.GEMINI_API_KEY?.trim() || process.env.GOOGLE_API_KEY?.trim();
  return serverKey || undefined;
}

export const GenerateRequestSchema = z.object({
  prompt: z.string().trim().min(1, "Prompt is required").max(8000, "Prompt is too long"),
  mode: z.enum(DESIGN_MODES as [DesignMode, ...DesignMode[]]).default("Web Design"),
  model: z.enum(GEMINI_FREE_MODEL_IDS).optional(),
  version: z.number().int().min(1).max(1000).default(1),
  stream: z.boolean().optional().default(true),
  temperature: z.number().min(0).max(2).optional().default(0.65),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4000),
      }),
    )
    .max(12)
    .optional(),
  previous: z
    .object({
      version: z.number().int().min(1),
      title: z.string().max(200),
      mode: z.enum(DESIGN_MODES as [DesignMode, ...DesignMode[]]),
      prompt: z.string().max(4000),
      html: z.string().max(150000),
    })
    .optional(),
});

export type GenerateRequestPayload = z.infer<typeof GenerateRequestSchema>;

const ParsedModelOutputSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  summary: z.string().trim().min(1).max(600).optional(),
  highlights: z.array(z.string().trim().min(1).max(80)).max(8).optional(),
  palette: z
    .object({
      bg: z.string().trim().optional(),
      surface: z.string().trim().optional(),
      text: z.string().trim().optional(),
      accent: z.string().trim().optional(),
    })
    .optional(),
  suggestions: z.array(z.string().trim().min(1).max(140)).max(6).optional(),
  html: z.string().trim().min(20),
});

export interface GeminiTelemetry {
  provider: "gemini";
  model: string;
  durationMs: number;
  promptTokens?: number;
  completionTokens?: number;
  totalTokens?: number;
  tokensPerSecond?: number;
}

export interface GenerateResultPayload {
  generation: GenerationItem;
  steps: GenerationStep[];
  assistantSummary: string;
  suggestions: string[];
  telemetry: GeminiTelemetry;
}

function normalizeHexOrColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(trimmed) || /^(rgb|hsl|oklch)\(/.test(trimmed)) {
    return trimmed;
  }
  return fallback;
}

function extractCssVar(html: string, name: string): string | undefined {
  const regex = new RegExp(`--${name}\\s*:\\s*([^;\\n}]+)`, "i");
  const match = html.match(regex);
  return match?.[1]?.trim();
}

function extractTitleFromHtml(html: string): string | undefined {
  const match = html.match(/<title>([^<]{1,100})<\/title>/i);
  return match?.[1]?.trim();
}

function stripMarkdownFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json|html)?\s*\n?([\s\S]*?)\n?```$/i);
  if (fenceMatch?.[1]) return fenceMatch[1].trim();
  return trimmed;
}

interface GeminiPart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponseChunk {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount?: number;
    candidatesTokenCount?: number;
    totalTokenCount?: number;
  };
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function extractTextFromParts(parts?: GeminiPart[]): string {
  if (!Array.isArray(parts)) return "";
  return parts
    .filter((p) => !p.thought && typeof p.text === "string")
    .map((p) => p.text ?? "")
    .join("");
}

export function parseGeminiDesignResponse(params: {
  rawContent: string;
  prompt: string;
  mode: DesignMode;
  version: number;
  previousVersion?: number;
}): {
  generation: GenerationItem;
  assistantSummary: string;
  suggestions: string[];
} {
  const { rawContent, prompt, mode, version, previousVersion } = params;
  const cleaned = stripMarkdownFences(rawContent);

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        parsedJson = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
      } catch {
        parsedJson = undefined;
      }
    }
  }

  const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  if (parsedJson) {
    const validated = ParsedModelOutputSchema.safeParse(parsedJson);
    if (validated.success) {
      const data = validated.data;
      const html = data.html;
      const title = data.title ?? extractTitleFromHtml(html) ?? `${mode} v${version}`;
      const summary =
        data.summary ?? `Generated ${mode.toLowerCase()} layout "${title}" with Codebox.`;
      const palette = {
        bg: normalizeHexOrColor(data.palette?.bg ?? extractCssVar(html, "bg"), "#fafafa"),
        surface: normalizeHexOrColor(
          data.palette?.surface ?? extractCssVar(html, "surface"),
          "#ffffff",
        ),
        text: normalizeHexOrColor(data.palette?.text ?? extractCssVar(html, "text"), "#0f172a"),
        accent: normalizeHexOrColor(
          data.palette?.accent ?? extractCssVar(html, "accent"),
          "#2563eb",
        ),
      };
      const highlights =
        data.highlights && data.highlights.length > 0
          ? data.highlights
          : [mode, "Codebox", "Responsive HTML5"];
      const suggestions =
        data.suggestions && data.suggestions.length > 0
          ? data.suggestions
          : [
              "Switch to dark mode",
              "Add an interactive pricing section",
              "Refine typography and spacing",
            ];

      return {
        generation: {
          id: `gen-${Date.now()}-${version}`,
          version,
          prompt,
          mode,
          title,
          summary,
          highlights,
          palette,
          html,
          createdAt: now,
          parentVersion: previousVersion,
        },
        assistantSummary: previousVersion
          ? `Updated **v${version}** from v${previousVersion}: ${summary}`
          : `Generated **v${version}** (${title}). ${summary}`,
        suggestions,
      };
    }
  }

  // Fallback if the model emitted raw HTML instead of JSON
  const htmlStart = cleaned.search(/<!doctype\s+html|<html[\s>]/i);
  if (htmlStart !== -1) {
    const html = cleaned.slice(htmlStart);
    const title = extractTitleFromHtml(html) ?? `${mode} v${version}`;
    return {
      generation: {
        id: `gen-${Date.now()}-${version}`,
        version,
        prompt,
        mode,
        title,
        summary: `Generated ${mode.toLowerCase()} preview with Codebox.`,
        highlights: [mode, "Codebox", "Responsive HTML5"],
        palette: {
          bg: normalizeHexOrColor(extractCssVar(html, "bg"), "#fafafa"),
          surface: normalizeHexOrColor(extractCssVar(html, "surface"), "#ffffff"),
          text: normalizeHexOrColor(extractCssVar(html, "text"), "#0f172a"),
          accent: normalizeHexOrColor(extractCssVar(html, "accent"), "#2563eb"),
        },
        html,
        createdAt: now,
        parentVersion: previousVersion,
      },
      assistantSummary: `Generated **v${version}** (${title}) using Codebox.`,
      suggestions: [
        "Switch to dark mode",
        "Add testimonials section",
        "Enhance interactive animations",
      ],
    };
  }

  throw new Error("Gemini response did not contain valid JSON or HTML output.");
}

export async function fetchGeminiModels(apiKey?: string): Promise<{
  models: GeminiModelInfo[];
  source: "live" | "curated";
}> {
  if (!apiKey) {
    return { models: GEMINI_CURATED_MODELS, source: "curated" };
  }

  const curatedMap = new Map(GEMINI_CURATED_MODELS.map((m) => [m.id, m]));

  try {
    const res = await fetch(`${GEMINI_API_BASE}/models?pageSize=50`, {
      headers: { "x-goog-api-key": apiKey },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return { models: GEMINI_CURATED_MODELS, source: "curated" };
    }

    const json = (await res.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        description?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    if (!Array.isArray(json.models) || json.models.length === 0) {
      return { models: GEMINI_CURATED_MODELS, source: "curated" };
    }

    const discovered: GeminiModelInfo[] = [];
    const seen = new Set<string>();

    for (const item of json.models) {
      const rawName = item.name?.trim() ?? "";
      const id = rawName.startsWith("models/") ? rawName.slice(7) : rawName;
      if (!id || seen.has(id)) continue;
      if (!curatedMap.has(id)) continue;
      if (/(embedding|imagen|veo|tts|audio|robotics|computer-use)/i.test(id)) continue;
      if (!item.supportedGenerationMethods?.includes("generateContent")) continue;

      seen.add(id);
      const preset = curatedMap.get(id);
      discovered.push(
        preset ?? {
          id,
          label: item.displayName?.trim() || id,
          description: item.description?.trim() || "Codebox generation model",
          badge: "Live",
        },
      );
    }

    if (discovered.length > 0) {
      // Keep curated order first for known models, followed by other live models
      const priorityOrder = new Map(GEMINI_CURATED_MODELS.map((m, i) => [m.id, i]));
      discovered.sort((a, b) => {
        const pa = priorityOrder.get(a.id) ?? 999;
        const pb = priorityOrder.get(b.id) ?? 999;
        if (pa !== pb) return pa - pb;
        return a.id.localeCompare(b.id);
      });
      return { models: discovered, source: "live" };
    }
  } catch {
    // Fall back to curated Gemini catalog
  }

  return { models: GEMINI_CURATED_MODELS, source: "curated" };
}

export class GeminiApiError extends Error {
  status: number;
  code: string;
  hint?: string;

  constructor(message: string, status: number, code: string, hint?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.hint = hint;
  }
}

async function openGeminiCompletion(params: {
  apiKey: string;
  model: string;
  userPrompt: string;
  temperature: number;
  stream: boolean;
  signal?: AbortSignal;
}): Promise<Response> {
  const { apiKey, model, userPrompt, temperature, stream, signal } = params;
  const cleanModel = model.startsWith("models/") ? model.slice(7) : model;
  const endpoint = stream
    ? `${GEMINI_API_BASE}/models/${encodeURIComponent(cleanModel)}:streamGenerateContent?alt=sse`
    : `${GEMINI_API_BASE}/models/${encodeURIComponent(cleanModel)}:generateContent`;

  const makeBody = (withJsonMime: boolean) =>
    JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_PROMPT }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: userPrompt }],
        },
      ],
      generationConfig: {
        temperature,
        maxOutputTokens: 40000,
        ...(withJsonMime ? { responseMimeType: "application/json" } : {}),
      },
    });

  const doFetch = (withJsonMime: boolean) =>
    fetch(endpoint, {
      method: "POST",
      headers: {
        "x-goog-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: makeBody(withJsonMime),
      signal,
    });

  let response = await doFetch(true);

  if (response.status === 400) {
    const errText = await response.clone().text();
    if (/response_mime_type|responseMimeType|JSON mode/i.test(errText)) {
      response = await doFetch(false);
    }
  }

  if (!response.ok) {
    const errBody = await response.text().catch(() => "");
    let upstreamMessage = `Gemini API returned HTTP ${response.status}`;
    try {
      const parsed = JSON.parse(errBody) as { error?: { message?: string } };
      upstreamMessage = parsed.error?.message ?? upstreamMessage;
    } catch {
      if (errBody) upstreamMessage = errBody.slice(0, 300);
    }

    if (response.status === 400 && /API key not valid/i.test(upstreamMessage)) {
      throw new GeminiApiError(
        upstreamMessage,
        401,
        "INVALID_API_KEY",
        "Check GEMINI_API_KEY in the server .env file.",
      );
    }
    if (response.status === 401 || response.status === 403) {
      throw new GeminiApiError(
        upstreamMessage,
        401,
        "INVALID_API_KEY",
        "Verify GEMINI_API_KEY in the server .env file.",
      );
    }
    if (response.status === 404) {
      throw new GeminiApiError(
        upstreamMessage,
        404,
        "MODEL_NOT_FOUND",
        `Model "${cleanModel}" is unavailable to this API project. No paid-model fallback will be used.`,
      );
    }
    if (response.status === 429) {
      throw new GeminiApiError(
        upstreamMessage,
        429,
        "RATE_LIMITED",
        "Free-tier Gemini quota reached. Wait for the quota to reset before trying again.",
      );
    }
    throw new GeminiApiError(upstreamMessage, 502, "UPSTREAM_ERROR");
  }

  return response;
}

export async function generateWithGemini(params: {
  payload: GenerateRequestPayload;
  apiKey: string;
  signal?: AbortSignal;
}): Promise<GenerateResultPayload> {
  const { payload, apiKey, signal } = params;
  const model = payload.model || getDefaultGeminiModel();
  const startedAt = Date.now();

  const userPrompt = buildUserPrompt({
    prompt: payload.prompt,
    mode: payload.mode,
    version: payload.version,
    history: payload.history,
    previous: payload.previous,
  });

  const response = await openGeminiCompletion({
    apiKey,
    model,
    userPrompt,
    temperature: payload.temperature,
    stream: false,
    signal,
  });

  const data = (await response.json()) as GeminiResponseChunk;
  const rawContent = extractTextFromParts(data.candidates?.[0]?.content?.parts);
  if (!rawContent) {
    throw new GeminiApiError("Gemini returned an empty response.", 502, "EMPTY_RESPONSE");
  }

  const parsed = parseGeminiDesignResponse({
    rawContent,
    prompt: payload.prompt,
    mode: payload.mode,
    version: payload.version,
    previousVersion: payload.previous?.version,
  });

  const durationMs = Math.max(1, Date.now() - startedAt);
  const completionTokens = data.usageMetadata?.candidatesTokenCount;
  const tokensPerSecond =
    completionTokens && durationMs > 0
      ? Math.round(completionTokens / (durationMs / 1000))
      : undefined;

  const steps: GenerationStep[] = [
    { label: "Prompt analyzed", detail: `${payload.mode} blueprint via ${model}` },
    {
      label: "Design tokens composed",
      detail: `Accent ${parsed.generation.palette.accent} on ${parsed.generation.palette.bg}`,
    },
    {
      label: "Codebox generation complete",
      detail: tokensPerSecond
        ? `v${payload.version} compiled at ~${tokensPerSecond} tok/s (${durationMs}ms)`
        : `v${payload.version} compiled in ${durationMs}ms`,
    },
  ];

  return {
    generation: parsed.generation,
    steps,
    assistantSummary: parsed.assistantSummary,
    suggestions: parsed.suggestions,
    telemetry: {
      provider: "gemini",
      model,
      durationMs,
      promptTokens: data.usageMetadata?.promptTokenCount,
      completionTokens,
      totalTokens: data.usageMetadata?.totalTokenCount,
      tokensPerSecond,
    },
  };
}

export function streamGeminiGeneration(params: {
  payload: GenerateRequestPayload;
  apiKey: string;
  signal?: AbortSignal;
}): ReadableStream<Uint8Array> {
  const { payload, apiKey, signal } = params;
  const model = payload.model || getDefaultGeminiModel();
  const encoder = new TextEncoder();

  const sendEvent = (
    controller: ReadableStreamDefaultController<Uint8Array>,
    event: string,
    data: unknown,
  ) => {
    controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  };

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const startedAt = Date.now();
      const timeoutController = new AbortController();
      const timeoutId = setTimeout(() => timeoutController.abort(), 90_000);
      const onParentAbort = () => timeoutController.abort();
      signal?.addEventListener("abort", onParentAbort, { once: true });

      try {
        sendEvent(controller, "status", {
          step: 0,
          label: "Connecting to Codebox",
          detail: `Sending ${payload.mode} prompt to ${model}`,
        });

        const userPrompt = buildUserPrompt({
          prompt: payload.prompt,
          mode: payload.mode,
          version: payload.version,
          history: payload.history,
          previous: payload.previous,
        });

        const upstream = await openGeminiCompletion({
          apiKey,
          model,
          userPrompt,
          temperature: payload.temperature,
          stream: true,
          signal: timeoutController.signal,
        });

        sendEvent(controller, "status", {
          step: 1,
          label: "Streaming UI architecture",
          detail: `Generating design tokens & responsive markup with ${model}`,
        });

        if (!upstream.body) {
          throw new GeminiApiError("Gemini stream returned an empty body.", 502, "EMPTY_STREAM");
        }

        const reader = upstream.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let fullContent = "";
        let lastProgressEmit = 0;
        let announcedStep2 = false;
        let usage: GeminiResponseChunk["usageMetadata"] = {};

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";

          for (const rawLine of lines) {
            const line = rawLine.trim();
            if (!line.startsWith("data:")) continue;
            const dataStr = line.slice(5).trim();
            if (!dataStr || dataStr === "[DONE]") continue;

            try {
              const chunk = JSON.parse(dataStr) as GeminiResponseChunk;
              if (chunk.error?.message) {
                throw new GeminiApiError(chunk.error.message, 502, "STREAM_ERROR");
              }

              const deltaText = extractTextFromParts(chunk.candidates?.[0]?.content?.parts);
              if (deltaText) {
                fullContent += deltaText;
                const now = Date.now();
                if (!announcedStep2 && fullContent.includes("<html")) {
                  announcedStep2 = true;
                  sendEvent(controller, "status", {
                    step: 2,
                    label: "Compiling live preview",
                    detail: "Writing interactive HTML, CSS & scripts",
                  });
                }
                if (now - lastProgressEmit > 120) {
                  lastProgressEmit = now;
                  sendEvent(controller, "delta", {
                    chars: fullContent.length,
                    elapsedMs: now - startedAt,
                  });
                }
              }

              if (chunk.usageMetadata) {
                usage = chunk.usageMetadata;
              }
            } catch (err) {
              if (err instanceof GeminiApiError) throw err;
            }
          }
        }

        const parsed = parseGeminiDesignResponse({
          rawContent: fullContent,
          prompt: payload.prompt,
          mode: payload.mode,
          version: payload.version,
          previousVersion: payload.previous?.version,
        });

        const durationMs = Math.max(1, Date.now() - startedAt);
        const completionTokens = usage?.candidatesTokenCount;
        const tokensPerSecond =
          completionTokens && durationMs > 0
            ? Math.round(completionTokens / (durationMs / 1000))
            : undefined;

        const result: GenerateResultPayload = {
          generation: parsed.generation,
          steps: [
            { label: "Prompt analyzed", detail: `${payload.mode} blueprint via ${model}` },
            {
              label: "Design tokens composed",
              detail: `Accent ${parsed.generation.palette.accent} on ${parsed.generation.palette.bg}`,
            },
            {
              label: "Codebox generation complete",
              detail: tokensPerSecond
                ? `v${payload.version} generated at ~${tokensPerSecond} tok/s (${durationMs}ms)`
                : `v${payload.version} generated in ${durationMs}ms`,
            },
          ],
          assistantSummary: parsed.assistantSummary,
          suggestions: parsed.suggestions,
          telemetry: {
            provider: "gemini",
            model,
            durationMs,
            promptTokens: usage?.promptTokenCount,
            completionTokens,
            totalTokens: usage?.totalTokenCount,
            tokensPerSecond,
          },
        };

        sendEvent(controller, "result", result);
      } catch (error) {
        if (error instanceof GeminiApiError) {
          sendEvent(controller, "error", {
            error: error.message,
            code: error.code,
            hint: error.hint,
            status: error.status,
          });
        } else {
          const message = error instanceof Error ? error.message : "Generation failed";
          sendEvent(controller, "error", {
            error: message,
            code: "INTERNAL_ERROR",
            status: 500,
          });
        }
      } finally {
        clearTimeout(timeoutId);
        signal?.removeEventListener("abort", onParentAbort);
        controller.close();
      }
    },
  });
}
