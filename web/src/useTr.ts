import { useCallback } from 'react';
import { translate } from './i18n';
import { useStore } from './store';

export function useTr() {
  const lang = useStore((s) => s.lang);
  const tr = useCallback((k: string, p?: Record<string, string | number>) => translate(lang, k, p), [lang]);
  return { tr, lang };
}
