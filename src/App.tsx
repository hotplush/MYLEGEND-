import React, { useEffect, useMemo, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  GameScene,
  PaletteId,
  PlayerPreferences,
} from './types/game';
import { getArcadeRoute, getStageDialogue } from './data/arcadeStory';
import { PLAYABLE_CHARACTERS } from './data/charactersDb';
import { TitleScene } from './scenes/TitleScene';
import { HordeMapScene } from './scenes/HordeMapScene';
import { SelectScene } from './scenes/SelectScene';
import { VsScene } from './scenes/VsScene';
import { CombatScene } from './scenes/CombatScene';
import { GalleryScene } from './scenes/GalleryScene';
import {
  ArcadeEpilogueOverlay,
  StoryDialogueBox,
} from './components/pixel-ui/StoryDialogueBox';
import { AchievementToast } from './components/pixel-ui/AchievementToast';
import { SaveNotice } from './components/pixel-ui/SaveNotice';
import { SettingsModal } from './components/pixel-ui/SettingsModal';
import type { SquadMember } from './engine/combatEngine';
import { saveManager } from './engine/saveManager';
import { HORDE_BIOMES, HORDE_ENDLESS } from './data/hordeConfig';
import { PixelArenaRenderer } from './renderer/pixelArenaRenderer';
import { t } from './i18n';
import { fightLabel, setFailureContext } from './platform/diagnostics';

function computeEffectiveUiScale(prefUiScale: number, vw: number, vh: number): number {
  if (prefUiScale > 0) return prefUiScale;
  const minSide = Math.min(vw, vh);
  if (minSide <= 375) return 0.8;
  if (minSide <= 430) return 0.88;
  if (minSide <= 540) return 0.94;
  return 1;
}

export const App: React.FC = () => {
  const [scene, setScene] = useState<GameScene>('title');
  const [mode, setMode] = useState<GameMode>('horde');
  const [opponentType, setOpponentType] = useState<FightOpponentType>('cpu');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [fightTheme, setFightTheme] = useState<ArenaTheme>('gothic_castle');
  const [p1Id, setP1Id] = useState<CharacterId>('curupira');
  const [p2Id, setP2Id] = useState<CharacterId>('cuca');
  const [p1Palette, setP1Palette] = useState<PaletteId>('original');
  const [p2Palette, setP2Palette] = useState<PaletteId>('original');
  const [squad, setSquad] = useState<SquadMember[]>([]);
  const [endless, setEndless] = useState<boolean>(false);
  const [arcadeStageIdx, setArcadeStageIdx] = useState<number>(0);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [prefs, setPrefs] = useState<PlayerPreferences>(
    () => saveManager.getSave().preferences
  );
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 }
  );

  useEffect(() => {
    const unsub = saveManager.subscribe((s) => setPrefs(s.preferences));
    const onResize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => {
      unsub();
      window.removeEventListener('resize', onResize);
    };
  }, []);

  // O cenário da luta carrega durante a tela de VS
  useEffect(() => {
    if (scene !== 'vs') return;
    PixelArenaRenderer.preload(
      mode !== 'horde'
        ? fightTheme
        : endless
          ? HORDE_ENDLESS.themes[0]
          : HORDE_BIOMES[saveManager.getSave().campaign.selected].theme
    );
  }, [scene, mode, fightTheme, endless]);

  // Durante o desenho, para valer também se a tela nova quebrar antes de aparecer
  setFailureContext(
    scene,
    scene === 'vs' || scene === 'combat' ? fightLabel(mode, mode === 'horde' && endless, difficulty, p1Id, p2Id) : ''
  );

  const effectiveUiScale = computeEffectiveUiScale(prefs.uiScale, viewport.w, viewport.h);

  const cycleTrainingFighter = () => {
    const pool = PLAYABLE_CHARACTERS.filter((c) => saveManager.isFighterUnlocked(c.id));
    const next = pool[(pool.findIndex((c) => c.id === p1Id) + 1) % pool.length];
    if (next) setP1Id(next.id);
  };

  const arcadeRoute = getArcadeRoute(p1Id);
  const activeArcadeStage =
    arcadeRoute.stages[Math.min(arcadeStageIdx, Math.max(0, arcadeRoute.stages.length - 1))];
  const arcadeDialogue = useMemo(
    () => getStageDialogue(activeArcadeStage, p1Id),
    [activeArcadeStage, p1Id]
  );
  const isArcadeFinalStage = arcadeStageIdx >= arcadeRoute.stages.length - 1;

  const handleArcadeVictoryAdvance = () => {
    if (isArcadeFinalStage) {
      setScene('arcade_ending');
      return;
    }
    const nextIdx = arcadeStageIdx + 1;
    const nextStage = arcadeRoute.stages[nextIdx];
    setArcadeStageIdx(nextIdx);
    setP2Id(nextStage.opponentId);
    setP2Palette('original');
    setOpponentType('cpu');
    setFightTheme(nextStage.theme);
    setScene('vs');
  };

  return (
    <main className="letterbox-root" onContextMenu={(e) => e.preventDefault()}>
      {/* Só aparece em celular ou tablet na vertical (ver .gm-rotate) */}
      <div className="gm-rotate" role="status">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <rect x="21" y="8" width="22" height="38" rx="3" />
          <path d="M10 40 A25 25 0 0 0 40 56 M40 56 L34 50 M40 56 L33 60" />
        </svg>
        <strong>{t('Vire o aparelho')}</strong>
        <span>{t('Grimm Marã é jogado na horizontal')}</span>
      </div>
      <div
        className={`arcade-stage ${prefs.lowFxMode ? 'is-low-fx' : ''} ${
          viewport.h <= 460 ? 'is-compact-mobile' : ''
        }`}
        style={{ '--ui-scale': String(effectiveUiScale) } as React.CSSProperties}
      >
        {scene === 'title' && (
          <TitleScene
            onChooseMode={(chosen) => {
              setMode(chosen);
              setScene(chosen === 'horde' ? 'horde_map' : 'select');
            }}
            onOpenGallery={() => setScene('gallery')}
            onOpenSettings={() => setSettingsOpen(true)}
            settingsOpen={settingsOpen}
          />
        )}

        {scene === 'gallery' && <GalleryScene onBack={() => setScene('title')} />}

        {scene === 'horde_map' && (
          <HordeMapScene
            startEndless={endless}
            onBack={() => setScene('title')}
            onPlay={(isEndless) => {
              setEndless(isEndless);
              setScene('select');
            }}
          />
        )}

        {scene === 'select' && (
          <SelectScene
            mode={mode}
            endless={mode === 'horde' && endless}
            initialP1={p1Id}
            initialP2={p2Id}
            initialP1Palette={p1Palette}
            initialP2Palette={p2Palette}
            initialOpponentType={opponentType}
            initialDifficulty={difficulty}
            initialFightTheme={fightTheme}
            initialSquad={squad}
            onBack={() => setScene(mode === 'horde' ? 'horde_map' : 'title')}
            onStart={(chosenP1, chosenP2, chosenP1Pal, chosenP2Pal, oppType, diff, theme, chosenSquad) => {
              setP1Id(chosenP1);
              setP1Palette(chosenP1Pal);
              setDifficulty(diff);
              setSquad(mode === 'horde' || mode === 'fight' ? chosenSquad : []);
              if (mode === 'arcade') {
                const route = getArcadeRoute(chosenP1);
                const firstStage = route.stages[0];
                setArcadeStageIdx(0);
                setP2Id(firstStage.opponentId);
                setP2Palette('original');
                setOpponentType('cpu');
                setFightTheme(firstStage.theme);
                setScene('vs');
              } else {
                setP2Id(chosenP2);
                setP2Palette(chosenP2Pal);
                setOpponentType(oppType);
                setFightTheme(theme);
                setScene('vs');
              }
            }}
          />
        )}

        {scene === 'arcade_story' && activeArcadeStage && (
          <StoryDialogueBox
            stageTitle={activeArcadeStage.title}
            theme={activeArcadeStage.theme}
            p1Id={p1Id}
            opponentId={activeArcadeStage.opponentId}
            p1Palette={p1Palette}
            dialogue={arcadeDialogue}
            onComplete={() => setScene('vs')}
          />
        )}

        {scene === 'vs' && (
          <VsScene
            mode={mode}
            endless={mode === 'horde' && endless}
            opponentType={opponentType}
            fightTheme={fightTheme}
            arcadeStageLabel={
              mode === 'arcade'
                ? t`LUTA ${arcadeStageIdx + 1}/${arcadeRoute.stages.length}`
                : undefined
            }
            p1Id={p1Id}
            p2Id={p2Id}
            p1Palette={p1Palette}
            p2Palette={p2Palette}
            squad={squad}
            onComplete={() => setScene('combat')}
          />
        )}

        {scene === 'combat' && (
          <CombatScene
            mode={mode}
            endless={mode === 'horde' && endless}
            opponentType={opponentType}
            difficulty={difficulty}
            fightTheme={fightTheme}
            p1Id={p1Id}
            p2Id={p2Id}
            p1Palette={p1Palette}
            p2Palette={p2Palette}
            squad={squad}
            arcadeIsFinal={mode === 'arcade' && isArcadeFinalStage}
            onArcadeAdvance={mode === 'arcade' ? handleArcadeVictoryAdvance : undefined}
            onCycleTrainingFighter={cycleTrainingFighter}
            onExitToSelect={() => setScene('select')}
            onExitToMap={() => setScene('horde_map')}
            onExitToTitle={() => setScene('title')}
          />
        )}

        {scene === 'arcade_ending' && (
          <ArcadeEpilogueOverlay
            fighterId={p1Id}
            palette={p1Palette}
            onBackToTitle={() => setScene('title')}
            onOpenGallery={() => setScene('gallery')}
          />
        )}

        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <AchievementToast active={scene === 'combat'} />
        {scene !== 'combat' && <SaveNotice />}
        {prefs.crtEnabled && <div className="crt-scanlines" aria-hidden="true" />}
      </div>
    </main>
  );
};

export default App;
