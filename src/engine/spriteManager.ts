import type { FighterId } from '../types/game';
import { FIGHTERS } from '../balance/fighters';

interface CachedSprite {
  image: HTMLImageElement;
  loaded: boolean;
  tintedCache: Map<string, HTMLCanvasElement>;
}

/**
 * Loads and caches fighter PNG sprites (Cavaleiro Cinza de Lava & Caranguejo Neon Rosa)
 * along with offscreen tinted silhouettes for zero-allocation 60 FPS afterimages and hit flashes.
 */
class SpriteManager {
  private sprites: Record<FighterId, CachedSprite>;

  constructor() {
    this.sprites = {
      lava_knight: this.createEntry(FIGHTERS.lava_knight.spriteUrl),
      neon_crab: this.createEntry(FIGHTERS.neon_crab.spriteUrl),
    };
  }

  private createEntry(url: string): CachedSprite {
    const image = new Image();
    const entry: CachedSprite = {
      image,
      loaded: false,
      tintedCache: new Map(),
    };
    image.onload = () => {
      entry.loaded = true;
    };
    image.src = url;
    return entry;
  }

  public getSprite(id: FighterId): HTMLImageElement | null {
    const entry = this.sprites[id];
    if (!entry || !entry.loaded || entry.image.naturalWidth === 0) return null;
    return entry.image;
  }

  public getTintedSilhouette(id: FighterId, color: string): HTMLCanvasElement | null {
    const entry = this.sprites[id];
    if (!entry || !entry.loaded || entry.image.naturalWidth === 0) return null;

    const existing = entry.tintedCache.get(color);
    if (existing) return existing;

    const w = entry.image.naturalWidth;
    const h = entry.image.naturalHeight;
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const ctx = off.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(entry.image, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';

    entry.tintedCache.set(color, off);
    return off;
  }
}

export const spriteManager = new SpriteManager();
