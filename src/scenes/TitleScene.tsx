import React, { useEffect, useRef } from 'react';
import type { GameMode } from '../types/game';
import {
  GROUND_Y,
  LOGICAL_HEIGHT,
  LOGICAL_WIDTH,
  PixelArenaRenderer,
} from '../renderer/pixelArenaRenderer';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { soundEngine } from '../audio/soundEngine';

interface TitleSceneProps {
  onChooseMode: (mode: GameMode) => void;
}

/**
 * Menu Inicial Estético 32-Bit inspirado na referência Arcane Moon / Sakura Pixel (09840829):
 * - Arena 7-Layer Paralaxe viva ao fundo com Cavaleiro e Caranguejo em 7 FPS `idle`
 * - Lua crescente rosa-violeta pixelada + barras roxo-lavanda chanfradas + nuvens sakura & estrelas douradas penduradas
 */
export const TitleScene: React.FC<TitleSceneProps> = ({ onChooseMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new PixelArenaRenderer();
    void spriteNormalizer.preloadAll();

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.imageSmoothingEnabled = false;
      const camX = Math.round(Math.sin(elapsed * 0.38) * 65);

      renderer.renderBackground(ctx, camX, dt, 'crimson_citadel', [
        { x: -145, y: 0, width: 34, accentColor: '#FF6E0F' },
        { x: 145, y: 0, width: 36, accentColor: '#FF2A9D' },
      ]);

      const knight = spriteNormalizer.getCharacter('lava_knight');
      const crab = spriteNormalizer.getCharacter('neon_crab');
      const fIdx = Math.floor(elapsed * 7);

      if (knight) {
        const fr = knight.sheets.idle.frames[fIdx % knight.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(-145 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }
      if (crab) {
        const fr = crab.sheets.idle.frames[fIdx % crab.sheets.idle.frames.length];
        if (fr) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          ctx.translate(Math.round(145 - camX + LOGICAL_WIDTH * 0.5), GROUND_Y);
          ctx.scale(-1, 1);
          ctx.drawImage(fr.canvas, -fr.anchorOffsetX, -fr.anchorOffsetY);
          ctx.restore();
        }
      }

      renderer.renderForegroundParallax(ctx, camX, dt);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <>
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        className="pixel-canvas"
      />
      <div className="title-overlay">
        <div className="arcane-menu-frame">
          {/* Lua Crescente Rosa-Lavanda Pixel-Art + Nuvens Sakura & Estrelas Penduradas (ref. 09840829) */}
          <svg
            viewBox="0 0 320 200"
            className="arcane-moon-bg"
            shapeRendering="crispEdges"
            aria-hidden="true"
          >
            {/* Lua Crescente Pixelada */}
            <circle cx="160" cy="96" r="78" fill="#BA6DA8" />
            <circle cx="176" cy="90" r="68" fill="#18102B" />
            <rect x="108" y="34" width="16" height="4" fill="#F2A7DE" />
            <rect x="96" y="46" width="10" height="4" fill="#F2A7DE" />
            {/* Fios com Estrelinhas Douradas Penduradas */}
            <rect x="274" y="42" width="1" height="48" fill="#B59CF0" />
            <rect x="273" y="90" width="3" height="3" fill="#FFD966" />
            <rect x="274" y="88" width="1" height="7" fill="#FFF3B0" />
            <rect x="271" y="91" width="7" height="1" fill="#FFF3B0" />

            <rect x="44" y="138" width="1" height="38" fill="#B59CF0" />
            <rect x="43" y="176" width="3" height="3" fill="#FFD966" />
            <rect x="44" y="174" width="1" height="7" fill="#FFF3B0" />
            <rect x="41" y="177" width="7" height="1" fill="#FFF3B0" />

            {/* Nuvem Sakura Canto Superior Direito */}
            <rect x="252" y="20" width="44" height="14" fill="#2B1C3A" />
            <rect x="256" y="14" width="34" height="12" fill="#E85A9C" />
            <rect x="262" y="10" width="20" height="8" fill="#FF8AC2" />
            {/* Nuvem Sakura Canto Inferior Esquerdo */}
            <rect x="20" y="134" width="46" height="14" fill="#2B1C3A" />
            <rect x="24" y="128" width="36" height="12" fill="#E85A9C" />
            <rect x="30" y="124" width="22" height="8" fill="#FF8AC2" />
            {/* Pétalas Flutuantes */}
            <rect x="64" y="36" width="3" height="3" fill="#FF79B8" />
            <rect x="242" y="124" width="3" height="3" fill="#FF79B8" />
            <rect x="86" y="156" width="2" height="2" fill="#FFD966" />
          </svg>

          <div className="arcane-menu-content">
            <h1 className="title-logo">MYLEGEND</h1>
            <p className="title-sub font-pixel">32-BIT PIXEL ACTION · PARALAXE 7 CAMADAS · 60 FPS</p>

            <div className="arcane-btn-stack">
              <button
                type="button"
                className="arcane-bar-btn is-primary"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('horde');
                }}
              >
                ▶ MODO HORDA (3 BIOMAS &amp; UPGRADES)
              </button>

              <button
                type="button"
                className="arcane-bar-btn is-fight"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('fight');
                }}
              >
                ⚔ MODO FIGHT 1x1 (CPU OU P2 LOCAL)
              </button>

              <button
                type="button"
                className="arcane-bar-btn is-training"
                onClick={() => {
                  soundEngine.playUiConfirm();
                  onChooseMode('training');
                }}
              >
                ⚙ TREINO / TESTE (ARENA SANDBOX)
              </button>
            </div>

            <div className="arcane-ribbon-footer font-pixel">
              A/D MOVER · W PULO · S DEF/PARRY · SHIFT DASH · J ATK/CARGA · K/L/U ESPECIAIS
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
