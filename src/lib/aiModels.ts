import { AiProvider } from '../types';

export interface AiModelOption {
  id: string;
  label: string;
}

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Anthropic',
  gemini: 'Gemini',
  deepseek: 'DeepSeek',
  groq: 'Groq',
  nvidia: 'NVIDIA NIM',
};

/**
 * Catálogo de versiones de modelo por proveedor.
 * Actualizado a noviembre de 2026 con los modelos más recientes:
 * - OpenAI: serie GPT-6 / 6.2 (astra, sol, terra, luna)
 * - Anthropic: Claude 5.5 (fable, opus, sonnet, haiku)
 * - Google: Gemini 4 (carbon, neon, hydrogen, argon) + 3.8 Flash
 * - DeepSeek: V4.1 Flash y V4 Pro
 * - Groq: GPT-OSS y Llama 3.x
 * - NVIDIA NIM: Nemotron 3 / 3.5 y Llama 3.3
 * Nota: los modelos antiguos guardados por el usuario se resuelven
 * automáticamente al primer modelo del catálogo (resolveAiModel).
 */
export const AI_MODEL_CATALOG: Record<AiProvider, AiModelOption[]> = {
  openai: [
    { id: 'gpt-6.2-sol', label: 'GPT-6.2 Sol (recomendado)' },
    { id: 'gpt-6.2-astra', label: 'GPT-6.2 Astra (máxima calidad)' },
    { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra (rápido)' },
    { id: 'gpt-6-luna', label: 'GPT-6 Luna (económico)' },
  ],
  anthropic: [
    { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (recomendado)' },
    { id: 'claude-fable-5-2', label: 'Claude Fable 5.2 (razonamiento profundo)' },
    { id: 'claude-opus-5-5', label: 'Claude Opus 5.5' },
    { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (rápido, económico)' },
  ],
  gemini: [
    { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (recomendado)' },
    { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (máxima calidad)' },
    { id: 'gemini-4-neon', label: 'Gemini 4 Neon' },
    { id: 'gemini-4-argon', label: 'Gemini 4 Argon (eficiente)' },
    { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash' },
  ],
  deepseek: [
    { id: 'deepseek-flash', label: 'DeepSeek V4.1 Flash (recomendado)' },
    { id: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
  ],
  groq: [
    { id: 'openai/gpt-oss-120b', label: 'GPT-OSS 120B (recomendado)' },
    { id: 'openai/gpt-oss-20b', label: 'GPT-OSS 20B (ultrarrápido)' },
    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B' },
    { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B (instantáneo)' },
  ],
  nvidia: [
    {
      id: 'nvidia/nemotron-3.5-bolt-e4b',
      label: 'Nemotron 3.5 Bolt E4B (recomendado)',
    },
    {
      id: 'nvidia/nemotron-3.5-lightning-30b-a3b',
      label: 'Nemotron 3.5 Lightning 30B (rápido)',
    },
    {
      id: 'nvidia/nemotron-3-super-120b-a12b',
      label: 'Nemotron 3 Super 120B (máxima calidad)',
    },
    { id: 'meta/llama-3.3-70b-instruct', label: 'Llama 3.3 70B Instruct' },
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
