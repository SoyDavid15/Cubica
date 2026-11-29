export interface LanguageOption {
  code: string;
  label: string;
}

/**
 * Catálogo compartido de idiomas de búsqueda (valor `hl` de YouTube Data API).
 * Lo usan el buscador de Temas Populares y el modal de Ajustes.
 */
export const LANGUAGES: LanguageOption[] = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'Inglés' },
  { code: 'pt', label: 'Portugués' },
  { code: 'fr', label: 'Francés' },
  { code: 'de', label: 'Alemán' },
  { code: 'it', label: 'Italiano' },
  { code: 'ja', label: 'Japonés' },
  { code: 'ko', label: 'Coreano' },
];

export function languageLabel(code: string): string {
  return LANGUAGES.find((l) => l.code === code)?.label ?? code.toUpperCase();
}
