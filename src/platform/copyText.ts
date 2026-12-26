/** Copia pelo caminho moderno e, se o aparelho não deixar, pelo antigo. */
export async function copyText(text: string, field?: HTMLTextAreaElement | null): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const target = field ?? document.body.appendChild(document.createElement('textarea'));
    if (!field) {
      target.value = text;
      target.className = 'gm-copy-helper';
    }
    target.focus();
    target.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      if (!field) target.remove();
    }
  }
}
