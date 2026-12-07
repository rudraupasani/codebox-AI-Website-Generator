import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CircleHelp, MessageSquareText, Sparkles } from "lucide-react";

import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & Help | Codebox" },
      {
        name: "description",
        content:
          "Get started with Codebox, find answers about the design workspace, or open a project and ask for help with your next idea.",
      },
    ],
  }),
  component: ContactPage,
});

const helpOptions = [
  {
    icon: Sparkles,
    title: "Start a project",
    description: "Describe what you want to make and get an editable first draft.",
    prompt: "Help me start a new design project.",
  },
  {
    icon: MessageSquareText,
    title: "Improve a design",
    description: "Continue from the workspace and explain what you want to change.",
    prompt: "Help me improve the design I am working on.",
  },
  {
    icon: CircleHelp,
    title: "Ask a question",
    description: "Open the workspace to ask a question about your current design.",
    prompt: "I have a question about using Codebox for my design project.",
  },
];

function ContactPage() {
  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
              Contact & help
            </p>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-neutral-950 sm:text-6xl">
              What can we help you make?
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-neutral-600">
              Choose a starting point and continue in the Codebox workspace. Your prompt will be
              ready to edit before you send it.
            </p>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {helpOptions.map(({ icon: Icon, title, description, prompt }) => (
              <article
                key={title}
                className="flex flex-col rounded-2xl border border-neutral-200 bg-white p-6"
              >
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>
                <h2 className="mt-5 text-base font-semibold text-neutral-950">{title}</h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-neutral-600">{description}</p>
                <Link
                  to="/chat"
                  search={{ prompt }}
                  className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-blue-700 hover:text-blue-800"
                >
                  Continue in workspace <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            ))}
          </div>

          <p className="mt-8 rounded-xl bg-neutral-50 px-4 py-3 text-xs leading-5 text-neutral-600">
            These links open the in-app workspace with a starter prompt. A separate human support
            inbox is not configured for this deployment.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
