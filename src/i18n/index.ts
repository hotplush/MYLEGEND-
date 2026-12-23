import { EN } from './en';

/**
 * IDIOMA DO JOGO. O português fica escrito no próprio código e `en.ts` guarda o inglês.
 * O idioma é decidido uma vez, ao abrir; trocar nas configurações recarrega a página.
 *   t('JOGAR')            texto simples
 *   t`NÍVEL ${nivel}`     texto com valores (chave no dicionário: 'NÍVEL {}')
 */
export type Lang = 'pt' | 'en';

const STORAGE_KEY = 'grimm-mara-lang';

function detectLang(): Lang {
  // O endereço vale primeiro: em portais que bloqueiam o armazenamento, é ele que guarda a escolha
  const fromUrl = /[#&]lang=(pt|en)\b/.exec(window.location.hash)?.[1];
  if (fromUrl) return fromUrl as Lang;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'pt' || saved === 'en') return saved;
  } catch {
    // armazenamento bloqueado
  }
  return navigator.language.toLowerCase().startsWith('pt') ? 'pt' : 'en';
}

export const LANG: Lang = detectLang();
document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : 'en';

export function setLang(lang: Lang): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // armazenamento bloqueado: o endereço basta
  }
  window.location.hash = `lang=${lang}`;
  window.location.reload();
}

export function t(text: string): string;
export function t(parts: TemplateStringsArray, ...values: unknown[]): string;
export function t(text: string | TemplateStringsArray, ...values: unknown[]): string {
  if (typeof text === 'string') return LANG === 'en' ? (EN[text] ?? text) : text;
  const translated = LANG === 'en' ? EN[text.join('{}')] : undefined;
  if (translated === undefined) return String.raw({ raw: text }, ...values);
  return translated.replace(/\{(\d)\}/g, (_, i) => String(values[Number(i)]));
}
