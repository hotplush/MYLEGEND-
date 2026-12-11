import React, { useState } from 'react';
import type { CharacterId, FightOpponentType, GameMode } from '../types/game';
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import { soundEngine } from '../audio/soundEngine';

interface SelectSceneProps {
  mode: GameMode;
  initialP1: CharacterId;
  initialP2: CharacterId;
  initialOpponentType: FightOpponentType;
  onBack: () => void;
  onStart: (p1: CharacterId, p2: CharacterId, opponentType: FightOpponentType) => void;
}

export const SelectScene: React.FC<SelectSceneProps> = ({
  mode,
  initialP1,
  initialP2,
  initialOpponentType,
  onBack,
  onStart,
}) => {
  const [p1, setP1] = useState<CharacterId>(initialP1);
  const [p2, setP2] = useState<CharacterId>(
    initialP2 === initialP1 ? (initialP1 === 'lava_knight' ? 'neon_crab' : 'lava_knight') : initialP2
  );
  const [opponentType, setOpponentType] = useState<FightOpponentType>(initialOpponentType);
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
          className="px-btn"
          style={{ padding: '5px 10px', fontSize: '9px' }}
          onClick={() => {
            soundEngine.playUiClick();
            onBack();
          }}
        >
          ◀ VOLTAR
        </button>

        <div className="select-mode-pill">
          {mode === 'horde'
            ? 'MODO HORDA · 3 FASES & CHEFES'
            : 'MODO FIGHT 1x1 · HP NORMALIZADO 1000'}
        </div>

        {mode === 'fight' && (
          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className={`px-btn ${opponentType === 'cpu' ? 'px-btn-active' : ''}`}
              style={{ padding: '5px 8px', fontSize: '8px' }}
              onClick={() => {
                soundEngine.playUiClick();
                setOpponentType('cpu');
              }}
            >
              VS CPU
            </button>
            <button
              type="button"
              className={`px-btn ${opponentType === 'p2' ? 'px-btn-active' : ''}`}
              style={{ padding: '5px 8px', fontSize: '8px' }}
              onClick={() => {
                soundEngine.playUiClick();
                setOpponentType('p2');
              }}
            >
              P1 vs P2
            </button>
          </div>
        )}
      </div>

      {/* Main Split: Left Telemetry | Right Pixel Preview Stage */}
      <div className="select-body">
        <div className="px-box select-telemetry">
          <div>
            <div className="font-arcade" style={{ fontSize: 'clamp(11px, 1.7vw, 15px)', color: spec.primaryColor }}>
              {spec.name}
            </div>
            <div className="font-pixel" style={{ fontSize: '12px', color: '#70fff0', marginTop: '2px' }}>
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
                <span className="font-arcade" style={{ fontSize: '9px' }}>
                  {label}
                </span>
                <div className="stat-bar-track">
                  <div
                    className="stat-bar-fill"
                    style={{ width: `${val}%`, background: spec.primaryColor }}
                  />
                </div>
                <span className="font-arcade" style={{ fontSize: '9px', color: '#ffd166' }}>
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
              <p className="font-pixel" style={{ fontSize: '12px', color: '#dbe4f5', marginTop: '3px' }}>
                {skill.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right Pixel Preview */}
        <div className="px-box select-stage-preview">
          {mode === 'fight' ? (
            <>
              <div className="preview-duo">
                <div className="preview-canvas-box">
                  <PixelPortrait characterId={p1} facing={1} width={96} height={94} />
                  <span className="font-arcade" style={{ fontSize: '8px', color: '#ffd166', marginTop: '4px' }}>
                    P1
                  </span>
                </div>

                <div className="font-arcade" style={{ fontSize: '18px', color: '#ff5e00', textShadow: '3px 3px 0px #000' }}>
                  VS
                </div>

                <div className="preview-canvas-box">
                  <PixelPortrait characterId={p2} facing={-1} width={96} height={94} />
                  <span className="font-arcade" style={{ fontSize: '8px', color: '#ff2a9d', marginTop: '4px' }}>
                    {opponentType === 'p2' ? 'P2' : 'CPU'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                className="px-btn"
                style={{ padding: '5px 10px', fontSize: '8px' }}
                onClick={() => {
                  soundEngine.playUiClick();
                  setP2((prev) => (prev === 'lava_knight' ? 'neon_crab' : 'lava_knight'));
                }}
              >
                TROCAR RIVAL ({CHARACTERS_DB[p2].name}) ↻
              </button>

              {opponentType === 'p2' && (
                <div className="font-pixel" style={{ fontSize: '11px', color: '#84fff2', textAlign: 'center' }}>
                  P2 LOCAL: ◀▶ MOVER · ▲ PULO · M DASH · I ATK · O/P/ENTER ESPECIAIS
                </div>
              )}
            </>
          ) : (
            <div className="preview-canvas-box">
              <PixelPortrait characterId={p1} facing={1} width={132} height={116} />
              <span className="font-arcade" style={{ fontSize: '8px', color: '#70fff0', marginTop: '4px' }}>
                IDLE 7 FPS · AUTO-SCALE 72PX
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Footer Roster + Start */}
      <div className="px-box select-footer">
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
          className="px-btn px-btn-primary"
          onClick={() => {
            soundEngine.playUiConfirm();
            onStart(p1, p2, opponentType);
          }}
        >
          ⚔ LUTAR AGORA!
        </button>
      </div>
    </div>
  );
};
