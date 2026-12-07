import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Eye, MessageSquare, Sparkles } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features | Codebox" },
      {
        name: "description",
        content:
          "Explore Codebox features: generate web designs from prompts, refine them in chat, and review live previews in one workspace.",
      },
    ],
  }),
  component: FeaturesPage,
});

const features = [
  {
    icon: Sparkles,
    title: "Start with a prompt",
    description:
      "Describe the website or visual direction you have in mind. Codebox turns the brief into an editable first draft.",
  },
  {
    icon: MessageSquare,
    title: "Refine in conversation",
    description:
      "Ask for changes to copy, layout, color, and visual details without starting over each time.",
  },
  {
    icon: Eye,
    title: "Preview as you go",
    description:
      "Inspect the generated design in a live preview, compare versions, and keep iterating on the direction.",
  },
];

function FeaturesPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
              Features
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950 sm:text-6xl">
              A clear path from idea to design.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-neutral-600">
              Bring your rough idea. Generate a starting point, shape it through conversation, and
              review every version in one focused workspace.
            </p>
            <Link
              to="/chat"
              className="mt-7 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Try the workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <section className="border-y border-neutral-200 bg-neutral-50/70">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-3">
            {features.map(({ icon: Icon, title, description }, index) => (
              <article
                key={title}
                className="rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-6 text-xs font-medium text-neutral-400">0{index + 1}</p>
                <h2 className="mt-2 text-lg font-semibold text-neutral-950">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="grid gap-8 md:grid-cols-[0.8fr_1.2fr] md:items-center">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
                Made for iteration
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950">
                Your first draft is just the beginning.
              </h2>
            </div>
            <div className="rounded-2xl border border-neutral-200 bg-white p-6">
              <ol className="space-y-5">
                {[
                  ["Describe", "Choose a design type and explain what you want to make."],
                  ["Generate", "Get an editable direction to react to, not a blank canvas."],
                  ["Improve", "Use follow-up prompts and live preview to move toward the result."],
                ].map(([title, description], index) => (
                  <li key={title} className="flex gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-neutral-100 text-xs font-semibold text-neutral-700">
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-neutral-900">{title}</h3>
                      <p className="mt-1 text-sm leading-6 text-neutral-600">{description}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
