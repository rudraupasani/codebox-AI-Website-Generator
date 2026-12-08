import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState, type RefObject } from "react";
import { ArrowUp, Check, ChevronDown, LayoutGrid, Monitor, Search, Sparkles } from "lucide-react";
import { DESIGN_MODES, type DesignMode } from "@/lib/design-generator";
import heroBackground from "@/assets/cta-sky.jpg";
import s1 from "@/assets/showcase-1.jpg";
import s2 from "@/assets/showcase-2.jpg";
import s3 from "@/assets/showcase-3.jpg";
import s4 from "@/assets/showcase-4.jpg";
import s5 from "@/assets/showcase-5.jpg";
import s6 from "@/assets/showcase-6.jpg";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Codebox | AI Website & Design Builder" },
      {
        name: "description",
        content:
          "Create polished websites and visual designs from a prompt with Codebox. Generate, edit, and preview responsive pages in one AI-powered design workspace.",
      },
    ],
  }),
  component: Index,
});

const showcase = [s1, s2, s3, s4, s5, s6];

const faqs = [
  {
    q: "What can I create?",
    a: "Landing pages, brand concepts, social posts, presentations, and other visual projects.",
  },
  {
    q: "Can I edit the result?",
    a: "Yes. Continue in the chat to revise layouts, colors, typography, content, and interactions.",
  },
  {
    q: "Do I need design experience?",
    a: "No. Describe the result you want in everyday language and Codebox handles the first draft.",
  },
  {
    q: "Can I use it for a team?",
    a: "Team workspaces, shared projects, and role-based permissions are included on higher plans.",
  },
];

function PromptInput({
  placeholder,
  textareaRef,
}: {
  placeholder: string;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
}) {
  const navigate = useNavigate();
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const inputRef = textareaRef ?? internalRef;
  const [prompt, setPrompt] = useState("");
  const [mode, setMode] = useState<DesignMode>("Web Design");
  const [modeOpen, setModeOpen] = useState(false);
  const [showError, setShowError] = useState(false);

  const handleSubmit = () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setShowError(true);
      inputRef.current?.focus();
      return;
    }
    void navigate({ to: "/chat", search: { prompt: trimmed, mode } });
  };

  return (
    <div
      className={`relative w-full rounded-2xl border bg-white p-2.5 shadow-[0_18px_50px_-28px_rgba(15,23,42,0.35)] transition ${
        showError
          ? "border-red-300 ring-2 ring-red-100"
          : "border-neutral-200 focus-within:border-blue-400 focus-within:ring-2 focus-within:ring-blue-500/10"
      }`}
    >
      <textarea
        ref={inputRef}
        rows={2}
        value={prompt}
        onChange={(event) => {
          setPrompt(event.target.value);
          if (showError && event.target.value.trim()) setShowError(false);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            handleSubmit();
          }
        }}
        placeholder={placeholder}
        className="block max-h-36 w-full resize-none bg-transparent px-1.5 py-1 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
      />
      {showError && (
        <p className="px-1.5 pb-1 text-left text-xs font-medium text-red-600">
          Describe what you want to build first.
        </p>
      )}
      <div className="mt-1.5 flex items-center justify-between gap-2">
        <div className="relative">
          <button
            type="button"
            onClick={() => setModeOpen((open) => !open)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-50"
          >
            <Monitor className="h-3.5 w-3.5 text-neutral-500" />
            {mode}
            <ChevronDown className="h-3 w-3 text-neutral-500" />
          </button>
          {modeOpen && (
            <div className="absolute bottom-9 left-0 z-30 w-44 rounded-xl border border-neutral-200 bg-white p-1 shadow-lg">
              {DESIGN_MODES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setMode(item);
                    setModeOpen(false);
                  }}
                  className={`block w-full rounded-lg px-2.5 py-1.5 text-left text-xs ${
                    mode === item
                      ? "bg-blue-50 font-semibold text-blue-700"
                      : "text-neutral-700 hover:bg-neutral-100"
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={handleSubmit}
          aria-label="Start design"
          className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
            prompt.trim()
              ? "border-blue-600 bg-blue-600 text-white hover:bg-blue-700"
              : "border-neutral-200 bg-neutral-50 text-neutral-400"
          }`}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Index() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const heroPromptRef = useRef<HTMLTextAreaElement | null>(null);

  const focusHeroPrompt = () => {
    document.getElementById("hero-prompt")?.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => heroPromptRef.current?.focus(), 250);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SiteHeader onNewProject={focusHeroPrompt} />

      <main>
        <section className="relative isolate -mt-[68px] overflow-hidden pt-[68px]">
          <img
            src={heroBackground}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-10 h-full w-full object-cover object-top"
          />
          <div aria-hidden="true" className="home-hero-wash absolute inset-0 -z-10" />
          <div className="mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-20">
            <div className="mx-auto max-w-3xl text-center">
              <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                <Sparkles className="h-3 w-3" />
                Codebox design workspace
              </div>
              <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-neutral-950 sm:text-5xl md:text-6xl">
                From prompt to polished
                <br className="hidden sm:block" /> design.
              </h1>
              <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-neutral-600 sm:text-base">
                Describe your idea and Codebox builds a complete, editable starting point.
              </p>
              <div id="hero-prompt" className="mx-auto mt-7 max-w-2xl">
                <PromptInput
                  placeholder="A calm landing page for a modern skincare brand…"
                  textareaRef={heroPromptRef}
                />
              </div>
            </div>

            <div className="relative mx-auto mt-12 max-w-5xl overflow-hidden rounded-t-2xl border border-b-0 border-neutral-200 bg-neutral-50 shadow-[0_24px_70px_-30px_rgba(15,23,42,0.28)] sm:mt-16">
              <div className="flex h-10 items-center justify-between border-b border-neutral-200 bg-white px-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                </div>
                <span className="rounded-md bg-neutral-100 px-8 py-1 text-[10px] text-neutral-400">
                  preview.create.design
                </span>
                <Monitor className="h-3.5 w-3.5 text-neutral-400" />
              </div>
              <div className="grid h-[320px] grid-cols-[56px_1fr] sm:h-[390px] sm:grid-cols-[150px_1fr]">
                <aside className="border-r border-neutral-200 bg-white p-2">
                  <div className="mb-3 flex h-7 items-center gap-2 rounded-lg bg-neutral-100 px-2 text-[10px] font-medium text-neutral-700">
                    <LayoutGrid className="h-3 w-3" />
                    <span className="hidden sm:inline">Generations</span>
                  </div>
                  {[0, 1, 2].map((item) => (
                    <div
                      key={item}
                      className={`mb-2 rounded-lg border p-1.5 ${
                        item === 0
                          ? "border-blue-200 bg-blue-50"
                          : "border-neutral-200 bg-white"
                      }`}
                    >
                      <img
                        src={showcase[item]}
                        alt=""
                        className="h-12 w-full rounded-md object-cover sm:h-16"
                      />
                      <div className="mt-1 hidden text-[9px] font-medium text-neutral-700 sm:block">
                        Version {item + 1}
                      </div>
                    </div>
                  ))}
                </aside>
                <div className="overflow-hidden bg-[#f8fafc] p-3 sm:p-5">
                  <div className="mx-auto h-full max-w-3xl overflow-hidden rounded-xl border border-neutral-200 bg-white">
                    <div className="flex h-10 items-center justify-between border-b border-neutral-100 px-3">
                      <div className="flex items-center gap-2">
                        <span className="h-5 w-5 rounded-md bg-neutral-900" />
                        <span className="text-[10px] font-semibold text-neutral-800">LUMINA</span>
                      </div>
                      <div className="h-5 w-12 rounded-full bg-neutral-900" />
                    </div>
                    <div className="grid h-[calc(100%-40px)] grid-cols-2">
                      <div className="flex flex-col justify-center px-5 sm:px-10">
                        <span className="text-[8px] font-semibold uppercase tracking-[0.18em] text-blue-600">
                          New essentials
                        </span>
                        <div className="mt-3 h-3 w-4/5 rounded bg-neutral-900" />
                        <div className="mt-2 h-3 w-3/5 rounded bg-neutral-900" />
                        <div className="mt-5 space-y-2">
                          <div className="h-1.5 w-full rounded bg-neutral-200" />
                          <div className="h-1.5 w-4/5 rounded bg-neutral-200" />
                        </div>
                        <div className="mt-5 h-7 w-20 rounded-md bg-blue-600" />
                      </div>
                      <img src={s5} alt="" className="h-full w-full object-cover" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="showcase" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                Showcase
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                Made in the workspace
              </h2>
            </div>
            <button
              type="button"
              onClick={focusHeroPrompt}
              className="hidden items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:bg-neutral-50 sm:inline-flex"
            >
              <Search className="h-3.5 w-3.5" />
              Start creating
            </button>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-3">
            {showcase.map((src, index) => (
              <div
                key={src}
                className={`overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100 ${
                  index === 0 || index === 5 ? "md:row-span-2" : ""
                }`}
              >
                <img
                  src={src}
                  alt={`Example design ${index + 1}`}
                  loading="lazy"
                  className="h-44 w-full object-cover transition duration-500 hover:scale-[1.02] md:h-56"
                />
              </div>
            ))}
          </div>
        </section>

        <section id="features" className="border-y border-neutral-200 bg-neutral-50/70">
          <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                Everything in one place
              </p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
                A faster way to go from idea to finished design.
              </h2>
            </div>
            <div className="mt-10 grid gap-3 md:grid-cols-3">
              {[
                [
                  "Prompt to production",
                  "Generate complete, intentional layouts from a plain-language brief.",
                ],
                [
                  "Chat to iterate",
                  "Refine copy, hierarchy, and style with follow-up instructions.",
                ],
                ["Preview to export", "Inspect the live result and move from draft to delivery."],
              ].map(([title, description]) => (
                <div key={title} className="rounded-2xl border border-neutral-200 bg-white p-5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <h3 className="mt-5 text-sm font-semibold text-neutral-900">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="pricing" className="mx-auto max-w-6xl px-4 py-20 sm:px-6 sm:py-24">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
              Pricing
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
              Simple plans, clear limits.
            </h2>
            <div className="mt-6 inline-flex rounded-lg bg-neutral-100 p-1">
              {(["monthly", "yearly"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setBilling(option)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                    billing === option ? "bg-white text-neutral-900 shadow-sm" : "text-neutral-500"
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-9 grid gap-3 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "$0",
                description: "For trying ideas.",
                features: ["10 designs / month", "Standard preview", "Community support"],
              },
              {
                name: "Pro",
                price: billing === "monthly" ? "$25" : "$20",
                description: "For everyday creators.",
                features: ["Unlimited designs", "Brand presets", "HD exports", "Priority support"],
                highlight: true,
              },
              {
                name: "Max",
                price: billing === "monthly" ? "$59" : "$49",
                description: "For teams that ship.",
                features: [
                  "Everything in Pro",
                  "Team workspaces",
                  "Permissions",
                  "Dedicated support",
                ],
              },
            ].map((plan) => (
              <div
                key={plan.name}
                className={`rounded-2xl border p-5 ${
                  plan.highlight
                    ? "border-blue-500 shadow-[0_18px_45px_-30px_rgba(37,99,235,0.5)]"
                    : "border-neutral-200"
                }`}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-neutral-900">{plan.name}</h3>
                  {plan.highlight && (
                    <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                      Popular
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-neutral-500">{plan.description}</p>
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="text-4xl font-semibold tracking-tight">{plan.price}</span>
                  <span className="text-xs text-neutral-500">/ mo</span>
                </div>
                <button
                  type="button"
                  onClick={focusHeroPrompt}
                  className={`mt-5 w-full rounded-lg py-2 text-xs font-medium ${
                    plan.highlight
                      ? "bg-blue-600 text-white hover:bg-blue-700"
                      : "bg-neutral-900 text-white hover:bg-neutral-800"
                  }`}
                >
                  {plan.name === "Max" ? "Talk to sales" : "Get started"}
                </button>
                <ul className="mt-5 space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-xs text-neutral-700">
                      <Check className="h-3.5 w-3.5 text-blue-600" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="faq" className="border-t border-neutral-200 bg-neutral-50/60">
          <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6 sm:py-24">
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">FAQ</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-neutral-950">
                Frequently asked
              </h2>
            </div>
            <div className="mt-8 overflow-hidden rounded-xl border border-neutral-200 bg-white">
              {faqs.map((faq, index) => (
                <div key={faq.q} className="border-b border-neutral-100 last:border-b-0">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(openFaq === index ? null : index)}
                    className="flex w-full items-center justify-between px-4 py-4 text-left"
                  >
                    <span className="text-sm font-medium text-neutral-900">{faq.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 text-neutral-500 transition ${
                        openFaq === index ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openFaq === index && (
                    <p className="px-4 pb-4 text-sm leading-6 text-neutral-600">{faq.a}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
