import { Difficulty } from "./classify";

export type ProviderId = "groq" | "gemini" | "nvidia";
export interface RealModel { provider: ProviderId; model: string; label: string }

// Real free-tier models by difficulty. First is tried first; the rest are fallbacks.
export const CHAINS: Record<Difficulty, RealModel[]> = {
  easy: [
    { provider: "groq", model: "openai/gpt-oss-20b", label: "Groq / gpt-oss-20b" },
    { provider: "gemini", model: "gemini-3.5-flash-lite", label: "Google Gemini / 3.5 flash-lite" },
    { provider: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "NVIDIA / nemotron-3.5-lightning-30b" },
  ],
  medium: [
    { provider: "gemini", model: "gemini-3.5-flash-lite", label: "Google Gemini / 3.5 flash-lite" },
    { provider: "groq", model: "openai/gpt-oss-20b", label: "Groq / gpt-oss-20b" },
    { provider: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "NVIDIA / nemotron-3.5-lightning-30b" },
  ],
  hard: [
    { provider: "groq", model: "openai/gpt-oss-120b", label: "Groq / gpt-oss-120b" },
    { provider: "gemini", model: "gemini-3-flash-preview", label: "Google Gemini / 3 flash preview" },
    { provider: "nvidia", model: "nvidia/nemotron-3.5-lightning-30b-a3b", label: "NVIDIA / nemotron-3.5-lightning-30b" },
  ],
};
