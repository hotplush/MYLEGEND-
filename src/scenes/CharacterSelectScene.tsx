import React, { useEffect, useRef, useState } from 'react';
import type { FighterId, GameMode } from '../types/game';
import { FIGHTERS, FIGHTER_LIST } from '../balance/fighters';
import { AlienMedievalRenderer } from '../renderer/alienMedievalRenderer';
import {
  CyberCyanPlate,
  DorficButton,
  LcdEqualizerBar,
  MetallicChassis,
  PortholeViewport,
  SkillOrbButton,
  VersusOrb,
} from '../components/y2k-ui';
import { soundEngine } from '../audio/soundEngine';

interface CharacterSelectSceneProps {
  mode: GameMode;
  initialPlayer: FighterId;
  initialOpponent: FighterId;
  onBack: () => void;
  onLaunchCombat: (player: FighterId, opponent: FighterId) => void;
}

/**
 * CENA 2: SELEÇÃO DE PERSONAGEM (ESTILO SHOWCASE ENCAIXADA NO HARDWARE Y2K)
 * - Left: Y2K/Dorfic Telemetry Panel (Name, Cyber-Cyan class badge [QUALIDADE: HERÓI/MONSTRO],
 *   4 segmented LCD Equalizer bars, row of 3 circular metallic skill orbs + tactical readout).
 * - Right: Holographic Circular Porthole Stage running 60 FPS IDLE fighter animation
 *   (or dual P1 vs CPU portholes flanking the glowing red-orange chrome VS orb in 1v1 Versus).
 * - Bottom: Curved horizontal Roster Bar with circular beveled portraits & Dorfic Combat Launch.
 */
export const CharacterSelectScene: React.FC<CharacterSelectSceneProps> = ({
  mode,
  initialPlayer,
  initialOpponent,
  onBack,
  onLaunchCombat,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playerFighter, setPlayerFighter] = useState<FighterId>(initialPlayer);
  const [cpuFighter, setCpuFighter] = useState<FighterId>(
    initialOpponent === initialPlayer
      ? initialPlayer === 'lava_knight'
        ? 'neon_crab'
        : 'lava_knight'
      : initialOpponent
  );
  const [selectedSkillIdx, setSelectedSkillIdx] = useState<0 | 1 | 2>(0);

  const activeDef = FIGHTERS[playerFighter];
  const activeSkill = activeDef.skills[selectedSkillIdx];

  // Live subtle 3D twilight backdrop behind the showcase hardware
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new AlienMedievalRenderer();
    let rafId = 0;
    let last = performance.now();
    let t = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      t += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (w > 0 && h > 0) {
        const tw = Math.round(w * dpr);
        const th = Math.round(h * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.save();
        ctx.scale(dpr, dpr);
        renderer.renderBackground(ctx, w, h, Math.sin(t * 0.18) * 30, dt, []);
        renderer.renderForegroundParticles(ctx, w, h, dt);
        // Subtle atmospheric depth vignette so hardware modules pop crisply
        ctx.fillStyle = 'rgba(6, 5, 16, 0.36)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleChooseFighter = (id: FighterId) => {
    soundEngine.playModeSwitch();
    setPlayerFighter(id);
    setSelectedSkillIdx(0);
    if (mode === 'versus') {
      setCpuFighter(id === 'lava_knight' ? 'neon_crab' : 'lava_knight');
    }
  };

  const toggleCpuOpponent = () => {
    soundEngine.playUiClick();
    setCpuFighter((prev) => (prev === 'lava_knight' ? 'neon_crab' : 'lava_knight'));
  };

  return (
    <section className="scene-root select-scene">
      <canvas ref={bgCanvasRef} className="scene-bg-canvas" />

      <div className="select-shell">
        {/* Top Mode & Return Strip */}
        <header className="select-top-strip">
          <button
            type="button"
            className="y2k-back-pill"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
          >
            ◀ RETORNAR
          </button>

          <CyberCyanPlate
            accent={mode === 'versus' ? 'pink' : 'cyan'}
            codeTag={mode === 'versus' ? 'HP EQUALIZADO' : 'HORDAS 60FPS'}
          >
            {mode === 'versus' ? 'MODO DUELO 1v1 // VERSUS' : 'MODO SURVIVAL // ARENA'}
          </CyberCyanPlate>
        </header>

        {/* Main Showcase Area: Left Telemetry Panel | Right Holographic Porthole Stage */}
        <div className="select-main-grid">
          {/* LEFT: Y2K/DORFIC TELEMETRY PANEL */}
          <MetallicChassis
            variant="telemetry"
            accent={playerFighter === 'lava_knight' ? 'orange' : 'pink'}
            className="select-telemetry-panel"
          >
            <div className="telemetry-identity">
              <div className="telemetry-name-line">
                <h1 className="telemetry-fighter-name">{activeDef.name}</h1>
              </div>
              <CyberCyanPlate
                accent={playerFighter === 'lava_knight' ? 'amber' : 'pink'}
                codeTag={playerFighter === 'lava_knight' ? 'UNIT-01' : 'UNIT-02'}
              >
                {activeDef.qualityBadge}
              </CyberCyanPlate>
              <p className="telemetry-archetype">{activeDef.archetype}</p>
            </div>

            {/* 4 Segmented LCD Graphic Equalizer Attribute Bars */}
            <div className="telemetry-equalizers">
              <LcdEqualizerBar
                label="ATAQUE"
                value={activeDef.stats.ataque}
                accentColor={activeDef.primaryColor}
              />
              <LcdEqualizerBar
                label="VELOCIDADE"
                value={activeDef.stats.velocidade}
                accentColor={activeDef.primaryColor}
              />
              <LcdEqualizerBar
                label="ALCANCE"
                value={activeDef.stats.alcance}
                accentColor={activeDef.primaryColor}
              />
              <LcdEqualizerBar
                label="ESPECIAL"
                value={activeDef.stats.especial}
                accentColor={activeDef.primaryColor}
              />
            </div>

            {/* Row of 3 Circular Metallic Skill Orbs + Tactical Description Readout */}
            <div className="telemetry-skills-block">
              <div className="telemetry-skills-row">
                {activeDef.skills.map((sk, idx) => (
                  <SkillOrbButton
                    key={sk.id}
                    skill={sk}
                    size={58}
                    active={selectedSkillIdx === idx}
                    onSelect={() => setSelectedSkillIdx(idx as 0 | 1 | 2)}
                  />
                ))}
              </div>
              <div className="telemetry-skill-readout">
                <div className="telemetry-skill-title-row">
                  <strong style={{ color: activeSkill.accentColor }}>{activeSkill.name}</strong>
                  <span>{activeSkill.shortTag}</span>
                </div>
                <p>{activeSkill.description}</p>
              </div>
            </div>
          </MetallicChassis>

          {/* RIGHT: HOLOGRAPHIC PORTHOLE STAGE (Single in Survival, Face-to-Face P1 vs CPU in Versus) */}
          <div className={`select-porthole-stage ${mode === 'versus' ? 'is-versus' : ''}`}>
            {mode === 'versus' ? (
              <div className="versus-porthole-duel">
                <div className="versus-slot">
                  <PortholeViewport
                    fighterId={playerFighter}
                    facing={1}
                    size={224}
                    tag="P1 · JOGADOR"
                  />
                </div>

                <div className="versus-center-orb-wrap">
                  <VersusOrb size={96} />
                  <button
                    type="button"
                    className="versus-swap-cpu-btn"
                    onClick={toggleCpuOpponent}
                  >
                    TROCAR CPU ↻
                  </button>
                </div>

                <div className="versus-slot">
                  <PortholeViewport
                    fighterId={cpuFighter}
                    facing={-1}
                    size={224}
                    tag={`CPU · ${FIGHTERS[cpuFighter].quality}`}
                  />
                </div>
              </div>
            ) : (
              <PortholeViewport
                fighterId={playerFighter}
                facing={1}
                size={316}
                tag={`${activeDef.quality} · 60 FPS LIVE`}
              />
            )}
          </div>
        </div>

        {/* BOTTOM: CURVED HORIZONTAL ROSTER BAR + DORFIC LAUNCH TRIGGER */}
        <footer className="select-roster-dock">
          <svg
            viewBox="0 0 860 92"
            preserveAspectRatio="none"
            className="roster-dock-svg"
            aria-hidden="true"
          >
            <path
              d="M 46 8 L 814 8 C 844 8 854 26 850 56 C 846 78 828 86 798 86 L 62 86 C 32 86 14 78 10 56 C 6 26 16 8 46 8 Z"
              fill="url(#y2k-chrome-v)"
              stroke="#EFF4F8"
              strokeWidth="1.4"
              filter="url(#y2k-chassis-shadow)"
            />
            <path
              d="M 54 16 L 806 16 C 830 16 840 30 837 54 C 834 71 820 77 794 77 L 66 77 C 40 77 26 71 23 54 C 20 30 30 16 54 16 Z"
              fill="url(#y2k-graphite)"
            />
          </svg>

          <div className="roster-dock-inner">
            <div className="roster-portraits">
              {FIGHTER_LIST.map((f) => {
                const isSelected = playerFighter === f.id;
                return (
                  <button
                    key={f.id}
                    id={`roster-${f.id}`}
                    type="button"
                    className={`roster-portrait-orb ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleChooseFighter(f.id)}
                  >
                    <div
                      className="roster-orb-ring"
                      style={{
                        boxShadow: isSelected
                          ? `0 0 18px rgba(${f.glowRgb}, 0.78), inset 0 0 14px rgba(${f.glowRgb}, 0.45)`
                          : undefined,
                        borderColor: isSelected ? f.primaryColor : '#7A8490',
                      }}
                    >
                      <img src={f.spriteUrl} alt={f.name} draggable={false} />
                    </div>
                    <div className="roster-orb-meta">
                      <strong>{f.name}</strong>
                      <small style={{ color: f.primaryColor }}>{f.qualityBadge}</small>
                    </div>
                  </button>
                );
              })}
            </div>

            <DorficButton
              id="btn-combater"
              shape="capsule"
              size="md"
              tone={playerFighter === 'lava_knight' ? 'orange' : 'pink'}
              label="COMBATER"
              sublabel={mode === 'versus' ? 'INICIAR DUELO 1v1' : 'ENTRAR NA ARENA'}
              active
              onClick={() => onLaunchCombat(playerFighter, cpuFighter)}
            />
          </div>
        </footer>
      </div>
    </section>
  );
};
