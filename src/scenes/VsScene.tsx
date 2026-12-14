import React, { useEffect } from 'react';
import type { ArenaTheme, CharacterId, FightOpponentType, GameMode, PaletteId } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import { GothicBannerCrest, GothicGem } from '../components/pixel-ui/GothicChrome';
import { soundEngine } from '../audio/soundEngine';

interface VsSceneProps {
  mode: GameMode;
  opponentType: FightOpponentType;
  fightTheme: ArenaTheme;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  onComplete: () => void;
}

const TILE_ART_MAP: Partial<Record<CharacterId, string>> = {
  musg: './vs/tile_musg.jpg',
  soul_reaper: './vs/tile_soul_reaper.jpg',
};

function resolveClashArtwork(p1: CharacterId, p2: CharacterId): string | null {
  const pair = new Set<CharacterId>([p1, p2]);
  if (pair.has('neon_crab') && pair.has('soul_reaper')) {
    return './vs/clash_neon_crab_vs_soul_reaper.jpg';
  }
  if (pair.has('musg') && pair.has('soul_reaper')) {
    return './vs/clash_musg_vs_soul_reaper.jpg';
  }
  return null;
}

/**
 * Tela Arcade de Confronto / Carregamento ("VS Screen"):
 * - Pré-carrega os sprites normalizados antes de entrar na arena
 * - Exibe arte épica de confronto 16:9 (quando o par tem Clash Art dedicada)
 *   ou cards divididos esquerda vs direita com os tiles dos lutadores!
 */
export const VsScene: React.FC<VsSceneProps> = ({
  mode,
  opponentType,
  fightTheme,
  p1Id,
  p2Id,
  p1Palette,
  p2Palette,
  onComplete,
}) => {
  const effectiveP2: CharacterId = mode === 'horde' ? 'obsidian_titan' : p2Id;
  const specP1 = CHARACTERS_DB[p1Id];
  const specP2 = CHARACTERS_DB[effectiveP2];

  const clashSrc =
    mode === 'fight' || mode === 'training' ? resolveClashArtwork(p1Id, effectiveP2) : null;
  const p1Tile = TILE_ART_MAP[p1Id];
  const p2Tile = TILE_ART_MAP[effectiveP2];

  useEffect(() => {
    void spriteNormalizer.preloadAll();
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2200);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [onComplete]);

  const mapTitleMap: Record<ArenaTheme, string> = {
    gothic_castle: 'ARENA: CASTELO ARCANO',
    gothic_jungle: 'ARENA: SELVA GÓTICA',
    gothic_oasis: 'ARENA: OÁSIS CREPUSCULAR',
    crimson_citadel: 'ARENA: CIDADELA CARMESIM',
    crystal_cavern: 'ARENA: CAVERNA DE CRISTAIS',
    sunset_abyss: 'ARENA: ABISMO CREPUSCULAR',
  };

  const arenaLabel =
    mode === 'horde'
      ? 'MODO HORDA · 3 BIOMAS GÓTICOS'
      : mode === 'training'
        ? `SANDBOX · ${mapTitleMap[fightTheme]}`
        : mapTitleMap[fightTheme];

  return (
    <div
      className="vs-screen"
      onClick={() => {
        soundEngine.playUiConfirm();
        onComplete();
      }}
      role="button"
      tabIndex={0}
      aria-label="Tela de Confronto — Toque para iniciar"
    >
      {clashSrc ? (
        <div
          className="vs-clash-bg"
          style={{ backgroundImage: `url(${clashSrc})` }}
          aria-hidden="true"
        />
      ) : (
        <div className="vs-split-grid" aria-hidden="true">
          <div className="vs-card is-left">
            {p1Tile ? (
              <img src={p1Tile} alt={specP1.name} className="vs-card-art" />
            ) : (
              <div className="vs-card-portrait">
                <PixelPortrait
                  characterId={p1Id}
                  palette={p1Palette}
                  facing={1}
                  width={180}
                  height={180}
                  scale={1.9}
                  showFloor={false}
                />
              </div>
            )}
            <div className="vs-card-vignette" />
          </div>

          <div className="vs-card is-right">
            {p2Tile ? (
              <img src={p2Tile} alt={specP2.name} className="vs-card-art is-mirrored" />
            ) : (
              <div className="vs-card-portrait">
                <PixelPortrait
                  characterId={effectiveP2}
                  palette={p2Palette}
                  facing={-1}
                  width={180}
                  height={180}
                  scale={1.9}
                  showFloor={false}
                />
              </div>
            )}
            <div className="vs-card-vignette" />
          </div>
        </div>
      )}

      <div className="vs-scrim" aria-hidden="true" />

      <div className="vs-hud-overlay">
        <div className="vs-top-arena font-arcade">
          <GothicGem color="amethyst" size={12} />
          <span>{arenaLabel}</span>
          <GothicGem color="amethyst" size={12} />
        </div>

        <div className="vs-center-crest">
          <GothicBannerCrest
            title={mode === 'training' ? 'SANDBOX' : 'VS'}
            subtitle={
              mode === 'horde'
                ? 'SOBREVIVÊNCIA'
                : mode === 'training'
                  ? 'TREINO LIVRE'
                  : opponentType === 'p2'
                    ? '1P VS 2P'
                    : '1P VS CPU'
            }
            size="hero"
          />
        </div>

        <div className="vs-bottom-names">
          <div className="vs-nameplate is-p1">
            <span className="vs-np-tag font-arcade">P1</span>
            <span className="vs-np-name font-arcade" style={{ color: specP1.primaryColor }}>
              {specP1.name}
            </span>
          </div>

          <div className="vs-skip-hint font-pixel">CARREGANDO ARENA · TOQUE PARA PULAR</div>

          <div className="vs-nameplate is-p2">
            <span className="vs-np-name font-arcade" style={{ color: specP2.primaryColor }}>
              {mode === 'horde'
                ? 'HORDA ABISSAL'
                : mode === 'training'
                  ? `BONECO · ${specP2.shortCode}`
                  : specP2.name}
            </span>
            <span className="vs-np-tag font-arcade">
              {mode === 'horde'
                ? 'BOSS'
                : mode === 'training'
                  ? 'DUMMY'
                  : opponentType === 'p2'
                    ? 'P2'
                    : 'CPU'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
