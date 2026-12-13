import React, { useEffect, useState } from 'react';
import type {
  ArenaTheme,
  CharacterId,
  DifficultyLevel,
  FightOpponentType,
  GameMode,
  PaletteId,
} from '../types/game';
import { CHARACTERS_DB, PLAYABLE_CHARACTERS } from '../data/charactersDb';
import { EXPANSION_PACKS, PALETTE_OPTIONS, getPaletteSpec } from '../data/expansionPacks';
import { PixelPortrait } from '../components/pixel-ui/PixelPortrait';
import {
  GothicGem,
  GothicPedestal,
  GothicPixelIcon,
  type GothicIconKind,
} from '../components/pixel-ui/GothicChrome';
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

const ARENA_LABELS: Array<{ id: ArenaTheme; label: string; bgPreview?: string }> = [
  { id: 'gothic_castle', label: 'CASTELO', bgPreview: './backgrounds/gothic_castle.jpg' },
  { id: 'gothic_jungle', label: 'SELVA', bgPreview: './backgrounds/gothic_jungle.jpg' },
  { id: 'gothic_oasis', label: 'OÁSIS', bgPreview: './backgrounds/gothic_oasis.jpg' },
  { id: 'crimson_citadel', label: 'CIDADELA' },
  { id: 'crystal_cavern', label: 'CRISTAIS' },
  { id: 'sunset_abyss', label: 'ABISMO' },
];

const DIFFICULTY_LABELS: Array<{ id: DifficultyLevel; label: string }> = [
  { id: 'normal', label: 'NORMAL' },
  { id: 'hard', label: 'DIFÍCIL' },
  { id: 'insane', label: 'INSANO' },
];

const STAT_SEGMENTS = 10;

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

function iconForSkill(vfxKind: string): GothicIconKind {
  if (vfxKind === 'crescent_wave' || vfxKind === 'eruption_wave') return 'wave';
  if (vfxKind === 'abyssal_slam' || vfxKind === 'obsidian_nova') return 'claw';
  return 'beam';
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
  const [activeSkillIdx, setActiveSkillIdx] = useState<0 | 1 | 2 | 3>(1);
  const [statusNotice, setStatusNotice] = useState<string>(
    'ESCOLHA SEU LUTADOR · [ENTER] CONFIRMAR · [TAB] ALEATÓRIO'
  );

  const specP1 = CHARACTERS_DB[p1];
  const specP2 = CHARACTERS_DB[p2];
  const palP1 = getPaletteSpec(p1Palette);
  const palP2 = getPaletteSpec(p2Palette);

  const focusIsP2 = mode === 'fight' && activeSlotCursor === 'p2';
  const focusCharId: CharacterId = focusIsP2 ? p2 : p1;
  const focusSpec = focusIsP2 ? specP2 : specP1;
  const focusPal = focusIsP2 ? palP2 : palP1;

  const diffLabel = DIFFICULTY_LABELS.find((d) => d.id === difficulty)?.label ?? 'NORMAL';
  const arenaEntry = ARENA_LABELS.find((a) => a.id === fightTheme) ?? ARENA_LABELS[0];
  const backdropSrc =
    mode === 'fight' && arenaEntry.bgPreview
      ? arenaEntry.bgPreview
      : './backgrounds/gothic_castle.jpg';

  const handlePickCharacter = (charId: CharacterId, packTitle: string) => {
    soundEngine.playModeSwitch();
    const picked = CHARACTERS_DB[charId];
    if (mode === 'fight' && activeSlotCursor === 'p2') {
      setP2(charId);
      setStatusNotice(`P2 · ${picked.name} (${packTitle})`);
    } else {
      setP1(charId);
      setStatusNotice(`P1 · ${picked.name} (${packTitle})`);
    }
  };

  const handleRandomPick = () => {
    if (PLAYABLE_CHARACTERS.length === 0) return;
    soundEngine.playModeSwitch();
    const choices = PLAYABLE_CHARACTERS.filter((c) => c.id !== focusCharId);
    const pool = choices.length > 0 ? choices : PLAYABLE_CHARACTERS;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (focusIsP2) {
      setP2(picked.id);
      setStatusNotice(`ALEATÓRIO P2 · ${picked.name}`);
    } else {
      setP1(picked.id);
      setStatusNotice(`ALEATÓRIO P1 · ${picked.name}`);
    }
  };

  const handleLockedSlotClick = (packCode: string, packTitle: string, visualDna: string) => {
    soundEngine.playUiClick();
    setStatusNotice(`🔒 ${packCode} · ${packTitle} — ${visualDna}`);
  };

  // Navegação completa por teclado (game-ui-ux-designer + better-interface)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        soundEngine.playUiClick();
        onBack();
      } else if (e.code === 'Enter') {
        e.preventDefault();
        soundEngine.playUiConfirm();
        onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
      } else if (e.code === 'Tab') {
        e.preventDefault();
        handleRandomPick();
      } else if (e.code === 'ArrowRight' || e.code === 'ArrowLeft') {
        e.preventDefault();
        const delta = e.code === 'ArrowRight' ? 1 : -1;
        const idx = PLAYABLE_CHARACTERS.findIndex((c) => c.id === focusCharId);
        const next =
          PLAYABLE_CHARACTERS[
            (idx + delta + PLAYABLE_CHARACTERS.length) % PLAYABLE_CHARACTERS.length
          ];
        if (next) {
          soundEngine.playModeSwitch();
          if (focusIsP2) setP2(next.id);
          else setP1(next.id);
          setStatusNotice(`${focusIsP2 ? 'P2' : 'P1'} · ${next.name}`);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme, focusCharId, focusIsP2]);

  const hpStatPct = Math.min(100, Math.round((focusSpec.baseHp / 1150) * 100));
  const statRows: Array<{
    key: string;
    icon: GothicIconKind;
    val: number;
    tone: string;
  }> = [
    { key: 'HP', icon: 'heart', val: hpStatPct, tone: 'is-hp' },
    { key: 'ATK', icon: 'sword', val: focusSpec.statsDisplay.atk, tone: 'is-atk' },
    { key: 'SPD', icon: 'boot', val: focusSpec.statsDisplay.spd, tone: 'is-spd' },
    { key: 'RNG', icon: 'shield', val: focusSpec.statsDisplay.rng, tone: 'is-rng' },
    { key: 'SPC', icon: 'crystal', val: focusSpec.statsDisplay.spc, tone: 'is-spc' },
  ];

  const activeSkillInfo =
    activeSkillIdx === 0
      ? {
          title: 'COMBO & SOCÃO [J / SEGURE]',
          meta: `DANO ${focusSpec.attackDamage} · SUPER-ARMOR NA CARGA`,
          desc: focusSpec.lore ?? focusSpec.title,
        }
      : {
          title: `${focusSpec.specials[activeSkillIdx - 1].name} [${focusSpec.specials[activeSkillIdx - 1].keyHint}]`,
          meta: `CD ${focusSpec.specials[activeSkillIdx - 1].cooldown.toFixed(1)}s · ${focusSpec.specials[activeSkillIdx - 1].shortLabel}`,
          desc: focusSpec.specials[activeSkillIdx - 1].description,
        };

  return (
    <div
      className="goth-select-screen"
      style={{ backgroundImage: `url(${backdropSrc})` }}
    >
      <div className="goth-select-scrim" aria-hidden="true" />

      {/* ==================== TOPO ORNAMENTADO (Ref. 1000724133.png) ==================== */}
      <header className="goth-select-header">
        <button
          type="button"
          className={`goth-header-wing is-left ${!focusIsP2 ? 'is-focused' : ''}`}
          onClick={() => {
            if (mode === 'fight') {
              soundEngine.playUiClick();
              setActiveSlotCursor('p1');
            }
          }}
        >
          <span className="goth-wing-tag is-p1">P1</span>
          <span className="goth-wing-text font-arcade">
            {mode === 'fight' ? 'SELECIONAR P1' : 'SEU LUTADOR'}
          </span>
        </button>

        <div className="goth-header-crest">
          <div className="goth-crest-main">
            <GothicGem color="amethyst" size={11} />
            <h1 className="goth-crest-title font-arcade">CHARACTER SELECT</h1>
            <GothicGem color="amethyst" size={11} />
          </div>
          <div className="goth-crest-badge font-arcade tabular-nums">
            {mode === 'horde'
              ? `[HORDA · ${PLAYABLE_CHARACTERS.length} LENDAS]`
              : `[1x1 · ${opponentType === 'p2' ? 'VS P2' : 'VS CPU'}]`}
          </div>
        </div>

        <div className="goth-header-wing is-right">
          {mode === 'fight' ? (
            <>
              <button
                type="button"
                className={`goth-mini-pill ${focusIsP2 ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p2');
                }}
              >
                {opponentType === 'p2' ? 'P2' : 'CPU'}
              </button>
              <button
                type="button"
                className="goth-mini-pill"
                onClick={() => {
                  soundEngine.playUiClick();
                  setOpponentType((prev) => (prev === 'cpu' ? 'p2' : 'cpu'));
                }}
                title="Alternar oponente entre CPU e P2 Local"
              >
                {opponentType === 'cpu' ? 'VS CPU' : 'VS P2'}
              </button>
            </>
          ) : (
            <span className="goth-wing-text font-arcade">3 BIOMAS · 3 FASES</span>
          )}
        </div>
      </header>

      {/* ==================== CORPO 3 COLUNAS: DOSSIÊ | PEDESTAL | LOTES ==================== */}
      <div className="goth-select-body">
        {/* COLUNA ESQUERDA: DOSSIÊ GÓTICO-OURO (Ref. VEXIS // VOID KNIGHT) */}
        <section className="goth-window goth-dossier-card" aria-label="Status do Lutador">
          <div className="goth-corner-gem is-tl" aria-hidden="true"><GothicGem size={9} /></div>
          <div className="goth-corner-gem is-tr" aria-hidden="true"><GothicGem size={9} /></div>
          <div className="goth-corner-gem is-bl" aria-hidden="true"><GothicGem size={9} /></div>
          <div className="goth-corner-gem is-br" aria-hidden="true"><GothicGem size={9} /></div>

          <div className="goth-dossier-head">
            <div className="goth-dossier-id">
              <div
                className="goth-dossier-name font-arcade"
                style={{ color: focusSpec.primaryColor }}
              >
                {focusSpec.name}
              </div>
              <div className="goth-dossier-sub font-pixel">
                // {focusSpec.title}
              </div>
            </div>
            <div className="goth-emblem-crest" title={focusSpec.qualityTag}>
              <GothicPixelIcon kind="crystal" size={18} />
            </div>
          </div>

          <div className="goth-stat-list">
            {statRows.map((row) => {
              const lit = Math.round((row.val / 100) * STAT_SEGMENTS);
              return (
                <div key={row.key} className="goth-stat-row">
                  <GothicPixelIcon kind={row.icon} size={11} />
                  <span className="goth-stat-lbl font-arcade">{row.key}</span>
                  <div className="goth-stat-segs" aria-label={`${row.key} ${row.val}`}>
                    {Array.from({ length: STAT_SEGMENTS }).map((_, i) => (
                      <span
                        key={i}
                        className={`goth-stat-cell ${i < lit ? row.tone : 'is-off'}`}
                      />
                    ))}
                  </div>
                  <span className="goth-stat-num font-arcade tabular-nums">{row.val}</span>
                </div>
              );
            })}
          </div>

          {/* 4 Módulos de Habilidade Quadrados (Ref. 1000724133.png) */}
          <div className="goth-skill-squares" role="tablist" aria-label="Habilidades do lutador">
            <button
              type="button"
              role="tab"
              aria-selected={activeSkillIdx === 0}
              className={`goth-skill-sq ${activeSkillIdx === 0 ? 'is-selected' : ''}`}
              onClick={() => {
                soundEngine.playUiClick();
                setActiveSkillIdx(0);
              }}
              title="Ataque Básico & Golpe Carregado"
            >
              <GothicPixelIcon kind="sword" size={14} />
              <span className="goth-sq-key font-arcade">J</span>
            </button>
            {focusSpec.specials.map((sp, i) => {
              const tabIndex = (i + 1) as 1 | 2 | 3;
              return (
                <button
                  key={sp.id}
                  type="button"
                  role="tab"
                  aria-selected={activeSkillIdx === tabIndex}
                  className={`goth-skill-sq ${activeSkillIdx === tabIndex ? 'is-selected' : ''}`}
                  onClick={() => {
                    soundEngine.playUiClick();
                    setActiveSkillIdx(tabIndex);
                  }}
                  title={sp.name}
                >
                  <GothicPixelIcon kind={iconForSkill(sp.vfxKind)} size={14} />
                  <span className="goth-sq-key font-arcade">{sp.keyHint}</span>
                </button>
              );
            })}
          </div>

          {/* Caixa de Lore / Descrição da Skill */}
          <div className="goth-lore-box">
            <div className="goth-lore-title font-arcade">{activeSkillInfo.title}</div>
            <div className="goth-lore-meta font-pixel">{activeSkillInfo.meta}</div>
            <p className="goth-lore-desc font-pixel">{activeSkillInfo.desc}</p>
          </div>
        </section>

        {/* COLUNA CENTRAL: PALCO DO PEDESTAL CYBER-GÓTICO AO VIVO */}
        <section className="goth-pedestal-stage" aria-label="Prévia do Lutador">
          {mode === 'fight' ? (
            <div className="goth-versus-stage">
              <div
                className={`goth-fighter-stand ${activeSlotCursor === 'p1' ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p1');
                }}
              >
                <span className="goth-stand-badge is-p1 font-arcade">
                  1P · {palP1.label}
                </span>
                <div className="goth-stand-sprite">
                  <PixelPortrait
                    characterId={p1}
                    palette={p1Palette}
                    facing={1}
                    width={116}
                    height={122}
                    scale={1.25}
                    showFloor={false}
                  />
                </div>
                <GothicPedestal accentColor={specP1.primaryColor} active={activeSlotCursor === 'p1'} />
              </div>

              <div className="goth-vs-emblem font-arcade" aria-hidden="true">VS</div>

              <div
                className={`goth-fighter-stand ${activeSlotCursor === 'p2' ? 'is-active' : ''}`}
                onClick={() => {
                  soundEngine.playUiClick();
                  setActiveSlotCursor('p2');
                }}
              >
                <span className="goth-stand-badge is-p2 font-arcade">
                  {opponentType === 'p2' ? '2P' : 'CPU'} · {palP2.label}
                </span>
                <div className="goth-stand-sprite">
                  <PixelPortrait
                    characterId={p2}
                    palette={p2Palette}
                    facing={-1}
                    width={116}
                    height={122}
                    scale={1.25}
                    showFloor={false}
                  />
                </div>
                <GothicPedestal accentColor={specP2.primaryColor} active={activeSlotCursor === 'p2'} />
              </div>
            </div>
          ) : (
            <div className="goth-solo-stage">
              <span className="goth-stand-badge is-p1 font-arcade">
                <span className="bbtag-swatch" style={{ background: focusPal.swatch }} />
                {focusSpec.qualityTag} · {focusPal.label}
              </span>
              <div className="goth-solo-sprite">
                <PixelPortrait
                  characterId={p1}
                  palette={p1Palette}
                  facing={1}
                  width={156}
                  height={156}
                  scale={1.68}
                  showFloor={false}
                />
              </div>
              <GothicPedestal accentColor={focusSpec.primaryColor} active />
            </div>
          )}

          <div className="goth-press-confirm font-arcade">
            PRESS [CONFIRM] · {mode === 'fight' ? `ARENA: ${arenaEntry.label}` : 'MODO HORDA'}
          </div>
        </section>

        {/* COLUNA DIREITA: GRADE DE LOTES TEMÁTICOS COM MOLDURAS OURO/AMETISTA */}
        <section className="goth-roster-column" aria-label="Grade de Personagens por Lotes">
          <div className="goth-pack-stack">
            {EXPANSION_PACKS.map((pack) => {
              const hasActiveChar = pack.characterIds.includes(focusCharId);
              return (
                <div
                  key={pack.id}
                  className={`goth-pack-group ${hasActiveChar ? 'is-active-pack' : ''}`}
                >
                  <div className="goth-pack-strip">
                    <span className="goth-pack-code font-arcade" style={{ color: pack.bannerAccent }}>
                      {pack.code}
                    </span>
                    <span className="goth-pack-name font-arcade">{pack.title}</span>
                    <span className="goth-pack-tag font-pixel">{pack.subtitle}</span>
                  </div>

                  <div className="goth-slot-row">
                    {Array.from({ length: pack.maxSlots }, (_, slotIdx) => {
                      const charId = pack.characterIds[slotIdx];
                      if (!charId) {
                        return (
                          <button
                            key={`${pack.id}-locked-${slotIdx}`}
                            type="button"
                            className="goth-roster-slot is-locked"
                            onClick={() =>
                              handleLockedSlotClick(pack.code, pack.title, pack.visualDna)
                            }
                            aria-label={`Slot bloqueado ${pack.code} ${pack.title}`}
                            title={`${pack.code} · ${pack.title} — ${pack.biomeRule}`}
                          >
                            <GothicPixelIcon kind="lock" size={14} />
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
                          className={`goth-roster-slot is-unlocked ${isP1Selected ? 'is-p1' : ''} ${
                            isP2Selected ? 'is-p2' : ''
                          }`}
                          onClick={() => handlePickCharacter(charId, pack.title)}
                          aria-label={`Selecionar ${charSpec.name}`}
                          title={charSpec.name}
                        >
                          <div className="goth-slot-portrait">
                            <PixelPortrait
                              characterId={charId}
                              palette={previewPal}
                              facing={1}
                              width={42}
                              height={40}
                              scale={0.44}
                              showFloor={false}
                            />
                          </div>
                          <span className="goth-slot-label font-arcade">
                            {charSpec.shortCode}
                          </span>
                          {isP1Selected && <span className="goth-slot-pill is-p1">P1</span>}
                          {isP2Selected && (
                            <span className="goth-slot-pill is-p2">
                              {opponentType === 'p2' ? 'P2' : 'CPU'}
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

          <div className="goth-status-ticker font-pixel" role="status">
            {statusNotice}
          </div>
        </section>
      </div>

      {/* ==================== RODAPÉ DE CONTROLES (Ref. 1000724133.png) ==================== */}
      <footer className="goth-select-footer">
        <div className="goth-footer-left">
          <button
            type="button"
            className="goth-footer-btn"
            onClick={() => {
              soundEngine.playUiClick();
              onBack();
            }}
          >
            <span>BACK</span>
            <kbd className="goth-kbd">ESC</kbd>
          </button>

          <button
            type="button"
            className="goth-footer-btn"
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
              className="goth-footer-btn"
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
            className="goth-footer-btn"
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
              className="goth-footer-btn is-arena"
              onClick={() => {
                soundEngine.playUiClick();
                setFightTheme((prev) => cycleArena(prev));
              }}
              title="Trocar arena da luta"
            >
              <span>ARENA: {arenaEntry.label}</span>
            </button>
          )}

          <button
            type="button"
            className="goth-footer-btn"
            onClick={handleRandomPick}
            title="Escolher lutador aleatório"
          >
            <GothicPixelIcon kind="dice" size={12} />
            <span>RANDOM</span>
            <kbd className="goth-kbd">TAB</kbd>
          </button>
        </div>

        <button
          type="button"
          className="goth-btn is-confirm-gold goth-confirm-cta"
          onClick={() => {
            soundEngine.playUiConfirm();
            onStart(p1, p2, p1Palette, p2Palette, opponentType, difficulty, fightTheme);
          }}
        >
          <GothicPixelIcon kind="sword" size={13} />
          <span>CONFIRM</span>
          <kbd className="goth-kbd is-gold">ENTER</kbd>
        </button>
      </footer>
    </div>
  );
};
