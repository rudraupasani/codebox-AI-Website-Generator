import { useEffect, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  LayoutGrid,
  Monitor,
  RotateCw,
  Smartphone,
  Sparkles,
  Tablet,
} from "lucide-react";
import type { GenerationItem } from "@/lib/design-generator";
import { GalleryGenerationCard } from "./generation-card";

export type WorkspaceRightTab = "preview" | "generations" | "code";
export type DeviceViewport = "desktop" | "tablet" | "mobile";

interface PreviewWorkspaceProps {
  generations: GenerationItem[];
  activeGeneration: GenerationItem | undefined;
  activeTab: WorkspaceRightTab;
  onTabChange: (tab: WorkspaceRightTab) => void;
  onSelectGeneration: (id: string) => void;
  onUpdateCode: (id: string, html: string) => void;
  onRemixGeneration: (generation: GenerationItem) => void;
  onDeleteGeneration: (id: string) => void;
  isGenerating: boolean;
  isDraggingSplit?: boolean;
}

export function PreviewWorkspace({
  generations,
  activeGeneration,
  activeTab,
  onTabChange,
  onSelectGeneration,
  onUpdateCode,
  onRemixGeneration,
  onDeleteGeneration,
  isGenerating,
  isDraggingSplit = false,
}: PreviewWorkspaceProps) {
  const [viewport, setViewport] = useState<DeviceViewport>("desktop");
  const [refreshKey, setRefreshKey] = useState(0);
  const [copied, setCopied] = useState(false);
  const [draftCode, setDraftCode] = useState(activeGeneration?.html ?? "");

  useEffect(() => {
    setDraftCode(activeGeneration?.html ?? "");
  }, [activeGeneration?.id, activeGeneration?.html]);

  const handleCopy = async () => {
    if (!activeGeneration) return;
    try {
      await navigator.clipboard.writeText(activeGeneration.html);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts.
    }
  };

  const handleDownload = () => {
    if (!activeGeneration) return;
    const blob = new Blob([activeGeneration.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `create-design-v${activeGeneration.version}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenInNewTab = () => {
    if (!activeGeneration) return;
    const blob = new Blob([activeGeneration.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const hasUnsavedCode = Boolean(activeGeneration && draftCode !== activeGeneration.html);

  const viewportWidthClass =
    viewport === "mobile"
      ? "w-[390px] max-w-full"
      : viewport === "tablet"
        ? "w-[768px] max-w-full"
        : "w-full";

  return (
    <div className="flex h-full min-h-0 flex-col bg-neutral-50">
      {/* Workspace Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-white px-3 py-2.5 sm:px-4">
        {/* View Switcher */}
        <div className="inline-flex items-center rounded-xl bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => onTabChange("preview")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "preview"
                ? "bg-white text-neutral-900 shadow-xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            Live Preview
          </button>
          <button
            type="button"
            onClick={() => onTabChange("generations")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "generations"
                ? "bg-white text-neutral-900 shadow-xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            All Generations
            <span className="rounded-full bg-neutral-200/80 px-1.5 py-0.2 text-[10px] font-semibold text-neutral-800">
              {generations.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange("code")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              activeTab === "code"
                ? "bg-white text-neutral-900 shadow-xs"
                : "text-neutral-600 hover:text-neutral-900"
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            Code
          </button>
        </div>

        {/* Viewport & Actions */}
        <div className="flex items-center gap-1.5">
          {activeTab === "preview" && (
            <div className="hidden items-center rounded-xl border border-neutral-200 bg-neutral-50 p-0.5 sm:inline-flex">
              {(
                [
                  { id: "desktop", icon: Monitor, label: "Desktop" },
                  { id: "tablet", icon: Tablet, label: "Tablet (768px)" },
                  { id: "mobile", icon: Smartphone, label: "Mobile (390px)" },
                ] as const
              ).map((device) => (
                <button
                  key={device.id}
                  type="button"
                  title={device.label}
                  onClick={() => setViewport(device.id)}
                  className={`rounded-lg p-1.5 transition ${
                    viewport === device.id
                      ? "bg-white text-neutral-900 shadow-xs"
                      : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  <device.icon className="h-3.5 w-3.5" />
                </button>
              ))}
            </div>
          )}

          {activeGeneration && (
            <>
              {activeTab === "preview" && (
                <button
                  type="button"
                  onClick={() => setRefreshKey((k) => k + 1)}
                  title="Reload preview"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                title="Copy HTML"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Copy className="h-3.5 w-3.5" />
                )}
                <span className="hidden xl:inline">{copied ? "Copied" : "Copy"}</span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                title="Download HTML"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Export</span>
              </button>
              <button
                type="button"
                onClick={handleOpenInNewTab}
                title="Open preview in new tab"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
              >
                <ExternalLink className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        {activeTab === "preview" && (
          <>
            {activeGeneration ? (
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center p-3 sm:p-4">
                <div
                  className={`flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-neutral-200/90 bg-white shadow-sm transition-all duration-200 ${viewportWidthClass}`}
                >
                  {/* Browser Chrome */}
                  <div className="flex items-center justify-between gap-3 border-b border-neutral-200/80 bg-neutral-50/90 px-3.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                    </div>
                    <div className="flex min-w-0 flex-1 items-center justify-center">
                      <div className="truncate rounded-full border border-neutral-200 bg-white px-3 py-0.5 text-[11px] text-neutral-500">
                        preview://create.design/v{activeGeneration.version} ·{" "}
                        {activeGeneration.mode}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-medium text-blue-700">
                      v{activeGeneration.version}
                    </span>
                  </div>

                  {/* Live Iframe */}
                  <div className="relative min-h-0 flex-1 bg-white">
                    <iframe
                      key={`${activeGeneration.id}-${refreshKey}`}
                      srcDoc={activeGeneration.html}
                      sandbox="allow-scripts"
                      title={`Live preview ${activeGeneration.title}`}
                      className={`h-full w-full border-0 bg-white ${
                        isDraggingSplit ? "pointer-events-none" : ""
                      }`}
                    />
                    {isGenerating && (
                      <div className="absolute inset-0 flex items-center justify-center bg-white/75 backdrop-blur-xs">
                        <div className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white px-4 py-2 text-xs font-medium text-neutral-800 shadow-md">
                          <Sparkles className="h-4 w-4 animate-pulse text-blue-600" />
                          Generating next live preview…
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
                  <Sparkles className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-2xl text-neutral-900">
                  Your live preview appears here
                </h3>
                <p className="mt-1.5 max-w-sm text-sm text-neutral-500">
                  Describe a landing page, dashboard, portfolio, or storefront in the chat to
                  generate a live interactive preview.
                </p>
              </div>
            )}

            {/* Quick Version Strip */}
            {generations.length > 0 && (
              <div className="flex items-center gap-2 overflow-x-auto border-t border-neutral-200 bg-white px-4 py-2">
                <span className="shrink-0 text-[11px] font-medium text-neutral-500">
                  Generations:
                </span>
                <div className="flex items-center gap-1.5">
                  {generations.map((gen) => {
                    const active = gen.id === activeGeneration?.id;
                    return (
                      <button
                        key={gen.id}
                        type="button"
                        onClick={() => onSelectGeneration(gen.id)}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? "bg-neutral-900 text-white"
                            : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"
                        }`}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: gen.palette.accent }}
                        />
                        v{gen.version}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {activeTab === "generations" && (
          <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl text-neutral-900">All Generations</h2>
                <p className="text-xs text-neutral-500">
                  Click any card to load it into Live Preview, inspect its code, or iterate.
                </p>
              </div>
              <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 text-xs font-medium text-neutral-700">
                {generations.length} {generations.length === 1 ? "version" : "versions"}
              </span>
            </div>

            {generations.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-neutral-300 bg-white p-10 text-center text-sm text-neutral-500">
                No generations yet. Send a prompt in chat to create your first version.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {[...generations].reverse().map((gen) => (
                  <GalleryGenerationCard
                    key={gen.id}
                    generation={gen}
                    isActive={gen.id === activeGeneration?.id}
                    canDelete={generations.length > 1}
                    onSelect={(id) => {
                      onSelectGeneration(id);
                      onTabChange("preview");
                    }}
                    onOpenCode={(id) => {
                      onSelectGeneration(id);
                      onTabChange("code");
                    }}
                    onRemix={onRemixGeneration}
                    onDelete={onDeleteGeneration}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "code" && (
          <div className="flex min-h-0 flex-1 flex-col bg-neutral-950 text-neutral-100">
            {activeGeneration ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-800 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs text-neutral-400">
                    <span className="rounded bg-neutral-800 px-2 py-0.5 font-mono text-neutral-200">
                      index.html
                    </span>
                    <span>v{activeGeneration.version}</span>
                    <span>· {draftCode.split("\n").length} lines</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {hasUnsavedCode && (
                      <button
                        type="button"
                        onClick={() => setDraftCode(activeGeneration.html)}
                        className="rounded-lg border border-neutral-700 px-2.5 py-1 text-xs text-neutral-300 hover:bg-neutral-800"
                      >
                        Reset
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!hasUnsavedCode}
                      onClick={() => {
                        onUpdateCode(activeGeneration.id, draftCode);
                        onTabChange("preview");
                      }}
                      className="rounded-lg bg-blue-600 px-3 py-1 text-xs font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Apply to Live Preview
                    </button>
                  </div>
                </div>
                <textarea
                  value={draftCode}
                  onChange={(e) => setDraftCode(e.target.value)}
                  spellCheck={false}
                  className="min-h-0 flex-1 resize-none bg-neutral-950 p-4 font-mono text-xs leading-relaxed text-neutral-200 focus:outline-none"
                />
              </>
            ) : (
              <div className="flex flex-1 items-center justify-center p-8 text-sm text-neutral-400">
                Generate a design first to inspect or edit its HTML.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
