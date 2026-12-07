import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  Cpu,
  Eye,
  LayoutGrid,
  Loader2,
  MessageSquare,
  Plus,
  Sparkles,
  Square,
  Wand2,
} from "lucide-react";
import {
  DESIGN_MODES,
  STARTER_TEMPLATES,
  type ChatMessage,
  type DesignMode,
  type GenerationItem,
  type GenerationStep,
} from "@/lib/design-generator";
import { ChatGenerationCard } from "@/components/chat/generation-card";
import { PreviewWorkspace, type WorkspaceRightTab } from "@/components/chat/preview-workspace";
import { ThemeToggle } from "@/components/theme-toggle";

interface ChatSearch {
  prompt?: string;
  mode?: DesignMode;
}

interface GeminiModelOption {
  id: string;
  label: string;
  description: string;
  badge: string;
}

interface BackendHealth {
  ok: boolean;
  provider: string;
  serverConfigured: boolean;
  defaultModel: string;
}

interface StreamGenerateResult {
  generation: GenerationItem;
  steps: GenerationStep[];
  assistantSummary: string;
  suggestions: string[];
  telemetry: {
    provider: "gemini";
    model: string;
    durationMs: number;
    totalTokens?: number;
    tokensPerSecond?: number;
  };
}

const STORAGE_KEY = "create_design_gemini_workspace_v1";

const DEFAULT_GEMINI_MODELS: GeminiModelOption[] = [
  {
    id: "gemini-3.5-flash-lite",
    label: "Gemini 3.5 Flash-Lite",
    description: "Fast, lightweight design generation",
    badge: "Free tier",
  },
];

function isDesignMode(value: unknown): value is DesignMode {
  return typeof value === "string" && (DESIGN_MODES as string[]).includes(value);
}

export const Route = createFileRoute("/chat")({
  validateSearch: (search: Record<string, unknown>): ChatSearch => {
    const rawPrompt = typeof search.prompt === "string" ? search.prompt.trim() : "";
    return {
      prompt: rawPrompt.length > 0 ? rawPrompt : undefined,
      mode: isDesignMode(search.mode) ? search.mode : undefined,
    };
  },
  head: () => ({
    meta: [
      { title: "Workspace | Codebox" },
      {
        name: "description",
        content:
          "Create and refine websites and visual designs with Codebox. Browse generated versions and inspect live interactive previews side by side.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ChatWorkspacePage,
});

function ChatWorkspacePage() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [generations, setGenerations] = useState<GenerationItem[]>([]);
  const [activeGenerationId, setActiveGenerationId] = useState<string | undefined>(undefined);
  const [hydrated, setHydrated] = useState(false);
  const [authorized, setAuthorized] = useState(false);

  const [promptInput, setPromptInput] = useState("");
  const [selectedMode, setSelectedMode] = useState<DesignMode>(search.mode ?? "Web Design");
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);

  // Gemini backend state (server-managed key only)
  const [models, setModels] = useState<GeminiModelOption[]>(DEFAULT_GEMINI_MODELS);
  const [selectedModel, setSelectedModel] = useState<string>("gemini-3.5-flash-lite");
  const [modelsSource, setModelsSource] = useState<"live" | "curated">("curated");
  const [serverConfigured, setServerConfigured] = useState<boolean | null>(null);
  const [errorBanner, setErrorBanner] = useState<{
    message: string;
    hint?: string;
    lastPrompt?: string;
  } | null>(null);

  const [isGenerating, setIsGenerating] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [streamProgress, setStreamProgress] = useState<{
    label: string;
    detail: string;
    chars: number;
  }>({
    label: "Connecting to Codebox",
    detail: "Preparing prompt and design tokens",
    chars: 0,
  });

  const [rightTab, setRightTab] = useState<WorkspaceRightTab>("preview");
  const [mobilePane, setMobilePane] = useState<"chat" | "preview" | "generations">("chat");

  // Resizable split width (desktop)
  const [leftWidthPct, setLeftWidthPct] = useState(40);
  const [isDraggingSplit, setIsDraggingSplit] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const workspaceInitializedRef = useRef(false);
  const handledInitialSearchRef = useRef(false);
  const generationsRef = useRef<GenerationItem[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);
  const activeIdRef = useRef<string | undefined>(undefined);
  const selectedModelRef = useRef<string>(selectedModel);

  useEffect(() => {
    generationsRef.current = generations;
  }, [generations]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    activeIdRef.current = activeGenerationId;
  }, [activeGenerationId]);

  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const loadBackendStatus = useCallback(async () => {
    try {
      const [healthRes, modelsRes] = await Promise.all([
        fetch("/api/health"),
        fetch("/api/models"),
      ]);

      if (healthRes.ok) {
        const health = (await healthRes.json()) as BackendHealth;
        setServerConfigured(health.serverConfigured);
        if (health.defaultModel) {
          setSelectedModel((prev) => prev || health.defaultModel);
        }
      }

      if (modelsRes.ok) {
        const data = (await modelsRes.json()) as {
          models?: GeminiModelOption[];
          source?: "live" | "curated";
        };
        if (Array.isArray(data.models) && data.models.length > 0) {
          setModels(data.models);
          setModelsSource(data.source ?? "curated");
          setSelectedModel((current) =>
            data.models?.some((model) => model.id === current)
              ? current
              : (data.models?.[0]?.id ?? current),
          );
        }
      }
    } catch {
      // Keep curated defaults if backend probe fails temporarily
    }
  }, []);

  const activeGeneration = useMemo(
    () =>
      generations.find((g) => g.id === activeGenerationId) ?? generations[generations.length - 1],
    [generations, activeGenerationId],
  );

  const runGeneration = useCallback(
    async (rawPrompt: string, mode: DesignMode, baseGeneration?: GenerationItem) => {
      const trimmed = rawPrompt.trim();
      if (!trimmed) return;

      abortControllerRef.current?.abort();
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      setErrorBanner(null);
      const now = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const userMessage: ChatMessage = {
        id: `msg-u-${Date.now()}`,
        role: "user",
        content: trimmed,
        mode,
        timestamp: now,
      };

      const previousMessages = messagesRef.current;
      messagesRef.current = [...previousMessages, userMessage];
      setMessages((prev) => [...prev, userMessage]);
      setIsGenerating(true);
      setActiveStepIndex(0);
      setStreamProgress({
        label: "Connecting to Codebox",
        detail: `Sending ${mode} prompt to ${selectedModelRef.current}`,
        chars: 0,
      });
      setTemplatesOpen(false);
      setModeMenuOpen(false);
      setModelMenuOpen(false);

      const nextVersion =
        generationsRef.current.reduce((max, item) => Math.max(max, item.version), 0) + 1;
      const previous =
        baseGeneration ??
        generationsRef.current.find((g) => g.id === activeIdRef.current) ??
        generationsRef.current[generationsRef.current.length - 1];

      const historyPayload = previousMessages.slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          signal: abortController.signal,
          body: JSON.stringify({
            prompt: trimmed,
            mode,
            model: selectedModelRef.current,
            version: nextVersion,
            stream: true,
            history: historyPayload,
            previous: previous
              ? {
                  version: previous.version,
                  title: previous.title,
                  mode: previous.mode,
                  prompt: previous.prompt,
                  html: previous.html,
                }
              : undefined,
          }),
        });

        if (!response.ok) {
          const errJson = (await response.json().catch(() => ({}))) as {
            error?: string;
            hint?: string;
          };

          setErrorBanner({
            message: errJson.error ?? `Request failed (HTTP ${response.status})`,
            hint: errJson.hint,
            lastPrompt: trimmed,
          });
          setIsGenerating(false);
          return;
        }

        if (!response.body) {
          throw new Error("Empty response stream from backend.");
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        const streamState: {
          result: StreamGenerateResult | null;
          error: { error: string; hint?: string } | null;
        } = { result: null, error: null };

        const handleFrame = (frame: string) => {
          let eventName = "message";
          const dataLines: string[] = [];
          for (const line of frame.split(/\r?\n/)) {
            if (line.startsWith("event:")) {
              eventName = line.slice(6).trim();
            } else if (line.startsWith("data:")) {
              dataLines.push(line.slice(5).trim());
            }
          }
          if (dataLines.length === 0) return;

          let parsed: unknown;
          try {
            parsed = JSON.parse(dataLines.join("\n"));
          } catch {
            return;
          }

          if (eventName === "status") {
            const status = parsed as { step: number; label: string; detail: string };
            setActiveStepIndex(status.step);
            setStreamProgress((prev) => ({
              ...prev,
              label: status.label,
              detail: status.detail,
            }));
          } else if (eventName === "delta") {
            const delta = parsed as { chars: number };
            setStreamProgress((prev) => ({
              ...prev,
              chars: delta.chars,
            }));
          } else if (eventName === "result") {
            streamState.result = parsed as StreamGenerateResult;
          } else if (eventName === "error") {
            streamState.error = parsed as { error: string; hint?: string };
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            buffer += decoder.decode();
            break;
          }

          buffer += decoder.decode(value, { stream: true });
          const frames = buffer.split(/\r?\n\r?\n/);
          buffer = frames.pop() ?? "";
          frames.forEach(handleFrame);
        }
        if (buffer.trim()) handleFrame(buffer);

        const { result: completedResult, error: streamError } = streamState;
        if (streamError) {
          setErrorBanner({
            message: streamError.error,
            hint: streamError.hint,
            lastPrompt: trimmed,
          });
          setIsGenerating(false);
          return;
        }

        if (!completedResult) {
          throw new Error("Stream ended before returning a generated design.");
        }

        const finalGen: GenerationItem = {
          ...completedResult.generation,
          model: completedResult.telemetry.model,
          tokensPerSecond: completedResult.telemetry.tokensPerSecond,
          durationMs: completedResult.telemetry.durationMs,
          totalTokens: completedResult.telemetry.totalTokens,
        };

        const assistantMessage: ChatMessage = {
          id: `msg-a-${Date.now()}`,
          role: "assistant",
          content: completedResult.assistantSummary,
          timestamp: finalGen.createdAt,
          generationId: finalGen.id,
          steps: completedResult.steps,
          suggestions: completedResult.suggestions,
          model: completedResult.telemetry.model,
          tokensPerSecond: completedResult.telemetry.tokensPerSecond,
          durationMs: completedResult.telemetry.durationMs,
          totalTokens: completedResult.telemetry.totalTokens,
        };

        setGenerations((prev) => [...prev, finalGen]);
        setActiveGenerationId(finalGen.id);
        setMessages((prev) => [...prev, assistantMessage]);
        setRightTab("preview");
        setMobilePane("preview");
      } catch (err) {
        if ((err as { name?: string })?.name !== "AbortError") {
          const msg = err instanceof Error ? err.message : "Failed to reach generation backend.";
          setErrorBanner({
            message: msg,
            hint: "Please check the server connection and try again.",
            lastPrompt: trimmed,
          });
        }
      } finally {
        setIsGenerating(false);
      }
    },
    [],
  );

  // Enforce home prompt requirement and hydrate existing project sessions
  useEffect(() => {
    if (workspaceInitializedRef.current) return;
    workspaceInitializedRef.current = true;

    let loadedMessages: ChatMessage[] = [];
    let loadedGenerations: GenerationItem[] = [];
    let loadedActiveId: string | undefined;

    try {
      window.localStorage.removeItem("create_design_gemini_key");
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          messages?: ChatMessage[];
          generations?: GenerationItem[];
          activeGenerationId?: string;
        };
        if (Array.isArray(parsed.messages) && Array.isArray(parsed.generations)) {
          loadedMessages = parsed.messages;
          loadedGenerations = parsed.generations;
          loadedActiveId = parsed.activeGenerationId;
        }
      }
    } catch {
      // Ignore corrupted local storage
    }

    const hasPromptFromHome = Boolean(search.prompt);
    const hasExistingProject = loadedMessages.length > 0 || loadedGenerations.length > 0;

    if (!hasPromptFromHome && !hasExistingProject) {
      setAuthorized(false);
      setHydrated(true);
      void navigate({ to: "/", replace: true });
      return;
    }

    setAuthorized(true);
    void loadBackendStatus();

    setMessages(loadedMessages);
    setGenerations(loadedGenerations);
    setActiveGenerationId(loadedActiveId ?? loadedGenerations[loadedGenerations.length - 1]?.id);
    generationsRef.current = loadedGenerations;
    messagesRef.current = loadedMessages;
    activeIdRef.current = loadedActiveId;
    setHydrated(true);
  }, [loadBackendStatus, navigate, search.mode, search.prompt]);

  useEffect(() => {
    const prompt = search.prompt;
    if (!hydrated || !authorized || !prompt || handledInitialSearchRef.current) return;

    const timeoutId = window.setTimeout(() => {
      if (handledInitialSearchRef.current) return;
      handledInitialSearchRef.current = true;
      const initialMode = search.mode ?? "Web Design";
      setSelectedMode(initialMode);
      void runGeneration(prompt, initialMode);
      void navigate({ to: "/chat", search: {}, replace: true });
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [authorized, hydrated, navigate, runGeneration, search.mode, search.prompt]);

  // Persist workspace to localStorage after hydration
  useEffect(() => {
    if (!hydrated || !authorized) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          messages,
          generations,
          activeGenerationId,
        }),
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [authorized, hydrated, messages, generations, activeGenerationId]);

  // Scroll chat to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, isGenerating]);

  // Desktop split drag handler
  useEffect(() => {
    if (!isDraggingSplit) return;

    const handleMove = (e: PointerEvent) => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect || rect.width <= 0) return;
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setLeftWidthPct(Math.min(58, Math.max(28, pct)));
    };

    const handleUp = () => setIsDraggingSplit(false);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [isDraggingSplit]);

  const handleSend = () => {
    if (!promptInput.trim() || isGenerating) return;
    const text = promptInput;
    setPromptInput("");
    void runGeneration(text, selectedMode);
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
  };

  const handleNewProject = () => {
    abortControllerRef.current?.abort();
    setIsGenerating(false);
    setErrorBanner(null);
    setMessages([]);
    setGenerations([]);
    setActiveGenerationId(undefined);
    setPromptInput("");
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    void navigate({ to: "/", replace: true });
  };

  const handleUpdateCode = (id: string, html: string) => {
    setGenerations((prev) => prev.map((g) => (g.id === id ? { ...g, html } : g)));
  };

  const handleDeleteGeneration = (id: string) => {
    setGenerations((prev) => {
      const next = prev.filter((g) => g.id !== id);
      if (activeGenerationId === id) {
        setActiveGenerationId(next[next.length - 1]?.id);
      }
      return next;
    });
  };

  const handleRemixGeneration = (gen: GenerationItem) => {
    setSelectedMode(gen.mode);
    setActiveGenerationId(gen.id);
    setPromptInput(`Refine v${gen.version} (${gen.title}): `);
    setMobilePane("chat");
  };

  const generationMap = useMemo(() => {
    const map = new Map<string, GenerationItem>();
    for (const g of generations) {
      map.set(g.id, g);
    }
    return map;
  }, [generations]);

  const lastAssistantId = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === "assistant") return messages[i].id;
    }
    return undefined;
  }, [messages]);

  if (!hydrated || !authorized) {
    return (
      <div className="flex h-screen items-center justify-center bg-white px-4 text-center">
        <div className="flex items-center gap-2.5 text-sm text-neutral-500">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Opening project workspace…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-white text-neutral-900">
      {/* Top Workspace Header */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-neutral-200 bg-white px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-100 hover:text-neutral-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Codebox</span>
          </Link>

          <div className="hidden h-4 w-px bg-neutral-200 sm:block" />

          <div className="flex min-w-0 items-center gap-2">
            <h1 className="truncate text-sm font-semibold text-neutral-900">
              {activeGeneration?.title ?? "Codebox Design Studio"}
            </h1>
            {activeGeneration && (
              <span className="hidden shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 sm:inline-flex">
                v{activeGeneration.version}
              </span>
            )}
          </div>
        </div>

        {/* Mobile View Switcher */}
        <div className="flex items-center rounded-xl bg-neutral-100 p-0.5 lg:hidden">
          <button
            type="button"
            onClick={() => setMobilePane("chat")}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
              mobilePane === "chat" ? "bg-white text-neutral-900 shadow-xs" : "text-neutral-600"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Chat
          </button>
          <button
            type="button"
            onClick={() => {
              setRightTab("preview");
              setMobilePane("preview");
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
              mobilePane === "preview" ? "bg-white text-neutral-900 shadow-xs" : "text-neutral-600"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Preview
          </button>
          <button
            type="button"
            onClick={() => {
              setRightTab("generations");
              setMobilePane("generations");
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
              mobilePane === "generations"
                ? "bg-white text-neutral-900 shadow-xs"
                : "text-neutral-600"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            {generations.length}
          </button>
        </div>

        {/* Right Header Controls */}
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {serverConfigured !== null && (
            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium md:inline-flex ${
                serverConfigured
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                  : "border-amber-200 bg-amber-50/80 text-amber-800"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  serverConfigured ? "bg-emerald-500" : "bg-amber-500"
                }`}
              />
              {serverConfigured ? "Codebox Ready" : "Server Key Missing"}
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              setRightTab("generations");
              setMobilePane("generations");
            }}
            className="hidden items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 sm:inline-flex"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-neutral-500" />
            All Generations ({generations.length})
          </button>
          <button
            type="button"
            onClick={handleNewProject}
            className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-neutral-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">New Project</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div ref={containerRef} className="flex min-h-0 flex-1 overflow-hidden">
        {/* LEFT PANE: Chat & Generation Timeline */}
        <section
          style={{ "--left-w": `${leftWidthPct}%` } as React.CSSProperties}
          className={`${
            mobilePane === "chat" ? "flex" : "hidden"
          } min-h-0 w-full flex-col border-neutral-200 bg-white lg:flex lg:w-[var(--left-w)] lg:shrink-0 lg:border-r`}
        >
          {/* Chat Feed */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
            <div className="mx-auto flex max-w-2xl flex-col gap-5">
              {messages.map((msg) => {
                if (msg.role === "user") {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[88%] rounded-2xl rounded-br-md bg-neutral-900 px-4 py-3 text-sm text-white shadow-xs">
                        <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] text-neutral-400">
                          {msg.mode && <span>{msg.mode}</span>}
                          <span>{msg.timestamp}</span>
                        </div>
                      </div>
                    </div>
                  );
                }

                const gen = msg.generationId ? generationMap.get(msg.generationId) : undefined;
                const showSuggestions = msg.id === lastAssistantId && !isGenerating;

                return (
                  <div key={msg.id} className="flex gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      {msg.steps && msg.steps.length > 0 && (
                        <div className="mb-2.5 space-y-1 rounded-xl border border-neutral-100 bg-neutral-50/80 p-2.5">
                          {msg.steps.map((step) => (
                            <div
                              key={step.label}
                              className="flex items-center gap-2 text-xs text-neutral-600"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                              <span className="font-medium text-neutral-800">{step.label}</span>
                              <span className="truncate text-neutral-400">— {step.detail}</span>
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="text-sm leading-relaxed text-neutral-800">
                        {msg.content.split("**").map((part, idx) =>
                          idx % 2 === 1 ? (
                            <strong key={idx} className="font-semibold text-neutral-900">
                              {part}
                            </strong>
                          ) : (
                            <span key={idx}>{part}</span>
                          ),
                        )}
                      </p>

                      {gen && (
                        <ChatGenerationCard
                          generation={gen}
                          isActive={gen.id === activeGeneration?.id}
                          onSelect={(id) => {
                            setActiveGenerationId(id);
                            setRightTab("preview");
                            setMobilePane("preview");
                          }}
                          onOpenCode={(id) => {
                            setActiveGenerationId(id);
                            setRightTab("code");
                            setMobilePane("preview");
                          }}
                        />
                      )}

                      {showSuggestions && msg.suggestions && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {msg.suggestions.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => void runGeneration(suggestion, selectedMode)}
                              className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700 transition hover:border-blue-300 hover:bg-blue-50/50 hover:text-blue-700"
                            >
                              + {suggestion}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isGenerating && (
                <div className="flex gap-3">
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  </div>
                  <div className="flex-1 rounded-2xl border border-blue-200/70 bg-blue-50/40 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-blue-900">
                        {streamProgress.label}
                      </span>
                      {streamProgress.chars > 0 && (
                        <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[10px] font-medium text-blue-700 ring-1 ring-blue-200">
                          {streamProgress.chars.toLocaleString()} chars
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-blue-700/80">{streamProgress.detail}</p>
                    <div className="mt-2.5 space-y-1.5">
                      {[
                        "Connecting to Codebox",
                        "Streaming UI architecture & tokens",
                        "Compiling interactive live preview",
                      ].map((label, idx) => {
                        const done = idx < activeStepIndex;
                        const current = idx === activeStepIndex;
                        return (
                          <div
                            key={label}
                            className={`flex items-center gap-2 text-xs ${
                              done
                                ? "text-emerald-700"
                                : current
                                  ? "font-medium text-blue-800"
                                  : "text-neutral-400"
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                            ) : current ? (
                              <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-blue-600" />
                            ) : (
                              <span className="h-3.5 w-3.5 shrink-0 rounded-full border border-neutral-300" />
                            )}
                            <span>{label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {errorBanner && (
                <div className="rounded-2xl border border-red-200 bg-red-50/80 p-3.5 text-xs text-red-900">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold">{errorBanner.message}</div>
                      {errorBanner.hint && (
                        <p className="mt-0.5 text-red-700">{errorBanner.hint}</p>
                      )}
                      {errorBanner.lastPrompt && (
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              void runGeneration(errorBanner.lastPrompt!, selectedMode)
                            }
                            className="rounded-lg bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700"
                          >
                            Retry
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          </div>

          {/* Prompt Composer */}
          <div className="shrink-0 border-t border-neutral-200 bg-white p-3 sm:p-4">
            {templatesOpen && (
              <div className="mb-2.5 grid grid-cols-1 gap-1.5 rounded-xl border border-neutral-200 bg-neutral-50 p-2 sm:grid-cols-2">
                {STARTER_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => {
                      setSelectedMode(tpl.mode);
                      void runGeneration(tpl.prompt, tpl.mode);
                    }}
                    className="rounded-lg bg-white px-2.5 py-2 text-left text-xs ring-1 ring-neutral-200/80 transition hover:ring-blue-400"
                  >
                    <div className="font-semibold text-neutral-900">{tpl.label}</div>
                    <div className="truncate text-[11px] text-neutral-500">{tpl.mode}</div>
                  </button>
                ))}
              </div>
            )}

            <div className="relative rounded-2xl border border-neutral-200 bg-neutral-50/70 p-2.5 focus-within:border-blue-400 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-500/10">
              <textarea
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={
                  activeGeneration
                    ? `Describe changes to v${activeGeneration.version}…`
                    : "Refine your design…"
                }
                className="block max-h-36 w-full resize-none bg-transparent px-1.5 py-1 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex flex-wrap items-center gap-1.5">
                  {/* Design Mode Selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setModeMenuOpen((o) => !o);
                        setModelMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                    >
                      {selectedMode}
                      <ChevronDown className="h-3 w-3 text-neutral-500" />
                    </button>

                    {modeMenuOpen && (
                      <div className="absolute bottom-9 left-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg">
                        {DESIGN_MODES.map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              setSelectedMode(mode);
                              setModeMenuOpen(false);
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                              selectedMode === mode
                                ? "bg-blue-50 font-semibold text-blue-700"
                                : "text-neutral-700 hover:bg-neutral-100"
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Gemini Model Selector */}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        setModelMenuOpen((o) => !o);
                        setModeMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                      title="Select Codebox model"
                    >
                      <Cpu className="h-3 w-3 text-blue-600" />
                      <span className="max-w-[140px] truncate">{selectedModel}</span>
                      <ChevronDown className="h-3 w-3 text-neutral-500" />
                    </button>

                    {modelMenuOpen && (
                      <div className="absolute bottom-9 left-0 z-30 max-h-72 w-72 overflow-y-auto rounded-xl border border-neutral-200 bg-white p-1.5 shadow-xl">
                        <div className="flex items-center justify-between px-2 py-1 text-[10px] font-semibold tracking-wide text-neutral-400 uppercase">
                          <span>Free-tier Codebox models</span>
                          <span>{modelsSource === "live" ? "Live API" : "Catalog"}</span>
                        </div>
                        {models.map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => {
                              setSelectedModel(m.id);
                              setModelMenuOpen(false);
                            }}
                            className={`flex w-full flex-col rounded-lg px-2.5 py-2 text-left transition ${
                              selectedModel === m.id
                                ? "bg-blue-50 text-blue-950"
                                : "text-neutral-800 hover:bg-neutral-100"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold">{m.id}</span>
                              <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-medium text-neutral-600 ring-1 ring-neutral-200">
                                {m.badge}
                              </span>
                            </div>
                            <span className="mt-0.5 line-clamp-1 text-[11px] text-neutral-500">
                              {m.description}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setTemplatesOpen((o) => !o)}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium transition ${
                      templatesOpen
                        ? "bg-blue-50 text-blue-700"
                        : "text-neutral-500 hover:bg-neutral-200/60 hover:text-neutral-900"
                    }`}
                  >
                    <Wand2 className="h-3 w-3" />
                    Ideas
                  </button>
                </div>

                {isGenerating ? (
                  <button
                    type="button"
                    onClick={handleStopGenerating}
                    aria-label="Stop generation"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 text-white hover:bg-neutral-800"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={!promptInput.trim()}
                    aria-label="Send prompt"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-blue-600 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* DRAG HANDLE (Desktop) */}
        <div
          role="separator"
          aria-orientation="vertical"
          onPointerDown={() => setIsDraggingSplit(true)}
          className="hidden w-1.5 shrink-0 cursor-col-resize items-center justify-center bg-neutral-100 transition hover:bg-blue-200 lg:flex"
          title="Drag to resize panels"
        >
          <div className="h-8 w-0.5 rounded-full bg-neutral-300" />
        </div>

        {/* RIGHT PANE: Live Preview, All Generations Gallery & Code */}
        <section
          className={`${
            mobilePane === "preview" || mobilePane === "generations" ? "flex" : "hidden"
          } min-h-0 min-w-0 flex-1 flex-col lg:flex`}
        >
          <PreviewWorkspace
            generations={generations}
            activeGeneration={activeGeneration}
            activeTab={rightTab}
            onTabChange={(tab) => {
              setRightTab(tab);
              if (tab === "generations") setMobilePane("generations");
              else setMobilePane("preview");
            }}
            onSelectGeneration={(id) => setActiveGenerationId(id)}
            onUpdateCode={handleUpdateCode}
            onRemixGeneration={handleRemixGeneration}
            onDeleteGeneration={handleDeleteGeneration}
            isGenerating={isGenerating}
            isDraggingSplit={isDraggingSplit}
          />
        </section>
      </div>
    </div>
  );
}
