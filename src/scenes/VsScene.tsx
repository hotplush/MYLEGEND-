import React, { useEffect, useState } from 'react';
import type { ArenaTheme, CharacterId, FightOpponentType, GameMode, PaletteId } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { getPaletteSpec } from '../data/expansionPacks';
import { FIGHTER_MEDIA, shouldMirrorFighterMedia } from '../data/fighterMedia';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import { GothicBannerCrest, GothicGem } from '../components/pixel-ui/GothicChrome';
import { inputManager } from '../engine/inputManager';
import { soundEngine } from '../audio/soundEngine';

interface VsSceneProps {
  mode: GameMode;
  opponentType: FightOpponentType;
  fightTheme: ArenaTheme;
  arcadeStageLabel?: string;
  p1Id: CharacterId;
  p2Id: CharacterId;
  p1Palette: PaletteId;
  p2Palette: PaletteId;
  onComplete: () => void;
}

/**
 * Tela Arcade de Confronto / Carregamento ("VS Screen"):
 * - Pré-carrega os sprites normalizados antes de entrar na arena e toca a voz introdutória
 * - Exibe os GIFs animados de cada personagem frente a frente (com fallback para Tile estático)
 * - Sistema automático de espelhamento (`shouldMirrorFighterMedia`)
 */
export const VsScene: React.FC<VsSceneProps> = ({
  mode,
  opponentType,
  fightTheme,
  arcadeStageLabel,
  p1Id,
  p2Id,
  p1Palette,
  p2Palette,
  onComplete,
}) => {
  const isWave = mode === 'horde' || mode === 'boss_rush';
  const effectiveP2: CharacterId = isWave ? 'obsidian_titan' : p2Id;
  const specP1 = CHARACTERS_DB[p1Id];
  const specP2 = CHARACTERS_DB[effectiveP2];

  const p1Media = FIGHTER_MEDIA[p1Id];
  const p2Media = FIGHTER_MEDIA[effectiveP2];

  const [p1FallbackToTile, setP1FallbackToTile] = useState(false);
  const [p2FallbackToTile, setP2FallbackToTile] = useState(false);

  const p1Src = !p1FallbackToTile && p1Media?.gifSrc ? p1Media.gifSrc : p1Media?.tileSrc;
  const p2Src = !p2FallbackToTile && p2Media?.gifSrc ? p2Media.gifSrc : p2Media?.tileSrc;

  const mirrorP1 = shouldMirrorFighterMedia(p1Id, 'left');
  const mirrorP2 = shouldMirrorFighterMedia(effectiveP2, 'right');

  const p1Filter = getPaletteSpec(p1Palette).filterCss;
  const p2Filter = getPaletteSpec(p2Palette).filterCss;

  useEffect(() => {
    void spriteNormalizer.preloadAll();
    soundEngine.playCharacterVoice(p1Id, 'intro');
    const timer = window.setTimeout(() => {
      onComplete();
    }, 2600);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'confirm' || act === 'pause' || act === 'back') {
        soundEngine.playUiConfirm();
        onComplete();
      }
    });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      unsubPad();
    };
  }, [onComplete, p1Id]);

  const mapTitleMap: Record<ArenaTheme, string> = {
    gothic_castle: 'ARENA: CASTELO ARCANO',
    gothic_jungle: 'ARENA: SELVA GÓTICA',
    enchanted_igapo: 'ARENA: IGAPÓ ASSOMBRADO',
    gothic_oasis: 'ARENA: OÁSIS CREPUSCULAR',
    crimson_citadel: 'ARENA: CIDADELA CARMESIM',
    crystal_cavern: 'ARENA: CAVERNA DE CRISTAIS',
    sunset_abyss: 'ARENA: ABISMO CREPUSCULAR',
  };

  const arenaLabel =
    mode === 'horde'
      ? 'MODO HORDA · 7 BIOMAS DE GRIMM MARÃ'
      : mode === 'boss_rush'
        ? 'BOSS RUSH · 4 CHEFES CONSECUTIVOS'
        : mode === 'arcade'
          ? `${arcadeStageLabel ?? 'MODO ARCADE'} · ${mapTitleMap[fightTheme]}`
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
      <div className="vs-split-grid" aria-hidden="true">
        <div className="vs-card is-left">
          {p1Src ? (
            <img
              src={p1Src}
              alt={specP1.name}
              className={`vs-card-art ${mirrorP1 ? 'is-mirrored' : ''}`}
              style={{ filter: p1Filter }}
              onError={() => {
                if (!p1FallbackToTile && p1Media?.tileSrc) setP1FallbackToTile(true);
              }}
            />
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
          {p2Src ? (
            <img
              src={p2Src}
              alt={specP2.name}
              className={`vs-card-art ${mirrorP2 ? 'is-mirrored' : ''}`}
              style={{ filter: p2Filter }}
              onError={() => {
                if (!p2FallbackToTile && p2Media?.tileSrc) setP2FallbackToTile(true);
              }}
            />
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
                ? '7 BIOMAS'
                : mode === 'boss_rush'
                  ? 'BOSS RUSH'
                  : mode === 'arcade'
                    ? arcadeStageLabel ?? 'ARCADE'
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
                ? 'HORDA DE GRIMM MARÃ'
                : mode === 'boss_rush'
                  ? 'GUARDIÕES & TITÃ'
                  : mode === 'training'
                    ? `BONECO · ${specP2.shortCode}`
                    : specP2.name}
            </span>
            <span className="vs-np-tag font-arcade">
              {isWave
                ? 'BOSS'
                : mode === 'training'
                  ? 'DUMMY'
                  : mode === 'arcade'
                    ? 'ARCADE'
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
