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
import { PLAYABLE_CHARACTERS } from './data/charactersDb';
import { TitleScene } from './scenes/TitleScene';
import { SelectScene } from './scenes/SelectScene';
import { VsScene } from './scenes/VsScene';
import { CombatScene } from './scenes/CombatScene';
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
  const [crtEnabled, setCrtEnabled] = useState<boolean>(
    () => saveManager.getSave().preferences.crtEnabled
  );

  const cycleTrainingFighter = () => {
    const idx = PLAYABLE_CHARACTERS.findIndex((c) => c.id === p1Id);
    const next = PLAYABLE_CHARACTERS[(idx + 1) % PLAYABLE_CHARACTERS.length];
    if (next) setP1Id(next.id);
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
              setScene(chosen === 'training' ? 'combat' : 'select');
            }}
          />
        )}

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
              setP2Id(chosenP2);
              setP1Palette(chosenP1Pal);
              setP2Palette(chosenP2Pal);
              setOpponentType(oppType);
              setDifficulty(diff);
              setFightTheme(theme);
              setScene('vs');
            }}
          />
        )}

        {scene === 'vs' && (
          <VsScene
            mode={mode}
            opponentType={opponentType}
            fightTheme={fightTheme}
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
            onCycleTrainingFighter={cycleTrainingFighter}
            onExitToSelect={() => setScene(mode === 'training' ? 'title' : 'select')}
            onExitToTitle={() => setScene('title')}
          />
        )}

        {crtEnabled && <div className="crt-scanlines" aria-hidden="true" />}
      </div>
    </main>
  );
};

export default App;
