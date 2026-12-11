import React, { useEffect, useRef } from 'react';
import type { FighterId } from '../../types/game';
import { FIGHTERS } from '../../balance/fighters';
import { spriteManager } from '../../engine/spriteManager';
import { HardwareScrew } from './Y2kSvgDefs';

interface PortholeViewportProps {
  fighterId: FighterId;
  facing?: 1 | -1;
  size?: number;
  tag?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Holographic Porthole Stage (Deep Circular Y2K Chrome Visor).
 * Features brushed-silver bolted ring, recessed internal atmospheric light
 * (amber/lava for Knight; neon-pink/purple for Crab), a live 60 FPS canvas running
 * the fighter's sinusoidal bottom-center IDLE breathing animation, and a curved glass dome lens.
 */
export const PortholeViewport: React.FC<PortholeViewportProps> = ({
  fighterId,
  facing = 1,
  size = 330,
  tag,
  compact = false,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const def = FIGHTERS[fighterId];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let last = performance.now();
    let phase = 0;

    // Lightweight floating sparks inside the holographic porthole
    const sparks = Array.from({ length: compact ? 8 : 22 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vy: 0.08 + Math.random() * 0.16,
      r: 1.2 + Math.random() * 2.2,
      p: Math.random() * Math.PI * 2,
    }));

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      phase += dt;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = canvas.clientWidth || size;
      const ch = canvas.clientHeight || size;
      const tw = Math.round(cw * dpr);
      const th = Math.round(ch * dpr);
      if (canvas.width !== tw || canvas.height !== th) {
        canvas.width = tw;
        canvas.height = th;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cw, ch);

      const cx = cw * 0.5;
      const cy = ch * 0.5;
      const radius = Math.min(cw, ch) * 0.5;

      // Internal atmospheric chamber gradient
      const bg = ctx.createRadialGradient(cx, cy * 0.85, radius * 0.08, cx, cy, radius);
      if (fighterId === 'lava_knight') {
        bg.addColorStop(0, 'rgba(255, 146, 54, 0.56)');
        bg.addColorStop(0.42, 'rgba(130, 42, 16, 0.72)');
        bg.addColorStop(0.8, 'rgba(26, 15, 24, 0.94)');
        bg.addColorStop(1, '#09070F');
      } else {
        bg.addColorStop(0, 'rgba(255, 62, 178, 0.54)');
        bg.addColorStop(0.42, 'rgba(104, 24, 148, 0.74)');
        bg.addColorStop(0.8, 'rgba(20, 12, 34, 0.95)');
        bg.addColorStop(1, '#090711');
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, cw, ch);

      // Subtle holographic radial scan rings inside chamber
      ctx.strokeStyle = `rgba(${def.glowRgb}, 0.18)`;
      ctx.lineWidth = 1;
      for (let i = 1; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(cx, cy, radius * (0.28 * i), 0, Math.PI * 2);
        ctx.stroke();
      }

      // Pedestal stone glow disc under fighter feet
      const footY = compact ? ch * 0.96 : ch * 0.88;
      const pedGrad = ctx.createRadialGradient(cx, footY, 4, cx, footY, radius * 0.56);
      pedGrad.addColorStop(0, `rgba(${def.glowRgb}, 0.52)`);
      pedGrad.addColorStop(0.55, `rgba(${def.glowRgb}, 0.14)`);
      pedGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = pedGrad;
      ctx.beginPath();
      ctx.ellipse(cx, footY, radius * 0.58, radius * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();

      // Draw fighter anchored at bottom-center with 60 FPS sinusoidal IDLE breathing
      const img = spriteManager.getSprite(fighterId);
      if (img) {
        const breath = Math.sin(phase * def.physics.breathSpeed);
        const scaleY = 1 + breath * def.physics.breathAmplitude * 1.15;
        const scaleX = 1 - breath * def.physics.breathAmplitude * 0.5;

        const targetH = compact ? ch * 0.86 : ch * (fighterId === 'lava_knight' ? 0.78 : 0.72);
        const targetW = (img.naturalWidth / img.naturalHeight) * targetH;

        ctx.save();
        ctx.translate(cx, footY);
        ctx.scale(facing * scaleX, scaleY);
        ctx.shadowColor = `rgba(${def.glowRgb}, 0.72)`;
        ctx.shadowBlur = compact ? 10 : 22;
        ctx.drawImage(
          img,
          -targetW * 0.5 + (compact ? 0 : def.physics.footOffsetX * 0.5),
          -targetH,
          targetW,
          targetH
        );
        ctx.restore();
      }

      // Floating glowing particles inside porthole
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (const s of sparks) {
        s.y -= s.vy * dt;
        s.p += dt * 2.4;
        if (s.y < 0.05) {
          s.y = 0.95;
          s.x = 0.18 + Math.random() * 0.64;
        }
        const sx = s.x * cw + Math.sin(s.p) * 8;
        const sy = s.y * ch;
        ctx.fillStyle = def.secondaryColor;
        ctx.globalAlpha = 0.35 + 0.5 * (0.5 + 0.5 * Math.sin(s.p * 1.8));
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);
    return () => cancelAnimationFrame(rafId);
  }, [fighterId, facing, size, compact, def.glowRgb, def.secondaryColor, def.physics.breathAmplitude, def.physics.breathSpeed, def.physics.footOffsetX]);

  const innerInset = compact ? '12%' : '10.5%';

  return (
    <div
      className={`y2k-porthole-wrap ${className}`}
      style={{ width: size, height: size, position: 'relative' }}
    >
      {/* Live 60 FPS Fighter Canvas clipped cleanly inside the circular porthole */}
      <canvas
        ref={canvasRef}
        className="y2k-porthole-canvas"
        style={{
          position: 'absolute',
          inset: innerInset,
          width: `calc(100% - ${compact ? '24%' : '21%'})`,
          height: `calc(100% - ${compact ? '24%' : '21%'})`,
          borderRadius: '50%',
        }}
      />

      {/* Sculpted Chrome Porthole Bezel, Glass Dome Lens & Hardware Screws */}
      <svg
        viewBox="0 0 360 360"
        className="y2k-porthole-frame"
        aria-hidden="true"
      >
        {/* Curved Glass Dome Lens Reflection Overlay */}
        <path
          d="M 88 106 A 128 128 0 0 1 258 92 C 218 118 158 134 88 106 Z"
          fill="url(#y2k-glass-glare)"
          opacity="0.78"
        />
        {/* Inner glowing energy rim */}
        <circle
          cx="180"
          cy="180"
          r="142"
          fill="none"
          stroke={def.primaryColor}
          strokeWidth={compact ? '4.5' : '3.5'}
          opacity="0.88"
          filter="url(#dorfic-glow)"
        />
        {/* Deep Machined Brushed Chrome Outer Ring (donut path via evenodd) */}
        <path
          fillRule="evenodd"
          d="M 180 6 A 174 174 0 1 0 180 354 A 174 174 0 1 0 180 6 Z M 180 39 A 141 141 0 1 1 180 321 A 141 141 0 1 1 180 39 Z"
          fill="url(#y2k-chrome-ring)"
          stroke="#EFF4F8"
          strokeWidth="1.4"
          filter="url(#y2k-chassis-shadow)"
        />
        {/* Dark Recessed Mechanical Ring Groove */}
        <circle
          cx="180"
          cy="180"
          r="156"
          fill="none"
          stroke="#1A1D24"
          strokeWidth="4"
          strokeDasharray={compact ? '24 12' : '54 14 14 14'}
        />
        {/* Dorfic Ceramic White Asymmetric Top-Right Arc */}
        <path
          d="M 232 16 A 168 168 0 0 1 344 130 L 328 136 A 152 152 0 0 0 226 32 Z"
          fill="url(#dorfic-ceramic)"
          opacity="0.95"
        />
        {/* Dorfic Translucent Tangerine/Neon Side Accent Tab */}
        <path
          d="M 16 218 A 168 168 0 0 0 92 320 L 104 306 A 152 152 0 0 1 32 214 Z"
          fill={fighterId === 'lava_knight' ? 'url(#dorfic-acrylic-orange)' : 'url(#dorfic-acrylic-neon)'}
        />

        {/* 6 Bolted Metallic Flange Screws */}
        {!compact &&
          [30, 90, 150, 210, 270, 330].map((deg) => {
            const rad = (deg * Math.PI) / 180;
            const sx = 180 + Math.cos(rad) * 160;
            const sy = 180 + Math.sin(rad) * 160;
            return <HardwareScrew key={deg} cx={sx} cy={sy} r={6} />;
          })}
      </svg>

      {tag && (
        <div
          className="y2k-porthole-tag"
          style={{
            borderColor: def.primaryColor,
            boxShadow: `0 0 12px rgba(${def.glowRgb}, 0.45)`,
          }}
        >
          {tag}
        </div>
      )}
    </div>
  );
};
