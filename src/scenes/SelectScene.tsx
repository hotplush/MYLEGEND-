import React, { useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
} from '../types/game';
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import { soundEngine } from '../audio/soundEngine';

interface SelectSceneProps {
  mode: GameMode;
  initialP1: CharacterId;
  initialP2: CharacterId;
  initialOpponentType: FightOpponentType;
  initialDifficulty: DifficultyLevel;
  initialFightTheme: ArenaTheme;
  onBack: () => void;
  onStart: (
    p1: CharacterId,
    p2: CharacterId,
    opponentType: FightOpponentType,
    difficulty: DifficultyLevel,
    fightTheme: ArenaTheme
  ) => void;
}

const ARENA_LABELS: Array<{ id: ArenaTheme; label: string }> = [
  { id: 'crimson_citadel', label: 'CIDADELA' },
  { id: 'crystal_cavern', label: 'CRISTAIS' },
  { id: 'sunset_abyss', label: 'ABISMO' },
];

const DIFFICULTY_LABELS: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'hard', label: 'DIFÍCIL' },
  { id: 'insane', label: 'INSANO' },
];

export const SelectScene: React.FC<SelectSceneProps> = ({
  mode,
  initialP1,
  initialP2,
  initialOpponentType,
  initialDifficulty,
  initialFightTheme,
  onBack,
  onStart,
}) => {
  const [p1, setP1] = useState<CharacterId>(initialP1);
  const [p2, setP2] = useState<CharacterId>(
    initialP2 === initialP1 ? (initialP1 === 'lava_knight' ? 'neon_crab' : 'lava_knight') : initialP2
  );
  const [opponentType, setOpponentType] = useState<FightOpponentType>(initialOpponentType);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [fightTheme, setFightTheme] = useState<ArenaTheme>(initialFightTheme);
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2>(0);

  const spec = CHARACTERS_DB[p1];
  const skill = spec.specials[activeSkillIdx];

  const handlePickP1 = (id: CharacterId) => {
    soundEngine.playModeSwitch();
    setP1(id);
    setActiveSkillIdx(0);
    if (mode === 'fight') {
      setP2(id === 'lava_knight' ? 'neon_crab' : 'lava_knight');
    }
  };

  return (
    <div className="select-overlay">
      {/* Header */}
      <div className="select-header">
        <button
          type="button"
          className="arcane-mini-btn"
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
        >
          ◀ VOLTAR
        </button>

        {/* Seletor de Dificuldade (Estratégia Selection — Skill game-design) */}
        <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
          {DIFFICULTY_LABELS.map((d) => (
            <button
              key={d.id}
              type="button"
              className={`arcane-mini-btn ${difficulty === d.id ? 'is-selected' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setDifficulty(d.id);
              }}
            >
              {d.label}
            </button>
          ))}
        </div>

        {mode === 'fight' && (
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              className={`arcane-mini-btn ${opponentType === 'cpu' ? 'is-selected' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setOpponentType('cpu');
              }}
            >
              CPU
            </button>
            <button
              type="button"
              className={`arcane-mini-btn ${opponentType === 'p2' ? 'is-selected' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setOpponentType('p2');
              }}
            >
              P2
            </button>
          </div>
        )}
      </div>

      {/* Main Split */}
      <div className="select-body">
        <div className="arcane-card select-telemetry">
          <div>
            <div
              className="font-arcade"
              style={{ fontSize: 'clamp(11px, 1.65vw, 15px)', color: spec.primaryColor, textShadow: '2px 2px 0 #000' }}
            >
              {spec.name}
            </div>
            <div className="font-pixel" style={{ fontSize: '12px', color: '#ffd966', marginTop: '2px' }}>
              [{spec.qualityTag}] · {spec.title}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {(
              [
                ['ATK', spec.statsDisplay.atk],
                ['SPD', spec.statsDisplay.spd],
                ['RNG', spec.statsDisplay.rng],
                ['SPC', spec.statsDisplay.spc],
              ] as const
            ).map(([label, val]) => (
              <div key={label} className="stat-row">
                <span className="font-arcade" style={{ fontSize: '8.5px', color: '#e2d6ff' }}>
                  {label}
                </span>
                <div className="stat-bar-track">
                  <div
                    className="stat-bar-fill"
                    style={{ width: `${val}%`, background: spec.primaryColor }}
                  />
                </div>
                <span className="font-arcade" style={{ fontSize: '8.5px', color: '#ffd166' }}>
                  {val}
                </span>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div className="skill-tabs">
              {spec.specials.map((sp, i) => (
                <button
                  key={sp.id}
                  type="button"
                  className={`skill-tab-btn ${activeSkillIdx === i ? 'active' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveSkillIdx(i as 0 | 1 | 2);
                  }}
                >
                  [{sp.keyHint}] {sp.shortLabel}
                </button>
              ))}
            </div>
            <div className="px-box-dark" style={{ padding: '6px 8px' }}>
              <div className="font-arcade" style={{ fontSize: '8px', color: skill.secondaryColor }}>
                {skill.name} · CD {skill.cooldown.toFixed(1)}s
              </div>
              <p className="font-pixel" style={{ fontSize: '12px', color: '#ebe4ff', marginTop: '2px' }}>
                {skill.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right Preview Stage */}
        <div className="arcane-card select-stage-preview">
          {mode === 'fight' ? (
            <>
              <div className="preview-duo">
                <div className="preview-canvas-box">
                  <PixelPortrait characterId={p1} facing={1} width={96} height={88} />
                  <span className="font-arcade" style={{ fontSize: '8px', color: '#ffd166', marginTop: '3px' }}>
                    P1
                  </span>
                </div>

                <div className="font-arcade" style={{ fontSize: '16px', color: '#ff5ea8', textShadow: '3px 3px 0 #000' }}>
                  VS
                </div>

                <div className="preview-canvas-box">
                  <PixelPortrait characterId={p2} facing={-1} width={96} height={88} />
                  <span className="font-arcade" style={{ fontSize: '8px', color: '#ff2a9d', marginTop: '3px' }}>
                    {opponentType === 'p2' ? 'P2' : 'CPU'}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="arcane-mini-btn"
                  onClick={() => {
                    soundEngine.playUiClick();
                    setP2((prev) => (prev === 'lava_knight' ? 'neon_crab' : 'lava_knight'));
                  }}
                >
                  RIVAL ↻
                </button>
                {ARENA_LABELS.map((ar) => (
                  <button
                    key={ar.id}
                    type="button"
                    className={`arcane-mini-btn ${fightTheme === ar.id ? 'is-selected' : ''}`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setFightTheme(ar.id);
                    }}
                  >
                    {ar.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="preview-canvas-box">
              <PixelPortrait characterId={p1} facing={1} width={132} height={106} />
              <span className="font-arcade" style={{ fontSize: '8px', color: '#ff99d6', marginTop: '4px' }}>
                3 FASES · LOOT &amp; UPGRADES
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Ribbon Roster + Launch */}
      <div className="arcane-card select-footer">
        <div className="roster-strip">
          {PLAYABLE_CHARACTERS.map((char) => (
            <button
              key={char.id}
              type="button"
              className={`roster-slot ${p1 === char.id ? 'active' : ''}`}
              onClick={() => handlePickP1(char.id)}
            >
              <span
                style={{
                  display: 'inline-block',
                  width: '10px',
                  height: '10px',
                  background: char.primaryColor,
                  border: '2px solid #000',
                }}
              />
              <span>{char.name}</span>
            </button>
          ))}
        </div>

        <button
          type="button"
          className="arcane-bar-btn is-primary"
          style={{ width: 'auto', padding: '8px 18px' }}
          onClick={() => {
            soundEngine.playUiConfirm();
            onStart(p1, p2, opponentType, difficulty, fightTheme);
          }}
        >
          ⚔ LUTAR AGORA!
        </button>
      </div>
    </div>
  );
};
