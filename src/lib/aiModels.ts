import { AiProvider } from '../types';

export interface AiModelOption {
  id: string;
  label: string;
}

export const AI_MODEL_CATALOG: Record<AiProvider, AiModelOption[]> = {
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini (rápido, económico)' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4.1', label: 'GPT-4.1 (máxima calidad)' },
  ],
  anthropic: [
    { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5 (rápido, económico)' },
    { id: 'claude-sonnet-4-5', label: 'Claude Sonnet 4.5' },
    { id: 'claude-opus-4-1', label: 'Claude Opus 4.1 (máxima calidad)' },
  ],
  gemini: [
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (rápido, económico)' },
    { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash' },
    { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (máxima calidad)' },
  ],
  deepseek: [
    { id: 'deepseek-chat', label: 'DeepSeek V3 (chat)' },
    { id: 'deepseek-reasoner', label: 'DeepSeek R1 (razonamiento)' },
  ],
  groq: [
    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B (equilibrado)' },
    { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B (instantáneo)' },
    { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B' },
  ],
};

export function resolveAiModel(
  provider: AiProvider,
  selected?: string
): string {
  const catalog = AI_MODEL_CATALOG[provider] ?? [];
  if (selected && catalog.some((m) => m.id === selected)) return selected;
  return catalog[0]?.id ?? '';
}
