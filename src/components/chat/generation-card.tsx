import { useEffect, useRef, useState } from "react";
import { Check, Code2, Eye, Layers, Sparkles, Trash2 } from "lucide-react";
import type { GenerationItem } from "@/lib/design-generator";

interface ChatGenerationCardProps {
  generation: GenerationItem;
  isActive: boolean;
  onSelect: (id: string) => void;
  onOpenCode: (id: string) => void;
}

export function ChatGenerationCard({
  generation,
  isActive,
  onSelect,
  onOpenCode,
}: ChatGenerationCardProps) {
  return (
    <div
      className={`mt-3 overflow-hidden rounded-2xl border transition ${
        isActive
          ? "border-blue-500/70 bg-blue-50/40 shadow-sm"
          : "border-neutral-200 bg-white hover:border-neutral-300"
      }`}
    >
      <div className="flex items-start justify-between gap-3 p-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-white">
              v{generation.version}
            </span>
            <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
              {generation.mode}
            </span>
            {generation.model && (
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                {generation.model}
                {generation.tokensPerSecond ? ` · ${generation.tokensPerSecond} tok/s` : ""}
              </span>
            )}
            <span className="text-[11px] text-neutral-400">{generation.createdAt}</span>
          </div>
          <h4 className="mt-1.5 truncate text-sm font-semibold text-neutral-900">
            {generation.title}
          </h4>
          <p className="mt-0.5 line-clamp-2 text-xs text-neutral-600">{generation.summary}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1 pt-0.5" title="Color palette">
          {[
            generation.palette.bg,
            generation.palette.surface,
            generation.palette.text,
            generation.palette.accent,
          ].map((color, idx) => (
            <span
              key={idx}
              className="h-3.5 w-3.5 rounded-full border border-black/10"
              style={{ backgroundColor: color }}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 px-3.5 pb-3">
        {generation.highlights.slice(0, 3).map((item) => (
          <span
            key={item}
            className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-600"
          >
            {item}
          </span>
        ))}
      </div>

      <div className="flex items-center justify-between border-t border-neutral-100 bg-neutral-50/70 px-3.5 py-2">
        <button
          type="button"
          onClick={() => onSelect(generation.id)}
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
            isActive
              ? "bg-blue-600 text-white"
              : "bg-white text-neutral-800 ring-1 ring-neutral-200 hover:bg-neutral-100"
          }`}
        >
          {isActive ? <Check className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {isActive ? "Active in Preview" : `Preview v${generation.version}`}
        </button>

        <button
          type="button"
          onClick={() => onOpenCode(generation.id)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-200/60 hover:text-neutral-900"
        >
          <Code2 className="h-3.5 w-3.5" /> Code
        </button>
      </div>
    </div>
  );
}

interface GalleryGenerationCardProps {
  generation: GenerationItem;
  isActive: boolean;
  canDelete: boolean;
  onSelect: (id: string) => void;
  onOpenCode: (id: string) => void;
  onRemix: (generation: GenerationItem) => void;
  onDelete: (id: string) => void;
}

export function GalleryGenerationCard({
  generation,
  isActive,
  canDelete,
  onSelect,
  onOpenCode,
  onRemix,
  onDelete,
}: GalleryGenerationCardProps) {
  const thumbRef = useRef<HTMLButtonElement | null>(null);
  const [scale, setScale] = useState(0.28);

  useEffect(() => {
    const el = thumbRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const update = () => {
      const width = el.clientWidth;
      if (width > 0) setScale(width / 1200);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      className={`group flex flex-col overflow-hidden rounded-2xl border bg-white transition ${
        isActive
          ? "border-blue-500 ring-2 ring-blue-500/20"
          : "border-neutral-200 hover:border-neutral-300 hover:shadow-md"
      }`}
    >
      {/* Scaled live thumbnail */}
      <button
        ref={thumbRef}
        type="button"
        onClick={() => onSelect(generation.id)}
        className="relative aspect-[16/10] w-full overflow-hidden border-b border-neutral-100 bg-neutral-100 text-left"
      >
        <iframe
          srcDoc={generation.html}
          sandbox="allow-scripts"
          title={`Preview v${generation.version}`}
          tabIndex={-1}
          className="pointer-events-none h-[750px] w-[1200px] origin-top-left border-0 bg-white"
          style={{ transform: `scale(${scale})` }}
        />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/35 to-transparent p-2.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-neutral-900/85 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
            <Layers className="h-3 w-3" /> v{generation.version}
          </span>
          {isActive && (
            <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-medium text-white shadow-sm">
              Live
            </span>
          )}
        </div>
      </button>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
              {generation.mode}
            </span>
            <span className="text-[11px] text-neutral-400">{generation.createdAt}</span>
          </div>
          <h4 className="mt-2 truncate text-sm font-semibold text-neutral-900">
            {generation.title}
          </h4>
          <p className="mt-1 line-clamp-2 text-xs text-neutral-500">"{generation.prompt}"</p>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-1.5 border-t border-neutral-100 pt-3">
          <button
            type="button"
            onClick={() => onSelect(generation.id)}
            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              isActive ? "bg-blue-600 text-white" : "bg-neutral-900 text-white hover:bg-neutral-800"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            {isActive ? "Viewing" : "Live Preview"}
          </button>
          <button
            type="button"
            onClick={() => onOpenCode(generation.id)}
            title="Inspect code"
            className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Code2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemix(generation)}
            title="Iterate from this prompt"
            className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={() => onDelete(generation.id)}
              title="Delete version"
              className="inline-flex items-center justify-center rounded-lg border border-neutral-200 p-1.5 text-neutral-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
