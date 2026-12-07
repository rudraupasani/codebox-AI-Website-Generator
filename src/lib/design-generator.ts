export type DesignMode = "Web Design" | "SaaS App" | "Dashboard" | "Portfolio" | "E-commerce";

export const DESIGN_MODES: DesignMode[] = [
  "Web Design",
  "SaaS App",
  "Dashboard",
  "Portfolio",
  "E-commerce",
];

export interface GenerationItem {
  id: string;
  version: number;
  prompt: string;
  mode: DesignMode;
  title: string;
  summary: string;
  highlights: string[];
  palette: {
    bg: string;
    surface: string;
    text: string;
    accent: string;
  };
  html: string;
  createdAt: string;
  parentVersion?: number;
  model?: string;
  tokensPerSecond?: number;
  durationMs?: number;
  totalTokens?: number;
}

export interface GenerationStep {
  label: string;
  detail: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode?: DesignMode;
  timestamp: string;
  generationId?: string;
  steps?: GenerationStep[];
  suggestions?: string[];
  model?: string;
  tokensPerSecond?: number;
  durationMs?: number;
  totalTokens?: number;
}

export interface StarterTemplate {
  label: string;
  mode: DesignMode;
  prompt: string;
}

export const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    label: "AI SaaS Landing Page",
    mode: "SaaS App",
    prompt:
      "Create a sleek AI workflow automation SaaS landing page with hero metrics, feature bento grid, and interactive pricing toggle",
  },
  {
    label: "Analytics Dashboard",
    mode: "Dashboard",
    prompt:
      "Build a dark mode fintech analytics dashboard with revenue KPIs, interactive bar chart, and recent transactions table",
  },
  {
    label: "Creative Studio Portfolio",
    mode: "Portfolio",
    prompt:
      "Design an editorial creative studio portfolio with serif typography, selected case studies, and client testimonials",
  },
  {
    label: "Minimalist Storefront",
    mode: "E-commerce",
    prompt:
      "Build a modern artisan ceramic & homewares storefront with category filters, product cards, and live cart counter",
  },
];
