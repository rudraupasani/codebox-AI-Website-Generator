import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Compass, Layers3, WandSparkles } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About | Codebox" },
      {
        name: "description",
        content:
          "Learn about Codebox, a focused AI design workspace for turning clear ideas into editable websites and visual concepts.",
      },
    ],
  }),
  component: AboutPage,
});

const principles = [
  {
    icon: Compass,
    title: "Start with intent",
    description:
      "A clear brief gives the design a useful direction. Codebox is built around describing the outcome you want.",
  },
  {
    icon: Layers3,
    title: "Keep it editable",
    description:
      "Generated work is a starting point. Continue shaping the result instead of treating the first draft as final.",
  },
  {
    icon: WandSparkles,
    title: "Make iteration feel natural",
    description:
      "Use ordinary language to explore alternatives, improve the details, and find a direction that feels right.",
  },
];

function AboutPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
            About Codebox
          </p>
          <div className="mt-4 grid gap-8 md:grid-cols-[1.1fr_0.9fr] md:items-end">
            <h1 className="text-4xl font-semibold tracking-tight text-neutral-950 sm:text-6xl">
              Make room for the idea, not the setup.
            </h1>
            <p className="text-base leading-7 text-neutral-600">
              Codebox is an AI-powered design workspace that helps turn a plain-language idea into
              an editable visual direction. Generate, refine, and preview in one place.
            </p>
          </div>
        </section>

        <section className="border-y border-neutral-200 bg-neutral-50/70">
          <div className="mx-auto grid max-w-6xl gap-4 px-4 py-14 sm:px-6 sm:py-20 md:grid-cols-3">
            {principles.map(({ icon: Icon, title, description }) => (
              <article key={title} className="rounded-2xl border border-neutral-200 bg-white p-6">
                <Icon className="h-5 w-5 text-blue-600" />
                <h2 className="mt-5 text-base font-semibold text-neutral-950">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-neutral-600">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
          <div className="flex flex-col gap-5 rounded-2xl bg-neutral-950 p-7 text-white sm:flex-row sm:items-center sm:justify-between sm:p-10">
            <div className="max-w-xl">
              <h2 className="text-2xl font-semibold tracking-tight">Ready to try your idea?</h2>
              <p className="mt-2 text-sm leading-6 text-neutral-300">
                Open the workspace and turn a first prompt into something you can shape.
              </p>
            </div>
            <Link
              to="/chat"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-medium text-neutral-950 hover:bg-neutral-100"
            >
              Open workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
