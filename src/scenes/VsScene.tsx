import React, { useEffect, useState } from 'react';
import type { ArenaTheme, CharacterId, FightOpponentType, GameMode, PaletteId } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { getPaletteSpec } from '../data/expansionPacks';
import { HORDE_BIOMES, countWaves, getChallenger } from '../data/hordeConfig';
import { getBattleCast } from '../data/battleCast';
import { saveManager } from '../engine/saveManager';
import { FIGHTER_MEDIA, shouldMirrorFighterMedia } from '../data/fighterMedia';
import { spriteNormalizer } from '../engine/spriteNormalizer';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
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

function formatTitleCase(text: string): string {
  const lower = text.toLocaleLowerCase('pt-BR');
  return lower.charAt(0).toLocaleUpperCase('pt-BR') + lower.slice(1);
}

/**
 * Tela Editorial de Confronto ("VS Screen" — Identidade V2 Grimm Marã):
 * - Pré-carrega os sprites normalizados antes de entrar na arena e toca a voz introdutória
 * - Divisão cinematográfica com linha dourada vertical, brasão tipográfico Cinzel e placas editoriais limpas
 * - Espelhamento automático (`shouldMirrorFighterMedia`) para os lutadores se encararem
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
  const biome = HORDE_BIOMES[saveManager.getSave().campaign.selected];
  const finalBoss = mode === 'horde' ? getChallenger(biome) : undefined;
  const effectiveP2: CharacterId = finalBoss ?? (isWave ? 'reaper_boss' : p2Id);
  const specP1 = CHARACTERS_DB[p1Id];
  const specP2 = CHARACTERS_DB[effectiveP2];

  const p1Media = FIGHTER_MEDIA[p1Id];
  const p2Media = FIGHTER_MEDIA[effectiveP2];

  const [p1FallbackToTile, setP1FallbackToTile] = useState(false);
  const [p2FallbackToTile, setP2FallbackToTile] = useState(false);

  const p1FallbackSrc = p1Media?.bannerSrc ?? p1Media?.tileSrc;
  const p2FallbackSrc = p2Media?.bannerSrc ?? p2Media?.tileSrc;
  const p1Src = !p1FallbackToTile && p1Media?.gifSrc ? p1Media.gifSrc : p1FallbackSrc;
  const p2Src = !p2FallbackToTile && p2Media?.gifSrc ? p2Media.gifSrc : p2FallbackSrc;

  const mirrorP1 = shouldMirrorFighterMedia(p1Id, 'left');
  const mirrorP2 = shouldMirrorFighterMedia(effectiveP2, 'right');

  const p1Filter = getPaletteSpec(p1Palette).filterCss;
  const p2Filter = getPaletteSpec(p2Palette).filterCss;

  // A luta só começa com o elenco pronto; o tempo mínimo ou um toque pede para seguir
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);
  const [wantsStart, setWantsStart] = useState(false);

  useEffect(() => {
    let alive = true;
    const finish = () => alive && setReady(true);
    const cast = getBattleCast(mode, p1Id, p2Id, saveManager.getSave().campaign.selected);
    void spriteNormalizer.prepare(cast, (r) => alive && setProgress(r)).then(finish);
    // Nunca prende o jogador nesta tela se um arquivo falhar
    const limit = window.setTimeout(finish, 25000);
    return () => {
      alive = false;
      window.clearTimeout(limit);
    };
  }, [mode, p1Id, p2Id]);

  useEffect(() => {
    if (ready && wantsStart) onComplete();
  }, [ready, wantsStart, onComplete]);

  useEffect(() => {
    soundEngine.playCharacterVoice(p1Id, 'intro');
    const timer = window.setTimeout(() => setWantsStart(true), 2600);

    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        setWantsStart(true);
      }
    };
    window.addEventListener('keydown', onKey);
    const unsubPad = inputManager.subscribeMenuGamepad((act) => {
      if (act === 'confirm' || act === 'pause' || act === 'back') {
        soundEngine.playUiConfirm();
        setWantsStart(true);
      }
    });
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
      unsubPad();
    };
  }, [p1Id]);

  const mapTitleMap: Record<ArenaTheme, string> = {
    gothic_castle: 'ARENA · CASTELO ARCANO',
    gothic_jungle: 'ARENA · SELVA GÓTICA',
    enchanted_igapo: 'ARENA · IGAPÓ ASSOMBRADO',
    gothic_oasis: 'ARENA · OÁSIS CREPUSCULAR',
    crimson_citadel: 'ARENA · CIDADELA CARMESIM',
    crystal_cavern: 'ARENA · CAVERNA DE CRISTAIS',
    sunset_abyss: 'ARENA · ABISMO CREPUSCULAR',
  };

  const arenaLabel =
    mode === 'horde'
      ? `BIOMA ${String(biome.id).padStart(2, '0')} · ${biome.name}`
      : mode === 'boss_rush'
        ? 'BOSS RUSH · 4 CHEFES CONSECUTIVOS'
        : mode === 'arcade'
          ? `${arcadeStageLabel ?? 'MODO ARCADE'} · ${mapTitleMap[fightTheme]}`
          : mode === 'training'
            ? `SANDBOX · ${mapTitleMap[fightTheme]}`
            : mapTitleMap[fightTheme];

  const matchSubtitle =
    mode === 'horde'
      ? finalBoss
        ? `${countWaves(biome.waves)} ondas e o desafio`
        : `${biome.waves.length} ondas`
      : mode === 'boss_rush'
        ? 'Desafio dos Chefes'
        : mode === 'arcade'
          ? arcadeStageLabel ?? 'Torre Arcade'
          : mode === 'training'
            ? 'Treino Livre'
            : opponentType === 'p2'
              ? 'Duelo · 1P vs 2P'
              : 'Duelo · 1P vs CPU';

  const p2DisplayName =
    mode === 'horde'
      ? finalBoss
        ? specP2.name
        : 'HORDA DE GRIMM MARÃ'
      : mode === 'boss_rush'
        ? 'GUARDIÕES & CEIFADOR'
        : mode === 'training'
          ? `BONECO · ${specP2.shortCode}`
          : specP2.name;

  const p2Tag = isWave
    ? 'BOSS'
    : mode === 'training'
      ? 'DOJO'
      : mode === 'arcade'
        ? 'ARCADE'
        : opponentType === 'p2'
          ? 'P2'
          : 'CPU';

  return (
    <div
      className="gm-ed-vs-screen"
      onClick={() => {
        soundEngine.playUiConfirm();
        setWantsStart(true);
      }}
      role="button"
      tabIndex={0}
      aria-label="Tela de Confronto — Toque para iniciar"
    >
      <div className="gm-ed-vs-split" aria-hidden="true">
        <div
          className="gm-ed-vs-half is-left"
          style={{ '--vs-accent': specP1.primaryColor } as React.CSSProperties}
        >
          {p1Src ? (
            <img
              src={p1Src}
              alt={specP1.name}
              className={`gm-ed-vs-art ${specP1.hdSprite ? 'is-hd' : ''} ${
                mirrorP1 ? 'is-mirrored' : ''
              }`}
              style={{ filter: p1Filter }}
              onError={() => {
                if (!p1FallbackToTile && p1Media?.tileSrc) setP1FallbackToTile(true);
              }}
            />
          ) : (
            <div className="gm-ed-vs-portrait">
              <PixelPortrait
                characterId={p1Id}
                palette={p1Palette}
                facing={1}
                width={200}
                height={200}
                scale={2.0}
                showFloor={false}
              />
            </div>
          )}
          <div className="gm-ed-vs-half-scrim" />
        </div>

        <div
          className="gm-ed-vs-half is-right"
          style={{ '--vs-accent': specP2.primaryColor } as React.CSSProperties}
        >
          {p2Src ? (
            <img
              src={p2Src}
              alt={specP2.name}
              className={`gm-ed-vs-art ${specP2.hdSprite ? 'is-hd' : ''} ${
                mirrorP2 ? 'is-mirrored' : ''
              }`}
              style={{ filter: p2Filter }}
              onError={() => {
                if (!p2FallbackToTile && p2Media?.tileSrc) setP2FallbackToTile(true);
              }}
            />
          ) : (
            <div className="gm-ed-vs-portrait">
              <PixelPortrait
                characterId={effectiveP2}
                palette={p2Palette}
                facing={-1}
                width={200}
                height={200}
                scale={2.0}
                showFloor={false}
              />
            </div>
          )}
          <div className="gm-ed-vs-half-scrim" />
        </div>

        <div className="gm-ed-vs-seam" />
      </div>

      <div className="gm-ed-vs-scrim" aria-hidden="true" />

      <div className="gm-ed-vs-overlay">
        <header className="gm-ed-vs-top">
          <span className="gm-ed-vs-top-line" aria-hidden="true" />
          <span className="gm-ed-vs-gem" aria-hidden="true" />
          <span className="gm-ed-vs-arena">{arenaLabel}</span>
          <span className="gm-ed-vs-gem" aria-hidden="true" />
          <span className="gm-ed-vs-top-line is-rev" aria-hidden="true" />
        </header>

        <div className="gm-ed-vs-center">
          <div className="gm-ed-vs-halo" aria-hidden="true" />
          <div className="gm-ed-vs-word">{mode === 'training' ? 'DOJO' : 'VS'}</div>
          <div className="gm-outcome-rule gm-ed-vs-rule" aria-hidden="true">
            <span />
            <div className="gm-outcome-gem" />
            <span />
          </div>
          <div className="gm-ed-vs-sub">{matchSubtitle}</div>
        </div>

        <footer className="gm-ed-vs-bottom">
          <div
            className="gm-ed-vs-plate is-p1"
            style={{ '--vs-accent': specP1.primaryColor } as React.CSSProperties}
          >
            <div className="gm-ed-vs-plate-head">
              <span className="gm-ed-vs-tag">P1</span>
              <span className="gm-ed-vs-name">{specP1.name}</span>
            </div>
            <div className="gm-ed-vs-role">{formatTitleCase(specP1.title)}</div>
          </div>

          <div className="gm-ed-vs-skip">{ready
              ? 'TOQUE PARA LUTAR'
              : `PREPARANDO A LUTA · ${Math.round(progress * 100)}%`}</div>

          <div
            className="gm-ed-vs-plate is-p2"
            style={{ '--vs-accent': specP2.primaryColor } as React.CSSProperties}
          >
            <div className="gm-ed-vs-plate-head">
              <span className="gm-ed-vs-name">{p2DisplayName}</span>
              <span className="gm-ed-vs-tag is-opp">{p2Tag}</span>
            </div>
            <div className="gm-ed-vs-role">{formatTitleCase(specP2.title)}</div>
          </div>
        </footer>
      </div>
    </div>
  );
};
