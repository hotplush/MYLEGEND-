import type { PaletteId } from '../types/game';
import { getPaletteSpec } from '../data/expansionPacks';

/**
 * Tinge cores de VFX de acordo com a PALETA do lutador.
 * Lê o mesmo `filterCss` usado no sprite (hue-rotate / saturate / brightness)
 * para que as ondas de poder combinem automaticamente com a cor escolhida.
 */
function parseFilter(css: string) {
  const num = (re: RegExp, def: number) => {
    const m = css.match(re);
    return m ? parseFloat(m[1]) : def;
  };
  return {
    hue: num(/hue-rotate\((-?[\d.]+)deg\)/, 0),
    sat: num(/saturate\(([\d.]+)\)/, 1),
    bri: num(/brightness\(([\d.]+)\)/, 1),
  };
}

function hexToHsl(hex: string): [number, number, number] | null {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return null;
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let hue = 0;
  if (max === r) hue = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) hue = (b - r) / d + 2;
  else hue = (r - g) / d + 4;
  return [hue * 60, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const to = (v: number) => Math.max(0, Math.min(255, Math.round((v + m) * 255)));
  return `#${((1 << 24) | (to(r) << 16) | (to(g) << 8) | to(b)).toString(16).slice(1)}`;
}

export function tintForPalette(hex: string, palette: PaletteId | undefined): string {
  if (!palette || palette === 'original') return hex;
  const spec = getPaletteSpec(palette);
  if (!spec.filterCss || spec.filterCss === 'none') return hex;
  const hsl = hexToHsl(hex);
  if (!hsl) return hex;
  const f = parseFilter(spec.filterCss);
  const hue = (((hsl[0] + f.hue) % 360) + 360) % 360;
  const sat = Math.min(1, hsl[1] * f.sat);
  const lig = Math.min(0.97, hsl[2] * f.bri);
  return hslToHex(hue, sat, lig);
}

/** Filtro CSS para aplicar em sprites de VFX (ctx.filter). */
export function paletteCanvasFilter(palette: PaletteId | undefined): string | undefined {
  if (!palette || palette === 'original') return undefined;
  const css = getPaletteSpec(palette).filterCss;
  return css && css !== 'none' ? css : undefined;
}
