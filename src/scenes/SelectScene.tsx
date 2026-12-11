import React, { useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  PaletteId,
} from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';
import { EXPANSION_PACKS, PALETTE_OPTIONS, getPaletteSpec } from '../data/expansionPacks';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import { soundEngine } from '../audio/soundEngine';

interface SelectSceneProps {
  mode: GameMode;
  initialP1: CharacterId;
  initialP2: CharacterId;
  initialP1Palette: PaletteId;
  initialP2Palette: PaletteId;
  initialOpponentType: FightOpponentType;
  initialDifficulty: DifficultyLevel;
  initialFightTheme: ArenaTheme;
  onBack: () => void;
  onStart: (
    p1: CharacterId,
    p2: CharacterId,
    p1Palette: PaletteId,
    p2Palette: PaletteId,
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

function cyclePalette(current: PaletteId): PaletteId {
  const idx = PALETTE_OPTIONS.findIndex((p) => p.id === current);
  return PALETTE_OPTIONS[(idx + 1) % PALETTE_OPTIONS.length].id;
}

function cycleDifficulty(current: DifficultyLevel): DifficultyLevel {
  const idx = DIFFICULTY_LABELS.findIndex((d) => d.id === current);
  return DIFFICULTY_LABELS[(idx + 1) % DIFFICULTY_LABELS.length].id;
}

function cycleArena(current: ArenaTheme): ArenaTheme {
  const idx = ARENA_LABELS.findIndex((a) => a.id === current);
  return ARENA_LABELS[(idx + 1) % ARENA_LABELS.length].id;
}

export const SelectScene: React.FC<SelectSceneProps> = ({
  mode,
  initialP1,
  initialP2,
  initialP1Palette,
  initialP2Palette,
  initialOpponentType,
  initialDifficulty,
  initialFightTheme,
  onBack,
  onStart,
}) => {
  const [p1, setP1] = useState<CharacterId>(initialP1);
  const [p2, setP2] = useState<CharacterId>(initialP2);
  const [p1Palette, setP1Palette] = useState<PaletteId>(initialP1Palette);
  const [p2Palette, setP2Palette] = useState<PaletteId>(initialP2Palette);
  const [activeSlotCursor, setActiveSlotCursor] = useState<'p1' | 'p2'>('p1');
  const [opponentType, setOpponentType] = useState<FightOpponentType>(initialOpponentType);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(initialDifficulty);
  const [fightTheme, setFightTheme] = useState<ArenaTheme>(initialFightTheme);
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2>(0);
  const [statusNotice, setStatusNotice] = useState<string>(
    'SELECIONE SEU LUTADOR NOS LOTES TEMÁTICOS'
  );

  const specP1 = CHARACTERS_DB[p1];
  const specP2 = CHARACTERS_DB[p2];
  const palP1 = getPaletteSpec(p1Palette);
  const palP2 = getPaletteSpec(p2Palette);
  const activeSkill = specP1.specials[activeSkillIdx];

  const diffLabel = DIFFICULTY_LABELS.find((d) => d.id === difficulty)?.label ?? 'NORMAL';
  const arenaLabel = ARENA_LABELS.find((a) => a.id === fightTheme)?.label ?? 'CRISTAIS';

  const currentFocusChar: CharacterId =
    mode === 'fight' && activeSlotCursor === 'p2' ? p2 : p1;

  const handlePickCharacter = (charId: CharacterId, packTitle: string) => {
    soundEngine.playModeSwitch();
    const picked = CHARACTERS_DB[charId];
    if (mode === 'fight' && activeSlotCursor === 'p2') {
      setP2(charId);
      setStatusNotice(`P2 · ${picked.name} (${packTitle})`);
    } else {
      setP1(charId);
      setActiveSkillIdx(0);
      setStatusNotice(`P1 · ${picked.name} (${packTitle})`);
    }
  };

  const handleLockedSlotClick = (packCode: string, packTitle: string, visualDna: string) => {
    soundEngine.playUiClick();
    setStatusNotice(`◆ ${packCode} · ${packTitle} — ${visualDna}`);
  };

  return (
    <div className="bbtag-select">
      {/* Fundo geométrico BBTAG em pixel art (losango central + listras diagonais) */}
      <svg
        className="bbtag-bg-crest"
        viewBox="0 0 640 360"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="bbtagSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#140c2b" />
            <stop offset="50%" stopColor="#1d113b" />
            <stop offset="100%" stopColor="#0a0617" />
          </linearGradient>
        </defs>
        <rect width="640" height="360" fill="url(#bbtagSky)" />
        {/* Faixas diagonais de energia P1 (esquerda) e P2 (direita) */}
        <polygon points="0,0 218,0 164,360 0,360" fill={specP1.primaryColor} opacity="0.22" />
        <polygon points="0,0 186,0 132,360 0,360" fill={palP1.swatch} opacity="0.14" />
        <polygon
          points="422,0 640,0 640,360 476,360"
          fill={mode === 'fight' ? specP2.primaryColor : '#7a4bff'}
          opacity="0.22"
        />
        <polygon
          points="454,0 640,0 640,360 508,360"
          fill={mode === 'fight' ? palP2.swatch : '#00e5ff'}
          opacity="0.12"
        />
        {/* Grande losango central estilo Cross Tag */}
        <polygon
          points="320,16 498,180 320,344 142,180"
          fill="#0f0921"
          fillOpacity="0.88"
          stroke="#cbb6ff"
          strokeWidth="2"
        />
        <polygon
          points="320,26 486,180 320,334 154,180"
          fill="none"
          stroke="#ff4fa6"
          strokeWidth="1.5"
          opacity="0.55"
        />
      </svg>

      {/* ==================== COLUNA ESQUERDA: PALCO P1 ==================== */}
      <section
        className={`bbtag-side-panel is-p1 ${
          mode === 'fight' && activeSlotCursor === 'p1' ? 'is-cursor-active' : ''
        }`}
        onClick={() => {
          if (mode === 'fight' && activeSlotCursor !== 'p1') {
            soundEngine.playUiClick();
            setActiveSlotCursor('p1');
          }
        }}
      >
        <div className="bbtag-side-top">
          <span className="bbtag-order-tag is-p1">1ST · P1</span>
          <span className="bbtag-pal-pill">
            <span className="bbtag-swatch" style={{ background: palP1.swatch }} />
            {palP1.label}
          </span>
        </div>

        <div className="bbtag-showcase-wrap">
          <div className="bbtag-showcase-aura" style={{ background: palP1.swatch }} />
          <PixelPortrait
            characterId={p1}
            palette={p1Palette}
            facing={1}
            width={136}
            height={148}
            scale={1.65}
            showFloor={false}
          />
        </div>

        <div className="bbtag-nameplate is-p1">
          <div className="bbtag-nameplate-main font-arcade" style={{ color: specP1.primaryColor }}>
            {specP1.name}
          </div>
          <div className="bbtag-nameplate-sub font-pixel">
            [{specP1.qualityTag}] · {specP1.title}
          </div>
        </div>
      </section>

      {/* ==================== COLUNA CENTRAL: LOTES TEMÁTICOS ==================== */}
      <section className="bbtag-center-column">
        {/* Topo Central */}
        <header className="bbtag-center-top">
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

          <div className="bbtag-mode-crest font-arcade">
            {mode === 'horde' ? '∞ MODO HORDA' : '∞ FIGHT 1x1'}
          </div>

          {mode === 'fight' ? (
            <div className="bbtag-top-toggles">
              <button
                type="button"
                className={`arcane-mini-btn ${activeSlotCursor === 'p1' ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p1');
                }}
              >
                P1
              </button>
              <button
                type="button"
                className={`arcane-mini-btn ${activeSlotCursor === 'p2' ? 'is-selected' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p2');
                }}
              >
                {opponentType === 'p2' ? 'P2' : 'CPU'}
              </button>
              <button
                type="button"
                className="arcane-mini-btn"
                onClick={() => {
                  soundEngine.playUiClick();
                  setOpponentType((prev) => (prev === 'cpu' ? 'p2' : 'cpu'));
                }}
                title="Alternar adversário entre CPU e Jogador 2 local"
              >
                {opponentType === 'cpu' ? 'VS CPU' : 'VS P2'}
              </button>
            </div>
          ) : (
            <div className="bbtag-horde-pill font-arcade">3 FASES</div>
          )}
        </header>

        {/* Fileiras Horizontais de Lotes Temáticos (EXPANSION_PACKS) */}
        <div className="bbtag-pack-list">
          {EXPANSION_PACKS.map((pack) => {
            const hasActiveChar = pack.characterIds.includes(currentFocusChar);
            return (
              <div
                key={pack.id}
                className={`bbtag-pack-row ${hasActiveChar ? 'is-active-pack' : ''}`}
                style={{
                  borderColor: hasActiveChar ? pack.bannerAccent : '#4a3875',
                  background: hasActiveChar ? pack.rowTint : 'rgba(16, 11, 31, 0.88)',
                }}
              >
                {/* Banner Esquerdo do Lote */}
                <div
                  className="bbtag-pack-banner"
                  style={{
                    background: pack.bannerBg,
                    borderRightColor: pack.bannerAccent,
                  }}
                >
                  <span className="bbtag-pack-code font-arcade" style={{ color: pack.bannerAccent }}>
                    {pack.code}
                  </span>
                  <span className="bbtag-pack-title font-arcade">{pack.title}</span>
                  <span className="bbtag-pack-sub font-pixel">{pack.subtitle}</span>
                </div>

                {/* Grade de 5 Slots (Lutadores + Diamantes ◆ futuros) */}
                <div className="bbtag-slot-grid">
                  {Array.from({ length: pack.maxSlots }, (_, slotIdx) => {
                    const charId = pack.characterIds[slotIdx];
                    if (!charId) {
                      return (
                        <button
                          key={`${pack.id}-locked-${slotIdx}`}
                          type="button"
                          className="bbtag-portrait-slot is-locked"
                          onClick={() => handleLockedSlotClick(pack.code, pack.title, pack.visualDna)}
                          title={`${pack.code} · ${pack.title} — ${pack.biomeRule}`}
                        >
                          <span className="bbtag-diamond" style={{ color: pack.bannerAccent }}>
                            ◆
                          </span>
                        </button>
                      );
                    }

                    const charSpec = CHARACTERS_DB[charId];
                    const isP1Selected = p1 === charId;
                    const isP2Selected = mode === 'fight' && p2 === charId;
                    const previewPal: PaletteId = isP1Selected
                      ? p1Palette
                      : isP2Selected
                        ? p2Palette
                        : 'original';

                    return (
                      <button
                        key={`${pack.id}-${charId}`}
                        type="button"
                        className={`bbtag-portrait-slot is-unlocked ${isP1Selected ? 'is-p1' : ''} ${
                          isP2Selected ? 'is-p2' : ''
                        }`}
                        style={{
                          borderColor:
                            isP1Selected && isP2Selected
                              ? '#ffe45e'
                              : isP1Selected
                                ? '#ffd966'
                                : isP2Selected
                                  ? '#ff3b9a'
                                  : pack.bannerAccent,
                        }}
                        onClick={() => handlePickCharacter(charId, pack.title)}
                        title={charSpec.name}
                      >
                        <div className="bbtag-slot-sprite">
                          <PixelPortrait
                            characterId={charId}
                            palette={previewPal}
                            facing={1}
                            width={42}
                            height={38}
                            scale={0.44}
                            showFloor={false}
                          />
                        </div>
                        <span className="bbtag-slot-name font-arcade">
                          {charId === 'neon_crab' ? 'CRAB' : 'LAVA'}
                        </span>
                        {isP1Selected && <span className="bbtag-slot-badge is-p1">1P</span>}
                        {isP2Selected && (
                          <span className="bbtag-slot-badge is-p2">
                            {opponentType === 'p2' ? '2P' : 'CPU'}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Faixa de Telemetria / Status do Lote */}
        <div className="bbtag-status-ticker font-pixel">{statusNotice}</div>

        {/* Barra Inferior Estilo BBTAG: Color Select + Arena + Dificuldade + Lutar */}
        <footer className="bbtag-bottom-bar">
          <button
            type="button"
            className="bbtag-ctrl-btn"
            onClick={() => {
              soundEngine.playModeSwitch();
              setP1Palette((prev) => cyclePalette(prev));
            }}
            title="Trocar paleta de cor do P1"
          >
            <span className="bbtag-swatch" style={{ background: palP1.swatch }} />
            <span>COR 1P</span>
          </button>

          {mode === 'fight' && (
            <button
              type="button"
              className="bbtag-ctrl-btn"
              onClick={() => {
                soundEngine.playModeSwitch();
                setP2Palette((prev) => cyclePalette(prev));
              }}
              title="Trocar paleta de cor do P2/CPU"
            >
              <span className="bbtag-swatch" style={{ background: palP2.swatch }} />
              <span>COR 2P</span>
            </button>
          )}

          <button
            type="button"
            className="bbtag-ctrl-btn"
            onClick={() => {
              soundEngine.playUiClick();
              setDifficulty((prev) => cycleDifficulty(prev));
            }}
            title="Alterar dificuldade"
          >
            <span>DIF: {diffLabel}</span>
          </button>

          {mode === 'fight' && (
            <button
              type="button"
              className="bbtag-ctrl-btn"
              onClick={() => {
                soundEngine.playUiClick();
                setFightTheme((prev) => cycleArena(prev));
              }}
              title="Trocar arena da luta"
            >
              <span>{arenaLabel}</span>
            </button>
          )}

          <button
            type="button"
            className="arcane-bar-btn is-primary bbtag-fight-btn"
            onClick={() => {
              soundEngine.playUiConfirm();
              onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
            }}
          >
            ⚔ LUTAR!
          </button>
        </footer>
      </section>

      {/* ==================== COLUNA DIREITA: PALCO P2 OU DOSSIÊ HORDA ==================== */}
      {mode === 'fight' ? (
        <section
          className={`bbtag-side-panel is-p2 ${
            activeSlotCursor === 'p2' ? 'is-cursor-active' : ''
          }`}
          onClick={() => {
            if (activeSlotCursor !== 'p2') {
              soundEngine.playUiClick();
              setActiveSlotCursor('p2');
            }
          }}
        >
          <div className="bbtag-side-top is-right">
            <span className="bbtag-pal-pill">
              <span className="bbtag-swatch" style={{ background: palP2.swatch }} />
              {palP2.label}
            </span>
            <span className="bbtag-order-tag is-p2">
              2ND · {opponentType === 'p2' ? 'P2' : 'CPU'}
            </span>
          </div>

          <div className="bbtag-showcase-wrap">
            <div className="bbtag-showcase-aura" style={{ background: palP2.swatch }} />
            <PixelPortrait
              characterId={p2}
              palette={p2Palette}
              facing={-1}
              width={136}
              height={148}
              scale={1.65}
              showFloor={false}
            />
          </div>

          <div className="bbtag-nameplate is-p2">
            <div
              className="bbtag-nameplate-main font-arcade"
              style={{ color: specP2.primaryColor }}
            >
              {specP2.name}
            </div>
            <div className="bbtag-nameplate-sub font-pixel">
              [{specP2.qualityTag}] · {specP2.title}
            </div>
          </div>
        </section>
      ) : (
        <section className="bbtag-side-panel is-tactical">
          <div className="bbtag-side-top is-right">
            <span className="bbtag-order-tag is-horde">KIT TÁTICO</span>
          </div>

          <div className="bbtag-tactical-body">
            <div className="bbtag-stats-stack">
              {(
                [
                  ['ATK', specP1.statsDisplay.atk],
                  ['SPD', specP1.statsDisplay.spd],
                  ['RNG', specP1.statsDisplay.rng],
                  ['SPC', specP1.statsDisplay.spc],
                ] as const
              ).map(([label, val]) => (
                <div key={label} className="bbtag-stat-line">
                  <span className="font-arcade bbtag-stat-lbl">{label}</span>
                  <div className="stat-bar-track">
                    <div
                      className="stat-bar-fill"
                      style={{ width: `${val}%`, background: specP1.primaryColor }}
                    />
                  </div>
                  <span className="font-arcade bbtag-stat-val">{val}</span>
                </div>
              ))}
            </div>

            <div className="bbtag-skill-panel">
              <div className="skill-tabs">
                {specP1.specials.map((sp, i) => (
                  <button
                    key={sp.id}
                    type="button"
                    className={`skill-tab-btn ${activeSkillIdx === i ? 'active' : ''}`}
                    onClick={() => {
                      soundEngine.playUiClick();
                      setActiveSkillIdx(i as 0 | 1 | 2);
                    }}
                  >
                    [{sp.keyHint}]
                  </button>
                ))}
              </div>
              <div className="px-box-dark bbtag-skill-desc">
                <div
                  className="font-arcade"
                  style={{ fontSize: '7px', color: activeSkill.secondaryColor }}
                >
                  {activeSkill.name}
                </div>
                <div className="font-pixel" style={{ fontSize: '11px', color: '#ffd966' }}>
                  CD {activeSkill.cooldown.toFixed(1)}s · {activeSkill.shortLabel}
                </div>
                <p className="font-pixel" style={{ fontSize: '11px', color: '#ebe4ff', marginTop: '2px' }}>
                  {activeSkill.description}
                </p>
              </div>
            </div>
          </div>

          <div className="bbtag-nameplate is-horde">
            <div className="bbtag-nameplate-main font-arcade" style={{ color: '#ffd966' }}>
              HORDA ARCADE
            </div>
            <div className="bbtag-nameplate-sub font-pixel">3 BIOMAS · LOOT &amp; CHEFES</div>
          </div>
        </section>
      )}
    </div>
  );
};
