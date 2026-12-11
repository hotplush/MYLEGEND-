import React, { useState } from 'react';
import type { FighterId, GameMode, SceneId } from './types/game';
import { Y2kSvgDefs } from './components/y2k-ui';
import { IntroScene } from './scenes/IntroScene';
import { CharacterSelectScene } from './scenes/CharacterSelectScene';
import { CombatScene } from './scenes/CombatScene';

export const App: React.FC = () => {
  const [scene, setScene] = useState<SceneId>('intro');
  const [mode, setMode] = useState<GameMode>('versus');
  const [playerFighter, setPlayerFighter] = useState<FighterId>('lava_knight');
  const [opponentFighter, setOpponentFighter] = useState<FighterId>('neon_crab');

  const handleSelectMode = (chosenMode: GameMode) => {
    setMode(chosenMode);
    setScene('select');
  };

  const handleLaunchCombat = (player: FighterId, opponent: FighterId) => {
    setPlayerFighter(player);
    setOpponentFighter(opponent);
    setScene('combat');
  };

  return (
    <main className="mylegend-viewport" onContextMenu={(e) => e.preventDefault()}>
      <Y2kSvgDefs />

      {scene === 'intro' && <IntroScene onSelectMode={handleSelectMode} />}

      {scene === 'select' && (
        <CharacterSelectScene
          mode={mode}
          initialPlayer={playerFighter}
          initialOpponent={opponentFighter}
          onBack={() => setScene('intro')}
          onLaunchCombat={handleLaunchCombat}
        />
      )}

      {scene === 'combat' && (
        <CombatScene
          mode={mode}
          playerFighter={playerFighter}
          opponentFighter={opponentFighter}
          onExitToSelect={() => setScene('select')}
          onExitToIntro={() => setScene('intro')}
        />
      )}
    </main>
  );
};

export default App;
