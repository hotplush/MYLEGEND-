import React, { useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  GameScene,
  PaletteId,
} from './types/game';
import { getArcadeRoute } from './data/arcadeStory';
import { PLAYABLE_CHARACTERS } from './data/charactersDb';
import { TitleScene } from './scenes/TitleScene';
import { SelectScene } from './scenes/SelectScene';
import { VsScene } from './scenes/VsScene';
import { CombatScene } from './scenes/CombatScene';
import { GalleryScene } from './scenes/GalleryScene';
import {
  ArcadeEpilogueOverlay,
  StoryDialogueBox,
} from './components/pixel-ui/StoryDialogueBox';
import { AchievementToast } from './components/pixel-ui/AchievementToast';
import { soundEngine } from './audio/soundEngine';
import { saveManager } from './engine/saveManager';

export const App: React.FC = () => {
  const [scene, setScene] = useState<GameScene>('title');
  const [mode, setMode] = useState<GameMode>('horde');
  const [opponentType, setOpponentType] = useState<FightOpponentType>('cpu');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [fightTheme, setFightTheme] = useState<ArenaTheme>('gothic_castle');
  const [p1Id, setP1Id] = useState<CharacterId>('soul_reaper');
  const [p2Id, setP2Id] = useState<CharacterId>('neon_crab');
  const [p1Palette, setP1Palette] = useState<PaletteId>('original');
  const [p2Palette, setP2Palette] = useState<PaletteId>('original');
  const [arcadeStageIdx, setArcadeStageIdx] = useState<number>(0);
  const [crtEnabled, setCrtEnabled] = useState<boolean>(
    () => saveManager.getSave().preferences.crtEnabled
  );

  const cycleTrainingFighter = () => {
    const idx = PLAYABLE_CHARACTERS.findIndex((c) => c.id === p1Id);
    const next = PLAYABLE_CHARACTERS[(idx + 1) % PLAYABLE_CHARACTERS.length];
    if (next) setP1Id(next.id);
  };

  const arcadeRoute = getArcadeRoute(p1Id);
  const activeArcadeStage =
    arcadeRoute.stages[Math.min(arcadeStageIdx, Math.max(0, arcadeRoute.stages.length - 1))];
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
    setScene('arcade_story');
  };

  return (
    <main className="letterbox-root" onContextMenu={(e) => e.preventDefault()}>
      <div className="arcade-stage">
        <button
          type="button"
          className={`crt-toggle-btn ${crtEnabled ? 'is-on' : ''}`}
          onClick={() => {
            soundEngine.playUiClick();
            setCrtEnabled((prev) => {
              const next = !prev;
              saveManager.updatePreferences({ crtEnabled: next });
              return next;
            });
          }}
        >
          CRT: {crtEnabled ? 'ON' : 'OFF'}
        </button>

        {scene === 'title' && (
          <TitleScene
            onChooseMode={(chosen) => {
              setMode(chosen);
              setScene('select');
            }}
            onOpenGallery={() => setScene('gallery')}
          />
        )}

        {scene === 'gallery' && <GalleryScene onBack={() => setScene('title')} />}

        {scene === 'select' && (
          <SelectScene
            mode={mode}
            initialP1={p1Id}
            initialP2={p2Id}
            initialP1Palette={p1Palette}
            initialP2Palette={p2Palette}
            initialOpponentType={opponentType}
            initialDifficulty={difficulty}
            initialFightTheme={fightTheme}
            onBack={() => setScene('title')}
            onStart={(chosenP1, chosenP2, chosenP1Pal, chosenP2Pal, oppType, diff, theme) => {
              setP1Id(chosenP1);
              setP1Palette(chosenP1Pal);
              setDifficulty(diff);
              if (mode === 'arcade') {
                const route = getArcadeRoute(chosenP1);
                const firstStage = route.stages[0];
                setArcadeStageIdx(0);
                setP2Id(firstStage.opponentId);
                setP2Palette('original');
                setOpponentType('cpu');
                setFightTheme(firstStage.theme);
                setScene('arcade_story');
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
            routeTagline={arcadeRoute.tagline}
            stageNum={activeArcadeStage.stageNum}
            totalStages={arcadeRoute.stages.length}
            stageTitle={activeArcadeStage.title}
            theme={activeArcadeStage.theme}
            p1Id={p1Id}
            opponentId={activeArcadeStage.opponentId}
            p1Palette={p1Palette}
            dialogue={activeArcadeStage.dialogue}
            onComplete={() => setScene('vs')}
          />
        )}

        {scene === 'vs' && (
          <VsScene
            mode={mode}
            opponentType={opponentType}
            fightTheme={fightTheme}
            arcadeStageLabel={
              mode === 'arcade'
                ? `LUTA ${arcadeStageIdx + 1}/${arcadeRoute.stages.length}`
                : undefined
            }
            p1Id={p1Id}
            p2Id={p2Id}
            p1Palette={p1Palette}
            p2Palette={p2Palette}
            onComplete={() => setScene('combat')}
          />
        )}

        {scene === 'combat' && (
          <CombatScene
            mode={mode}
            opponentType={opponentType}
            difficulty={difficulty}
            fightTheme={fightTheme}
            p1Id={p1Id}
            p2Id={p2Id}
            p1Palette={p1Palette}
            p2Palette={p2Palette}
            arcadeIsFinal={mode === 'arcade' && isArcadeFinalStage}
            onArcadeAdvance={mode === 'arcade' ? handleArcadeVictoryAdvance : undefined}
            onCycleTrainingFighter={cycleTrainingFighter}
            onExitToSelect={() => setScene('select')}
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

        <AchievementToast />
        {crtEnabled && <div className="crt-scanlines" aria-hidden="true" />}
      </div>
    </main>
  );
};

export default App;
