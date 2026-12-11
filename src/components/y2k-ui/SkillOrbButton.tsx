import React from 'react';
import type { SkillDefinition, SkillIconType } from '../../types/game';
import { soundEngine } from '../../audio/soundEngine';

interface SkillOrbButtonProps {
  skill: SkillDefinition;
  active?: boolean;
  cooldown?: number;
  maxCooldown?: number;
  canAfford?: boolean;
  size?: number;
  onSelect?: () => void;
  onTrigger?: () => void;
}

const renderSkillVectorIcon = (icon: SkillIconType, color: string) => {
  switch (icon) {
    case 'magma_cleave':
      return (
        <g stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 32 72 L 72 28" />
          <path d="M 54 26 L 74 26 L 74 46" />
          <path d="M 24 58 C 36 52 54 64 76 74" stroke="#FFD166" strokeWidth="2.4" />
        </g>
      );
    case 'eruption_wave':
      return (
        <g fill="none" stroke={color} strokeWidth="2.8" strokeLinecap="round">
          <path d="M 22 68 Q 38 30 56 54 T 80 34" />
          <path d="M 26 76 Q 48 54 78 66" stroke="#FFD166" strokeWidth="2.2" />
          <circle cx="68" cy="34" r="5" fill="#FFD166" stroke="none" />
        </g>
      );
    case 'obsidian_nova':
      return (
        <g stroke={color} strokeWidth="2.4" fill="none">
          <circle cx="50" cy="50" r="14" fill="#FFD166" stroke={color} />
          <circle cx="50" cy="50" r="27" strokeDasharray="8 5" />
          <path d="M 50 15 L 50 28 M 50 72 L 50 85 M 15 50 L 28 50 M 72 50 L 85 50" strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case 'plasma_flurry':
      return (
        <g stroke={color} strokeWidth="3" fill="none" strokeLinecap="round">
          <path d="M 26 36 C 46 24 66 34 76 52" />
          <path d="M 22 54 C 44 42 62 52 74 68" stroke="#85FFF4" />
          <path d="M 34 72 C 50 64 62 66 72 74" />
        </g>
      );
    case 'phase_blitz':
      return (
        <g stroke={color} strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 22 50 L 74 50" />
          <path d="M 56 32 L 76 50 L 56 68" />
          <path d="M 28 36 L 44 36 M 24 64 L 40 64" stroke="#00EBD2" strokeWidth="2.2" />
        </g>
      );
    case 'neon_singularity':
      return (
        <g stroke={color} strokeWidth="2.6" fill="none">
          <polygon points="50,20 76,50 50,80 24,50" fill="rgba(255,42,157,0.22)" />
          <circle cx="50" cy="50" r="9" fill="#00EBD2" stroke="none" />
          <path d="M 20 34 L 34 42 M 80 34 L 66 42 M 80 66 L 66 58 M 20 66 L 34 58" stroke="#FFB8E6" />
        </g>
      );
  }
};

/**
 * Circular Machined Chrome Special Ability Orb with bespoke SVG icon
 * and real-time circular cooldown ring for both Character Select & Combat HUD.
 */
export const SkillOrbButton: React.FC<SkillOrbButtonProps> = ({
  skill,
  active = false,
  cooldown = 0,
  maxCooldown = 1,
  canAfford = true,
  size = 64,
  onSelect,
  onTrigger,
}) => {
  const cdRatio = maxCooldown > 0 ? Math.max(0, Math.min(1, cooldown / maxCooldown)) : 0;
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - cdRatio);
  const ready = cooldown <= 0.05 && canAfford;

  const handleInteraction = () => {
    if (onTrigger) {
      onTrigger();
    } else if (onSelect) {
      soundEngine.playUiClick();
      onSelect();
    }
  };

  return (
    <button
      type="button"
      className={`y2k-skill-orb ${active ? 'is-selected' : ''} ${!ready && onTrigger ? 'is-cooling' : ''}`}
      style={{ width: size, height: size }}
      onPointerDown={(e) => {
        if (onTrigger) {
          e.preventDefault();
          handleInteraction();
        }
      }}
      onClick={() => {
        if (!onTrigger) handleInteraction();
      }}
      title={`${skill.name} (${skill.keyHint})`}
    >
      <svg viewBox="0 0 100 100" className="y2k-skill-orb-svg" aria-hidden="true">
        {/* Brushed Chrome Beveled Outer Ring */}
        <circle
          cx="50"
          cy="50"
          r="47"
          fill="url(#y2k-chrome-ring)"
          stroke={active ? '#FFE0A3' : '#525A65'}
          strokeWidth={active ? '2.4' : '1.4'}
          filter="url(#y2k-chassis-shadow)"
        />
        {/* Recessed Graphite Core */}
        <circle cx="50" cy="50" r="38" fill="url(#y2k-graphite)" />
        {/* Active or Ready Subtle Acrylic Backlight */}
        <circle
          cx="50"
          cy="50"
          r="35"
          fill={skill.accentColor}
          opacity={active ? 0.34 : ready ? 0.16 : 0.05}
        />

        {/* Custom Skill Icon */}
        {renderSkillVectorIcon(skill.icon, ready ? skill.accentColor : '#697482')}

        {/* Curved Glass Lens Glint */}
        <ellipse cx="42" cy="30" rx="18" ry="8" fill="url(#y2k-glass-glare)" opacity="0.65" />

        {/* Circular SVG Cooldown Progress Ring */}
        {cdRatio > 0 && (
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#FF6E0F"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 50 50)"
          />
        )}
      </svg>

      {/* Keybind or Cooldown Text */}
      <span className="y2k-skill-key">
        {cooldown > 0.1 ? cooldown.toFixed(1) : skill.keyHint}
      </span>
    </button>
  );
};
