import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useState } from "react";

import { SiteFooter, SiteHeader } from "@/components/site-chrome";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing | Codebox" },
      {
        name: "description",
        content:
          "See Codebox plans for individual creators and teams. Start in the workspace and explore the product before choosing a plan.",
      },
    ],
  }),
  component: PricingPage,
});

const plans = [
  {
    name: "Starter",
    monthly: 0,
    yearly: 0,
    description: "For trying ideas.",
    features: ["10 designs / month", "Standard preview", "Community support"],
  },
  {
    name: "Pro",
    monthly: 25,
    yearly: 20,
    description: "For everyday creators.",
    features: ["Unlimited designs", "Brand presets", "HD exports", "Priority support"],
    highlight: true,
  },
  {
    name: "Max",
    monthly: 59,
    yearly: 49,
    description: "For teams that ship.",
    features: ["Everything in Pro", "Team workspaces", "Permissions", "Dedicated support"],
  },
];

function PricingPage() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <SiteHeader />
      <main>
        <section className="mx-auto max-w-6xl px-4 py-14 text-center sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">
            Pricing
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-neutral-950 sm:text-5xl">
            Simple plans, clear limits.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-neutral-600">
            Choose the pace that fits your work. You can explore Codebox in the workspace before
            deciding what you need.
          </p>
          <div className="mt-6 inline-flex rounded-lg bg-neutral-100 p-1">
            {(["monthly", "yearly"] as const).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setBilling(option)}
                aria-pressed={billing === option}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                  billing === option
                    ? "bg-white text-neutral-900 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-800"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
        </section>

        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-14 sm:px-6 sm:pb-20 md:grid-cols-3">
          {plans.map((plan) => (
            <article
              key={plan.name}
              className={`rounded-2xl border p-6 ${
                plan.highlight
                  ? "border-blue-500 shadow-[0_18px_45px_-30px_rgba(37,99,235,0.5)]"
                  : "border-neutral-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-neutral-900">{plan.name}</h2>
                {plan.highlight && (
                  <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                    Popular
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-neutral-500">{plan.description}</p>
              <p className="mt-5 flex items-baseline gap-1">
                <span className="text-4xl font-semibold tracking-tight">
                  ${plan[billing]}
                </span>
                <span className="text-xs text-neutral-500">/ month</span>
              </p>
              <Link
                to="/chat"
                className={`mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-medium ${
                  plan.highlight
                    ? "bg-blue-600 text-white hover:bg-blue-700"
                    : "bg-neutral-900 text-white hover:bg-neutral-800"
                }`}
              >
                Explore in workspace <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <ul className="mt-5 space-y-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2 text-xs text-neutral-700">
                    <Check className="h-3.5 w-3.5 text-blue-600" />
                    {feature}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <p className="mx-auto max-w-3xl px-4 pb-14 text-center text-xs leading-5 text-neutral-500 sm:px-6 sm:pb-20">
          Plan selection and billing checkout are not enabled in this workspace yet. The buttons
          above open the working design workspace instead.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
