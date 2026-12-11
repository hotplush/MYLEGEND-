import React, { useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  GameScene,
} from './types/game';
import { TitleScene } from './scenes/TitleScene';
import { SelectScene } from './scenes/SelectScene';
import { CombatScene } from './scenes/CombatScene';
import { soundEngine } from './audio/soundEngine';

export const App: React.FC = () => {
  const [scene, setScene] = useState<GameScene>('title');
  const [mode, setMode] = useState<GameMode>('horde');
  const [opponentType, setOpponentType] = useState<FightOpponentType>('cpu');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [fightTheme, setFightTheme] = useState<ArenaTheme>('crystal_cavern');
  const [p1Id, setP1Id] = useState<CharacterId>('neon_crab');
  const [p2Id, setP2Id] = useState<CharacterId>('lava_knight');
  const [crtEnabled, setCrtEnabled] = useState(true);

  return (
    <main className="letterbox-root" onContextMenu={(e) => e.preventDefault()}>
      <div className="arcade-stage">
        <button
          type="button"
          className={`crt-toggle-btn ${crtEnabled ? 'is-on' : ''}`}
          onClick={() => {
            soundEngine.playUiClick();
            setCrtEnabled((prev) => !prev);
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
          />
        )}

        {scene === 'select' && (
          <SelectScene
            mode={mode}
            initialP1={p1Id}
            initialP2={p2Id}
            initialOpponentType={opponentType}
            initialDifficulty={difficulty}
            initialFightTheme={fightTheme}
            onBack={() => setScene('title')}
            onStart={(chosenP1, chosenP2, oppType, diff, theme) => {
              setP1Id(chosenP1);
              setP2Id(chosenP2);
              setOpponentType(oppType);
              setDifficulty(diff);
              setFightTheme(theme);
              setScene('combat');
            }}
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
            onExitToSelect={() => setScene('select')}
            onExitToTitle={() => setScene('title')}
          />
        )}

        {crtEnabled && <div className="crt-scanlines" aria-hidden="true" />}
      </div>
    </main>
  );
};

export default App;
