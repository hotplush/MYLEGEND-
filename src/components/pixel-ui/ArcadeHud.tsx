import React, { useEffect, useRef, useState } from 'react';
import type {
  CombatSnapshot,
  ControlSettings,
  HordeUpgradeId,
  InputDeviceType,
  PaletteId,
} from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { inputManager } from '../../engine/inputManager';
import { GothicCombatHudPlate } from './PixelStatusBars';
import {
  GothicBannerCrest,
  GothicGem,
  GothicPanel,
  GothicPixelIcon,
} from './GothicChrome';
import { getTouchScaleMultiplier } from './SettingsModal';
import { soundEngine } from '../../audio/soundEngine';

const CARD_ART_SRC: Record<HordeUpgradeId, string> = {
  power_surge: './ui/cards/card_power_surge.png',
  swift_flow: './ui/cards/card_swift_flow.png',
  vital_heart: './ui/cards/card_vital_heart.png',
};

const CombatBannerVisual: React.FC<{
  imgSrc?: string;
  title: string;
  subtitle?: string;
  size?: 'hero' | 'header';
}> = ({ imgSrc, title, subtitle, size = 'hero' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imgSrc]);

  if (!imgSrc || imgFailed) {
    return <GothicBannerCrest title={title} subtitle={subtitle} size={size} />;
  }

  return (
    <div className={`gm-combat-banner-img-wrap is-${size}`}>
      <img
        src={imgSrc}
        alt={title}
        className="gm-combat-banner-img"
        onError={() => setImgFailed(true)}
      />
      {subtitle && <div className="gm-combat-banner-sub font-arcade">{subtitle}</div>}
    </div>
  );
};

interface ArcadeHudProps {
  snapshot: CombatSnapshot;
  p1Palette?: PaletteId;
  p2Palette?: PaletteId;
  activeDevice: InputDeviceType;
  controlSettings: ControlSettings;
  isPaused: boolean;
  tutorialStepIndex?: number | null;
  onAdvanceTutorial?: () => void;
  onDismissTutorial?: () => void;
  onTogglePause: () => void;
  onMoveP1: (dir: number) => void;
  onActionP1: (
    action: 'jump' | 'attack' | 'dash' | 'throw' | 'special1' | 'special2' | 'special3'
  ) => void;
  onAttackHoldP1: (held: boolean) => void;
  onBlockHoldP1: (held: boolean) => void;
  onChooseUpgrade: (id: HordeUpgradeId) => void;
  onTrainingResetCd?: () => void;
  onTrainingToggleDummy?: () => void;
  onTrainingSpawnCrystal?: () => void;
  onCycleTrainingFighter?: () => void;
}

export const ArcadeHud: React.FC<ArcadeHudProps> = ({
  snapshot,
  p1Palette = 'original',
  p2Palette = 'original',
  activeDevice,
  controlSettings,
  isPaused,
  tutorialStepIndex = null,
  onAdvanceTutorial,
  onDismissTutorial,
  onTogglePause,
  onMoveP1,
  onActionP1,
  onAttackHoldP1,
  onBlockHoldP1,
  onChooseUpgrade,
  onTrainingResetCd,
  onTrainingToggleDummy,
  onTrainingSpawnCrystal,
  onCycleTrainingFighter,
}) => {
  const p1Spec = CHARACTERS_DB[snapshot.p1.characterId];
  const p1Critical = snapshot.p1.hp > 0 && snapshot.p1.hp <= snapshot.p1.maxHp * 0.28;
  const chargePct = Math.round(snapshot.p1.chargeRatio * 100);
  const chargeMax = snapshot.p1.chargeRatio >= 0.99;
  const isDuel = snapshot.mode === 'fight' || snapshot.mode === 'arcade';
  const isWave = snapshot.mode === 'horde' || snapshot.mode === 'boss_rush';

  const hints = inputManager.getHints(activeDevice);
  const spHints: [string, string, string] = [hints.sp1, hints.sp2, hints.sp3];

  const tutorialSteps = [
    {
      title: '1/4 · COMBO & DASH CANCEL',
      body: `Acerte 3x [${hints.attack}] e cancele no meio com [${hints.dash}]!`,
    },
    {
      title: '2/4 · GOLPE CARREGADO (SUPER ARMOR)',
      body: `Segure [${hints.attack}] até brilhar dourado e solte para quebrar guarda!`,
    },
    {
      title: '3/4 · PARRY CIANO PERFEITO',
      body: `Aperte [${hints.block}] no momento exato do impacto (+15 Guarda & Stun)!`,
    },
    {
      title: '4/4 · AGARRÃO & ESPECIAIS',
      body: `Quebre defesa com [${hints.throwKey}] de perto ou use [${hints.sp1} / ${hints.sp2} / ${hints.sp3}]!`,
    },
  ];
  const activeTutorialStep =
    tutorialStepIndex !== null && tutorialStepIndex >= 0 && tutorialStepIndex < tutorialSteps.length
      ? tutorialSteps[tutorialStepIndex]
      : null;

  const [slideDir, setSlideDir] = useState<-1 | 0 | 1>(0);
  const [joyKnob, setJoyKnob] = useState<{ x: number; y: number; active: boolean; upHot: boolean }>({
    x: 0,
    y: 0,
    active: false,
    upHot: false,
  });
  const joyDirRef = useRef<-1 | 0 | 1>(0);
  const joyJumpLatchedRef = useRef<boolean>(false);
  const joyPointerIdRef = useRef<number | null>(null);

  const handlePillPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width);
    const nextDir: -1 | 0 | 1 = relX < 0.42 ? -1 : relX > 0.58 ? 1 : 0;
    if (nextDir !== slideDir) {
      setSlideDir(nextDir);
      onMoveP1(nextDir);
    }
  };

  const releasePillPointer = () => {
    if (slideDir !== 0) {
      setSlideDir(0);
      onMoveP1(0);
    }
  };

  const updateJoystickFromEvent = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = Math.max(18, Math.min(rect.width, rect.height) * 0.36);

    const rawDx = e.clientX - cx;
    const rawDy = e.clientY - cy;
    const dist = Math.hypot(rawDx, rawDy);
    const clampedDist = Math.min(dist, maxR);
    const angle = Math.atan2(rawDy, rawDx);
    const clampedX = dist > 0.001 ? Math.cos(angle) * clampedDist : 0;
    const clampedY = dist > 0.001 ? Math.sin(angle) * clampedDist : 0;

    const normX = clampedX / maxR;
    const normY = clampedY / maxR;
    const dz = Math.max(0.14, Math.min(0.45, controlSettings.gamepadDeadzone ?? 0.22));

    const nextDir: -1 | 0 | 1 = normX < -dz ? -1 : normX > dz ? 1 : 0;
    if (nextDir !== joyDirRef.current) {
      joyDirRef.current = nextDir;
      setSlideDir(nextDir);
      onMoveP1(nextDir);
    }

    const upThreshold = -0.52;
    const upRelease = -0.28;
    const pushingUp = controlSettings.joystickUpJump && normY <= upThreshold;
    if (pushingUp && !joyJumpLatchedRef.current) {
      joyJumpLatchedRef.current = true;
      onActionP1('jump');
    } else if (normY > upRelease) {
      joyJumpLatchedRef.current = false;
    }

    setJoyKnob({
      x: clampedX,
      y: clampedY,
      active: true,
      upHot: pushingUp,
    });
  };

  const releaseJoystick = () => {
    joyPointerIdRef.current = null;
    joyJumpLatchedRef.current = false;
    if (joyDirRef.current !== 0) {
      joyDirRef.current = 0;
      setSlideDir(0);
      onMoveP1(0);
    }
    setJoyKnob({ x: 0, y: 0, active: false, upHot: false });
  };

  const spIcons: Array<'beam' | 'wave' | 'claw'> = [
    p1Spec.specials[0].vfxKind === 'crescent_wave' || p1Spec.specials[0].vfxKind === 'eruption_wave'
      ? 'wave'
      : p1Spec.specials[0].vfxKind === 'abyssal_slam' || p1Spec.specials[0].vfxKind === 'obsidian_nova'
        ? 'claw'
        : 'beam',
    p1Spec.specials[1].vfxKind === 'crescent_wave' || p1Spec.specials[1].vfxKind === 'eruption_wave'
      ? 'wave'
      : p1Spec.specials[1].vfxKind === 'abyssal_slam' || p1Spec.specials[1].vfxKind === 'obsidian_nova'
        ? 'claw'
        : 'beam',
    p1Spec.specials[2].vfxKind === 'crescent_wave' || p1Spec.specials[2].vfxKind === 'eruption_wave'
      ? 'wave'
      : p1Spec.specials[2].vfxKind === 'abyssal_slam' || p1Spec.specials[2].vfxKind === 'obsidian_nova'
        ? 'claw'
        : 'beam',
  ];

  const showTouchControls =
    controlSettings.touchVisibility === 'show'
      ? true
      : controlSettings.touchVisibility === 'hide'
        ? false
        : activeDevice === 'touch';

  const upgradeActive = snapshot.mode === 'horde' && snapshot.horde.pendingUpgrade && !isPaused;
  const upgradeCount = snapshot.horde.upgradeChoices.length;
  const [upgradeFocusIdx, setUpgradeFocusIdx] = useState(0);
  const upgradeFocusRef = useRef(0);
  upgradeFocusRef.current = upgradeFocusIdx;
  const upgradeChoicesRef = useRef(snapshot.horde.upgradeChoices);
  upgradeChoicesRef.current = snapshot.horde.upgradeChoices;
  const onChooseUpgradeRef = useRef(onChooseUpgrade);
  onChooseUpgradeRef.current = onChooseUpgrade;

  useEffect(() => {
    if (!upgradeActive) {
      setUpgradeFocusIdx(0);
      return;
    }

    const moveFocus = (delta: number) => {
      const len = upgradeChoicesRef.current.length;
      if (len === 0) return;
      soundEngine.playUiClick();
      setUpgradeFocusIdx((prev) => (prev + delta + len) % len);
    };

    const confirmIdx = (idx: number) => {
      const choices = upgradeChoicesRef.current;
      const target = choices[idx] ?? choices[0];
      if (!target) return;
      soundEngine.playUiConfirm();
      onChooseUpgradeRef.current(target.id);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        moveFocus(-1);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        moveFocus(1);
      } else if (e.code === 'Digit1' && upgradeChoicesRef.current[0]) {
        e.preventDefault();
        confirmIdx(0);
      } else if (e.code === 'Digit2' && upgradeChoicesRef.current[1]) {
        e.preventDefault();
        confirmIdx(1);
      } else if (e.code === 'Digit3' && upgradeChoicesRef.current[2]) {
        e.preventDefault();
        confirmIdx(2);
      } else if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        confirmIdx(upgradeFocusRef.current);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    const unsubGamepad = inputManager.subscribeMenuGamepad((action) => {
      if (action === 'left') moveFocus(-1);
      else if (action === 'right') moveFocus(1);
      else if (action === 'confirm') confirmIdx(upgradeFocusRef.current);
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubGamepad();
    };
  }, [upgradeActive, upgradeCount]);
  const touchScaleMult = getTouchScaleMultiplier(controlSettings.touchScale);
  const useJoystick = controlSettings.moveControlMode !== 'pill';
  const effectiveJumpPlacement =
    controlSettings.jumpButtonPlacement === 'off' && (!useJoystick || !controlSettings.joystickUpJump)
      ? 'left'
      : controlSettings.jumpButtonPlacement;
  const showLeftJump = effectiveJumpPlacement === 'left' || effectiveJumpPlacement === 'both';
  const showRightJump = effectiveJumpPlacement === 'right' || effectiveJumpPlacement === 'both';

  const mins = String(Math.floor(snapshot.matchSeconds / 60)).padStart(2, '0');
  const secs = String(Math.floor(snapshot.matchSeconds % 60)).padStart(2, '0');
  const dashPct = Math.min(
    100,
    (snapshot.p1.dashCd / Math.max(0.01, snapshot.p1.dashMaxCd)) * 100
  );

  const fightBannerImgSrc =
    snapshot.fight && snapshot.fight.bannerTitle
      ? snapshot.fight.perfectRound || snapshot.fight.bannerTitle.includes('PERFECT')
        ? './ui/banners/banner_perfect.png'
        : snapshot.fight.bannerTitle.includes('FIGHT')
          ? './ui/banners/banner_fight.png'
          : snapshot.fight.phase === 'round_ko' && !snapshot.fight.bannerTitle.includes('DOUBLE')
            ? './ui/banners/banner_ko.png'
            : undefined
      : undefined;

  return (
    <div className="hud-layer">
      {/* Alerta diegético de HP Crítico nas bordas (Tier 1 Survival) */}
      {p1Critical && !snapshot.outcome && (
        <div className="hud-critical-vignette" aria-hidden="true" />
      )}

      {/* TOP BAR: Placas Esculpidas Gothic-Futuristic (Retrato Chifrado + Guarda + Gemas de Round + Barras) */}
      <div className="hud-top">
        <div className="hud-meter-block">
          <GothicCombatHudPlate
            characterId={snapshot.p1.characterId}
            palette={p1Palette}
            label={snapshot.p1.name}
            hp={snapshot.p1.hp}
            trailHp={snapshot.p1.trailHp}
            maxHp={snapshot.p1.maxHp}
            energy={snapshot.p1.energy}
            maxEnergy={snapshot.p1.maxEnergy}
            guardGauge={snapshot.p1.guardGauge}
            guardMax={snapshot.p1.guardMax}
            guardCrushed={snapshot.p1.guardCrushed}
            roundWins={snapshot.fight?.p1Wins ?? 0}
            roundsToWin={isDuel ? 2 : 0}
            overdriveReady={snapshot.p1.overdriveReady}
          />
          {snapshot.p1.comboCount > 1 && (
            <div className="hud-combo-badge font-arcade tabular-nums">
              <GothicGem color="amethyst" size={12} />
              <span className="combo-rank">{snapshot.p1.comboRank}</span>
              <span>{snapshot.p1.comboCount} HITS</span>
            </div>
          )}
        </div>

        {/* Center Gothic Crest Plaque + Instant Pause */}
        <div className="hud-center-box">
          <div className="hud-center-gem" aria-hidden="true">
            <GothicGem color="gold" size={12} />
          </div>
          {isWave ? (
            <>
              <div className="hud-center-title tabular-nums">
                {snapshot.mode === 'boss_rush' ? 'BOSS' : 'F'}
                {snapshot.horde.stageIndex + 1}/{snapshot.horde.totalStages} · O
                {snapshot.horde.waveIndex + 1}/{snapshot.horde.totalWaves}
              </div>
              <div className="hud-center-num tabular-nums">
                KO:{String(snapshot.horde.kills).padStart(2, '0')} · {snapshot.p1.score}
              </div>
            </>
          ) : snapshot.mode === 'training' ? (
            <>
              <div className="hud-center-title">TEST_ARENA</div>
              <div className="hud-center-num tabular-nums">
                HIT:{snapshot.training?.lastHitDamage ?? 0} · COMBO:
                {snapshot.training?.comboDamage ?? 0}
              </div>
            </>
          ) : (
            <>
              <div className="hud-center-title tabular-nums">
                ROUND {snapshot.fight?.roundNumber ?? 1} ·{' '}
                {snapshot.mode === 'arcade'
                  ? 'ARCADE'
                  : snapshot.opponentType === 'p2'
                    ? '2P'
                    : 'CPU'}
              </div>
              <div className="hud-center-num tabular-nums">
                {mins}:{secs}
              </div>
            </>
          )}
          <div className="hud-mini-actions">
            <button
              type="button"
              className="hud-tiny-btn is-pause"
              onClick={() => {
                soundEngine.playUiClick();
                onTogglePause();
              }}
            >
              {isPaused ? '▶ PLAY' : 'II PAUSE'}
            </button>
          </div>
        </div>

        {/* P2 Symmetrical Sculpted Plate (Fight / Arcade / Training) OR Horde Stage Plaque */}
        {(isDuel || snapshot.mode === 'training') && snapshot.p2 ? (
          <div className="hud-meter-block">
            <GothicCombatHudPlate
              characterId={snapshot.p2.characterId}
              palette={p2Palette}
              label={snapshot.mode === 'training' ? 'BONECO (∞)' : snapshot.p2.name}
              hp={snapshot.p2.hp}
              trailHp={snapshot.p2.trailHp}
              maxHp={snapshot.p2.maxHp}
              energy={snapshot.p2.energy}
              maxEnergy={snapshot.p2.maxEnergy}
              guardGauge={snapshot.p2.guardGauge}
              guardMax={snapshot.p2.guardMax}
              guardCrushed={snapshot.p2.guardCrushed}
              roundWins={snapshot.fight?.p2Wins ?? 0}
              roundsToWin={isDuel ? 2 : 0}
              overdriveReady={snapshot.p2.energy >= snapshot.p2.maxEnergy}
              reversed
            />
          </div>
        ) : (
          <div className="hud-horde-stage-card">
            <div className="font-arcade hud-horde-stage-name">{snapshot.horde.stageName}</div>
            <div className="font-arcade hud-horde-stage-rem tabular-nums">
              RESTANTES: {snapshot.horde.remainingEnemies}
            </div>
          </div>
        )}
      </div>

      {/* MICRO-TUTORIAL CONTEXTUAL COMPACTO (Primeira Partida ou Guia de Combate no Pause) */}
      {activeTutorialStep && !isPaused && !snapshot.outcome && !snapshot.horde.pendingUpgrade && (
        <div className="hud-tutorial-toast" role="status" aria-live="polite">
          <div className="hud-tutorial-copy">
            <div className="hud-tutorial-head">
              <GothicGem color="gold" size={10} />
              <span className="font-arcade hud-tutorial-title">{activeTutorialStep.title}</span>
              <span className="hud-tutorial-dots" aria-hidden="true">
                {tutorialSteps.map((_, idx) => (
                  <span
                    key={idx}
                    className={`hud-tut-dot ${
                      tutorialStepIndex !== null && idx < tutorialStepIndex
                        ? 'is-done'
                        : idx === tutorialStepIndex
                          ? 'is-now'
                          : ''
                    }`}
                  />
                ))}
              </span>
            </div>
            <div className="font-pixel hud-tutorial-body">{activeTutorialStep.body}</div>
          </div>
          <div className="hud-tutorial-actions">
            <button
              type="button"
              className="hud-tiny-btn is-tut-next"
              onClick={() => {
                soundEngine.playUiClick();
                onAdvanceTutorial?.();
              }}
            >
              {tutorialStepIndex === tutorialSteps.length - 1 ? 'OK ✓' : 'PRÓX ▶'}
            </button>
            <button
              type="button"
              className="hud-tiny-btn is-tut-skip"
              onClick={() => {
                soundEngine.playUiClick();
                onDismissTutorial?.();
              }}
            >
              PULAR ✕
            </button>
          </div>
        </div>
      )}

      {/* BARRA SANDBOX DE TREINO RÁPIDO (TEST_ARENA) */}
      {snapshot.mode === 'training' && snapshot.training && !isPaused && (
        <div className="training-sandbox-bar">
          <span className="font-arcade training-stat tabular-nums">
            TOTAL: {snapshot.training.totalDamage}
          </span>
          <button
            type="button"
            className="hud-tiny-btn is-sandbox"
            onClick={() => onTrainingResetCd?.()}
          >
            ⚡ ZERA CD
          </button>
          <button
            type="button"
            className={`hud-tiny-btn is-sandbox ${snapshot.training.dummyAttacking ? 'is-hot' : ''}`}
            onClick={() => onTrainingToggleDummy?.()}
          >
            🛡 PARRY: {snapshot.training.dummyAttacking ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className="hud-tiny-btn is-sandbox"
            onClick={() => onTrainingSpawnCrystal?.()}
          >
            ◆ CRISTAL
          </button>
          {onCycleTrainingFighter && (
            <button
              type="button"
              className="hud-tiny-btn is-sandbox"
              onClick={() => {
                soundEngine.playModeSwitch();
                onCycleTrainingFighter();
              }}
            >
              ↻ LUTADOR
            </button>
          )}
        </div>
      )}

      {/* BANNER ANIMADO DE ROUNDS (FIGHT / ARCADE: PNG FIGHT / K.O. / PERFECT ou GothicBannerCrest) */}
      {isDuel &&
        snapshot.fight &&
        snapshot.fight.bannerTitle &&
        !snapshot.outcome &&
        !isPaused && (
          <div
            key={`${snapshot.fight.roundNumber}-${snapshot.fight.bannerTitle}`}
            className={`hud-banner-wrap hud-fight-round-banner ${
              snapshot.fight.phase === 'round_ko' ? 'is-ko' : 'is-round'
            }`}
          >
            <CombatBannerVisual
              imgSrc={fightBannerImgSrc}
              title={snapshot.fight.bannerTitle}
              subtitle={snapshot.fight.bannerSubtitle}
              size="hero"
            />
          </div>
        )}

      {/* Wave Banner Esculpido / Boss Warning PNG (Modo Horda & Boss Rush) */}
      {isWave &&
        snapshot.horde.bannerTimer > 0 &&
        !snapshot.horde.pendingUpgrade &&
        !isPaused && (
          <div className="hud-banner-wrap">
            {snapshot.horde.isBossWave ? (
              <CombatBannerVisual
                imgSrc="./ui/banners/banner_boss_warning.png"
                title={snapshot.horde.bannerText}
                subtitle={snapshot.horde.stageName}
                size="header"
              />
            ) : (
              <GothicBannerCrest title={snapshot.horde.bannerText} size="header" />
            )}
          </div>
        )}

      {/* REST BEAT UPGRADE MODAL — 3 CARTAS ILUSTRADAS 3:4 (entre Fases do Modo Horda) */}
      {snapshot.mode === 'horde' && snapshot.horde.pendingUpgrade && !isPaused && (
        <div className="outcome-backdrop">
          <GothicPanel className="goth-modal gm-upgrade-modal" cornerSize={28}>
            <div className="font-arcade goth-modal-title">
              FASE CONCLUÍDA · ESCOLHA SUA BÊNÇÃO
            </div>
            <div className="font-pixel goth-modal-sub">
              RESPIRO TÁTICO ANTES DO PRÓXIMO BIOMA DE GRIMM MARÃ
            </div>
            <div className="gm-upgrade-cards-grid">
              {snapshot.horde.upgradeChoices.map((up, idx) => (
                <button
                  key={up.id}
                  type="button"
                  className={`gm-upgrade-card-btn ${idx === upgradeFocusIdx ? 'is-nav-focused' : ''}`}
                  style={{ '--card-accent': up.accent } as React.CSSProperties}
                  onMouseEnter={() => setUpgradeFocusIdx(idx)}
                  onClick={() => {
                    soundEngine.playUiConfirm();
                    onChooseUpgrade(up.id);
                  }}
                >
                  <img
                    src={CARD_ART_SRC[up.id]}
                    alt={up.title}
                    className="gm-upgrade-card-art"
                  />
                  <div className="gm-upgrade-card-scrim" aria-hidden="true" />
                  <div className="gm-upgrade-card-copy">
                    <strong className="font-arcade gm-upgrade-card-title" style={{ color: up.accent }}>
                      {up.title}
                    </strong>
                    <span className="font-pixel gm-upgrade-card-sub">{up.subtitle}</span>
                  </div>
                </button>
              ))}
            </div>
          </GothicPanel>
        </div>
      )}

      {/* BOTTOM ANDROID TOUCH CONTROLS: Joystick 360° (padrão) ou Pílula + Arco Radial + Pulo Configurável */}
      <div
        className={`hud-bottom ${!showTouchControls ? 'is-touch-hidden' : ''} ${
          controlSettings.flipTouchSides ? 'is-flipped' : ''
        }`}
        style={
          {
            '--touch-scale': String(touchScaleMult),
            '--touch-opacity': String(controlSettings.touchOpacity),
          } as React.CSSProperties
        }
      >
        {/* Esquerda: Joystick 360° (padrão) ou Pílula + Botão Pulo opcional colado ao lado */}
        <div className={`touch-left-cluster ${useJoystick ? 'is-joystick-mode' : 'is-pill-mode'}`}>
          {useJoystick ? (
            <div
              className={`touch-joystick-base ${joyKnob.active ? 'is-active' : ''} ${
                slideDir === -1 ? 'is-left' : slideDir === 1 ? 'is-right' : ''
              } ${joyKnob.upHot ? 'is-up' : ''}`}
              role="group"
              aria-label="Joystick analógico de movimento e pulo"
              onPointerDown={(e) => {
                e.preventDefault();
                joyPointerIdRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignora caso pointerId não suporte capture
                }
                updateJoystickFromEvent(e);
              }}
              onPointerMove={(e) => {
                if (joyPointerIdRef.current !== null && e.pointerId !== joyPointerIdRef.current) {
                  return;
                }
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                if (joyKnob.active || e.pressure > 0 || e.buttons > 0) {
                  updateJoystickFromEvent(e);
                }
              }}
              onPointerUp={(e) => {
                if (joyPointerIdRef.current === null || e.pointerId === joyPointerIdRef.current) {
                  releaseJoystick();
                }
              }}
              onPointerCancel={releaseJoystick}
              onLostPointerCapture={releaseJoystick}
            >
              {controlSettings.joystickUpJump && (
                <span className={`touch-joy-dir is-u ${joyKnob.upHot ? 'is-hot' : ''}`}>▲</span>
              )}
              <span className={`touch-joy-dir is-l ${slideDir === -1 ? 'is-hot' : ''}`}>◀</span>
              <span className={`touch-joy-dir is-r ${slideDir === 1 ? 'is-hot' : ''}`}>▶</span>
              <span className="touch-joy-ring" aria-hidden="true" />
              <span
                className="touch-joy-knob"
                aria-hidden="true"
                style={{
                  transform: `translate(calc(-50% + ${joyKnob.x.toFixed(1)}px), calc(-50% + ${joyKnob.y.toFixed(1)}px))`,
                }}
              />
            </div>
          ) : (
            <div
              className={`touch-move-pill ${
                slideDir === -1 ? 'is-left' : slideDir === 1 ? 'is-right' : ''
              }`}
              role="group"
              aria-label="Controle direcional deslizante"
              onPointerDown={(e) => {
                e.preventDefault();
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignora caso pointerId não suporte capture
                }
                handlePillPointer(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 0 && e.pointerType === 'mouse') return;
                if (e.pressure > 0 || e.buttons > 0) {
                  handlePillPointer(e);
                }
              }}
              onPointerUp={releasePillPointer}
              onPointerCancel={releasePillPointer}
              onLostPointerCapture={releasePillPointer}
            >
              <span className={`touch-pill-arrow is-l ${slideDir === -1 ? 'is-hot' : ''}`}>◀</span>
              <span className="touch-pill-knob" aria-hidden="true" />
              <span className={`touch-pill-arrow is-r ${slideDir === 1 ? 'is-hot' : ''}`}>▶</span>
            </div>
          )}

          {showLeftJump && (
            <button
              type="button"
              className="touch-jump-orb is-left-dock"
              aria-label="Pular ou Air Tech"
              onPointerDown={(e) => {
                e.preventDefault();
                onActionP1('jump');
              }}
            >
              <span className="touch-jump-arrow">▲</span>
              <span className="touch-orb-sub">PULO</span>
            </button>
          )}
        </div>

        {/* Direita: Leque Radial Ergonômico ao redor do Botão ATK Gigante */}
        <div className="touch-radial-cluster" aria-label="Botões de Ação e Habilidades">
          {showRightJump && (
            <button
              type="button"
              className="rad-btn is-sat rad-slot-jump"
              aria-label="Pular ou Air Tech"
              onPointerDown={(e) => {
                e.preventDefault();
                onActionP1('jump');
              }}
            >
              <span className="touch-jump-arrow">▲</span>
              <span className="rad-lbl">PULO</span>
            </button>
          )}

          {/* Satélite 1 (7h): DEFESA / PARRY */}
          <button
            type="button"
            className={`rad-btn is-sat rad-slot-def ${snapshot.p1.blocking ? 'is-active-def' : ''}`}
            aria-label="Defesa e Parry"
            onPointerDown={(e) => {
              e.preventDefault();
              onBlockHoldP1(true);
            }}
            onPointerUp={() => onBlockHoldP1(false)}
            onPointerLeave={() => onBlockHoldP1(false)}
            onPointerCancel={() => onBlockHoldP1(false)}
          >
            <GothicPixelIcon kind="shield" size={16} />
            <span className="rad-lbl">{hints.block}</span>
          </button>

          {/* Satélite 2 (8h): AGARRÃO / THROW */}
          <button
            type="button"
            className="rad-btn is-sat rad-slot-throw"
            aria-label="Agarrão (Quebra Defesa)"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('throw');
            }}
          >
            <GothicPixelIcon kind="claw" size={16} />
            <span className="rad-lbl">{hints.throwKey}</span>
          </button>

          {/* Satélites 3, 4 e 5 (Arco Superior): SKILL 1, SKILL 2 e ULTIMATE */}
          {p1Spec.specials.map((sp, i) => {
            const cd = snapshot.p1.specialCds[i];
            const maxCd = snapshot.p1.specialMaxCds[i];
            const pct = Math.min(100, (cd / Math.max(0.01, maxCd)) * 100);
            const actionName = i === 0 ? 'special1' : i === 1 ? 'special2' : 'special3';
            const slotCls = i === 0 ? 'rad-slot-sp1' : i === 1 ? 'rad-slot-sp2' : 'rad-slot-sp3';
            return (
              <button
                key={sp.id}
                type="button"
                className={`rad-btn is-sat ${slotCls} ${
                  snapshot.p1.overdriveReady && cd <= 0.05 ? 'is-overdrive-orb' : ''
                }`}
                style={{ borderColor: cd <= 0.05 ? sp.primaryColor : '#4c3e6b' }}
                aria-label={sp.name}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1(actionName);
                }}
              >
                {pct > 0 && <div className="rad-cd-mask" style={{ height: `${pct}%` }} />}
                <GothicPixelIcon kind={spIcons[i]} size={16} />
                <span className="rad-lbl tabular-nums" style={{ color: sp.secondaryColor }}>
                  {cd > 0.08 ? cd.toFixed(1) : sp.shortLabel}
                </span>
              </button>
            );
          })}

          {/* Satélite 6 (2h — colado ao ATK): DASH / ESQUIVA */}
          <button
            type="button"
            className="rad-btn is-sat rad-slot-dash"
            aria-label="Dash e Esquiva"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('dash');
            }}
          >
            {dashPct > 0 && <div className="rad-cd-mask" style={{ height: `${dashPct}%` }} />}
            <GothicPixelIcon kind="boot" size={16} />
            <span className="rad-lbl tabular-nums">
              {snapshot.p1.dashCd > 0.08 ? snapshot.p1.dashCd.toFixed(1) : hints.dash}
            </span>
          </button>

          {/* Âncora Central Gigante: ATAQUE BÁSICO & GOLPE CARREGADO (Segurar) */}
          <button
            type="button"
            className={`rad-btn is-atk-main ${
              chargeMax ? 'is-charge-max' : chargePct > 0 ? 'is-charging' : ''
            }`}
            aria-label="Ataque Básico ou Segure para Golpe Carregado"
            onPointerDown={(e) => {
              e.preventDefault();
              onAttackHoldP1(true);
            }}
            onPointerUp={() => onAttackHoldP1(false)}
            onPointerLeave={() => onAttackHoldP1(false)}
            onPointerCancel={() => onAttackHoldP1(false)}
          >
            {chargePct > 0 && (
              <div
                className={`rad-charge-fill ${chargeMax ? 'is-max' : ''}`}
                style={{ height: `${chargePct}%` }}
              />
            )}
            <GothicPixelIcon kind="sword" size={26} />
            <span className="rad-atk-lbl">{chargeMax ? 'MAX!' : chargePct > 0 ? 'SOLTE' : 'ATK'}</span>
          </button>
        </div>
      </div>

      {/* Strip Compacto de Cooldowns & Dispositivo para Teclado / Gamepad quando Touch está oculto */}
      {!showTouchControls && (
        <div className="hud-compact-bar" aria-label="Atalhos e Recargas">
          <span className="hud-device-pill font-arcade">
            {activeDevice === 'gamepad' ? '🎮 PAD' : '⌨ PC'}
          </span>
          <span className="hud-compact-chip font-arcade">
            [{hints.attack}] ATK
          </span>
          <span className={`hud-compact-chip font-arcade ${snapshot.p1.dashCd > 0.08 ? 'is-cd' : ''}`}>
            [{hints.dash}] DASH {snapshot.p1.dashCd > 0.08 ? snapshot.p1.dashCd.toFixed(1) : 'OK'}
          </span>
          {p1Spec.specials.map((sp, i) => {
            const cd = snapshot.p1.specialCds[i];
            return (
              <span
                key={sp.id}
                className={`hud-compact-chip font-arcade tabular-nums ${cd > 0.08 ? 'is-cd' : ''}`}
                style={{ borderColor: cd <= 0.08 ? sp.primaryColor : '#3a3352' }}
              >
                [{spHints[i]}] {sp.shortLabel} {cd > 0.08 ? cd.toFixed(1) : '●'}
              </span>
            );
          })}
          <span className="hud-compact-chip font-arcade">
            [{hints.throwKey}] AGAR · [{hints.block}] PARRY
          </span>
        </div>
      )}
    </div>
  );
};
