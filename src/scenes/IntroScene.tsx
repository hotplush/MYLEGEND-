import React, { useEffect, useRef, useState } from 'react';
import type { FighterEntity, GameMode } from '../types/game';
import { AlienMedievalRenderer } from '../renderer/alienMedievalRenderer';
import { drawFighterSprite } from '../engine/fighterRenderer';
import { FIGHTERS } from '../balance/fighters';
import { CyberCyanPlate, DorficButton, MetallicChassis } from '../components/y2k-ui';
import { soundEngine } from '../audio/soundEngine';

interface IntroSceneProps {
  onSelectMode: (mode: GameMode) => void;
}

function makeAmbientFighter(id: 'lava_knight' | 'neon_crab', x: number, facing: 1 | -1): FighterEntity {
  return {
    uid: `intro_${id}`,
    fighterId: id,
    team: 'player',
    scaleMultiplier: 1.08,
    x,
    y: 0,
    vx: 0,
    vy: 0,
    facing,
    hp: 1000,
    maxHp: 1000,
    energy: 100,
    maxEnergy: 100,
    action: 'idle',
    actionTimer: 0,
    actionDuration: 0,
    actionHitApplied: false,
    comboStep: 0,
    comboResetTimer: 0,
    basicCooldown: 0,
    dashCooldown: 0,
    skillCooldowns: [0, 0, 0],
    invulnTimer: 0,
    hitFlashTimer: 0,
    stunTimer: 0,
    breathPhase: id === 'lava_knight' ? 0 : 1.8,
    afterimageTimer: 0,
    aiThinkTimer: 0,
    aiStrafeDir: 1,
    aiAggression: 0,
  };
}

/**
 * CENA 1: INTRO / TELA DE TÍTULO
 * Live 3D alien-medieval twilight arena with atmospheric volumetric particles and both fighters
 * breathing in the shadows. Central floating Y2K Chrome + Dorfic Orange Acrylic module with
 * metallic title, pulsing "INICIAR" orb, and tactile console mode selector (Survival / 1v1 Versus).
 */
export const IntroScene: React.FC<IntroSceneProps> = ({ onSelectMode }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [modesRevealed, setModesRevealed] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderer = new AlienMedievalRenderer();
    const knight = makeAmbientFighter('lava_knight', -290, 1);
    const crab = makeAmbientFighter('neon_crab', 290, -1);

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      elapsed += dt;
      knight.breathPhase += dt;
      crab.breathPhase += dt;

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

        const camX = Math.sin(elapsed * 0.25) * 42;
        const groundY = renderer.getGroundY(h);
        const spread = Math.min(340, w * 0.28);
        knight.x = -spread;
        crab.x = spread;

        renderer.renderBackground(ctx, w, h, camX, dt, [
          { x: knight.x, y: 0, radius: 66, glowRgb: FIGHTERS.lava_knight.glowRgb },
          { x: crab.x, y: 0, radius: 66, glowRgb: FIGHTERS.neon_crab.glowRgb },
        ]);

        // Draw both fighters breathing sinusoidally in the shadows
        drawFighterSprite(ctx, knight, knight.x - camX + w * 0.5, groundY, {
          shadowMode: true,
          customHeight: Math.min(250, h * 0.37),
        });
        drawFighterSprite(ctx, crab, crab.x - camX + w * 0.5, groundY, {
          shadowMode: true,
          customHeight: Math.min(220, h * 0.33),
        });

        renderer.renderForegroundParticles(ctx, w, h, dt);
        ctx.restore();
      }
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <section className="scene-root intro-scene">
      <canvas ref={canvasRef} className="scene-bg-canvas" />

      <div className="intro-center-stage">
        <MetallicChassis variant="console" accent="orange" className="intro-console-chassis">
          <div className="intro-top-meta">
            <CyberCyanPlate codeTag="SYS.60FPS">Y2K HARDWARE ARENA // VER 2.0</CyberCyanPlate>
          </div>

          {/* Sculpted Metallic Embossed Logo Title */}
          <div className="intro-title-block">
            <svg viewBox="0 0 460 88" className="intro-metallic-title-svg" aria-label="MYLEGEND">
              <defs>
                <linearGradient id="title-chrome-metal" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="28%" stopColor="#D6DFE8" />
                  <stop offset="50%" stopColor="#6D7785" />
                  <stop offset="56%" stopColor="#F4F8FC" />
                  <stop offset="86%" stopColor="#8994A2" />
                  <stop offset="100%" stopColor="#3B424D" />
                </linearGradient>
              </defs>
              <text
                x="230"
                y="62"
                textAnchor="middle"
                fontFamily="Orbitron, sans-serif"
                fontWeight="900"
                fontSize="58"
                letterSpacing="8"
                fill="url(#title-chrome-metal)"
                stroke="#0B0E14"
                strokeWidth="4.5"
                paintOrder="stroke"
                filter="url(#y2k-metallic-bevel)"
              >
                MYLEGEND
              </text>
              <line x1="62" y1="76" x2="398" y2="76" stroke="url(#dorfic-acrylic-orange)" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <p className="intro-tagline">OBSIDIAN CITADEL · LAVA KNIGHT VS NEON CRAB</p>
          </div>

          {!modesRevealed ? (
            <div className="intro-start-slot">
              <DorficButton
                id="btn-iniciar"
                shape="orb"
                size="lg"
                label="INICIAR"
                sublabel="PRESS START"
                pulse
                onClick={() => {
                  soundEngine.playModeSwitch();
                  setModesRevealed(true);
                }}
              />
            </div>
          ) : (
            <div className="intro-mode-console">
              <div className="intro-mode-header">SELECIONE O MÓDULO DE COMBATE</div>
              <div className="intro-mode-grid">
                <DorficButton
                  id="btn-mode-survival"
                  shape="capsule"
                  size="md"
                  tone="orange"
                  label="SURVIVAL"
                  sublabel="HORDAS INFINITAS"
                  active
                  onClick={() => onSelectMode('survival')}
                />
                <DorficButton
                  id="btn-mode-versus"
                  shape="capsule"
                  size="md"
                  tone="pink"
                  label="DUELO 1v1"
                  sublabel="VERSUS EQUILIBRADO"
                  active
                  onClick={() => onSelectMode('versus')}
                />
              </div>
            </div>
          )}
        </MetallicChassis>
      </div>
    </section>
  );
};
