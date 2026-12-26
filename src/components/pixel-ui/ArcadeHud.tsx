import React, { useEffect, useRef, useState } from 'react';
import type {
  CombatSnapshot,
  ControlSettings,
  HordeUpgradeId,
  InputDeviceType,
  PaletteId,
} from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { HORDE_ENDLESS } from '../../data/hordeConfig';
import { COMMON_ACTION_ICONS, getFighterActionIcons } from '../../data/fighterMedia';
import { inputManager } from '../../engine/inputManager';
import { knobX, readStickX, stickDir } from '../../engine/touchStick';
import { GothicCombatHudPlate } from './PixelStatusBars';
import { getTouchScaleMultiplier } from './SettingsModal';
import { soundEngine } from '../../audio/soundEngine';
import { t } from '../../i18n';

type BannerTone = 'fight' | 'ko' | 'perfect' | 'boss' | 'round';

function resolveBannerTone(title: string, isBoss?: boolean, isKo?: boolean): BannerTone {
  const upper = title.toUpperCase();
  if (isBoss || upper.includes('CHEFE') || upper.includes('BOSS') || upper.includes('PERIGO') || upper.includes('DANGER')) {
    return 'boss';
  }
  if (upper.includes('PERFECT') || upper.includes('IMPECÁVEL')) {
    return 'perfect';
  }
  if (isKo || upper.includes('K.O') || upper.includes('DOUBLE KO')) {
    return 'ko';
  }
  if (upper.includes('FIGHT') || upper.includes('LUTEM')) {
    return 'fight';
  }
  return 'round';
}

const EditorialCombatBanner: React.FC<{
  title: string;
  subtitle?: string;
  tone: BannerTone;
  size?: 'hero' | 'header';
  /** Regra do bioma, no começo dele */
  rule?: { name: string; text: string };
}> = ({ title, subtitle, tone, size = 'hero', rule }) => (
  <div className={`gm-ed-banner is-${tone} is-${size}`}>
    <div className="gm-ed-banner-word">{title}</div>
    <div className="gm-ed-banner-rule" aria-hidden="true" />
    {subtitle && <div className="gm-ed-banner-sub">{subtitle}</div>}
    {rule && (
      <div className="gm-ed-banner-sub gm-ed-banner-regra">
        <b>{rule.name}</b>
        {rule.text}
      </div>
    )}
  </div>
);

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
  onDownHoldP1: (held: boolean) => void;
  onActionP1: (
    action: 'jump' | 'attack' | 'dash' | 'throw'
  ) => void;
  onAttackHoldP1: (held: boolean) => void;
  onSpecialHoldP1: (idx: 0 | 1 | 2, held: boolean) => void;
  onBlockHoldP1: (held: boolean) => void;
  onChooseUpgrade: (id: HordeUpgradeId) => void;
  onTrainingRestart?: () => void;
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
  onDownHoldP1,
  onActionP1,
  onAttackHoldP1,
  onSpecialHoldP1,
  onBlockHoldP1,
  onChooseUpgrade,
  onTrainingRestart,
  onTrainingResetCd,
  onTrainingToggleDummy,
  onTrainingSpawnCrystal,
  onCycleTrainingFighter,
}) => {
  const p1Spec = CHARACTERS_DB[snapshot.p1.characterId];
  const p1Critical = snapshot.p1.hp > 0 && snapshot.p1.hp <= snapshot.p1.maxHp * 0.28;
  const chargePct = Math.round(snapshot.p1.chargeRatio * 100);
  const chargeMax = snapshot.p1.chargeRatio >= 0.99;
  const dashOnCd = snapshot.p1.dashCd > 0.08;
  const isDuel = snapshot.mode === 'fight' || snapshot.mode === 'arcade';
  const isWave = snapshot.mode === 'horde' || snapshot.mode === 'boss_rush';
  // Horda Infinita: a trilha mostra as 5 ondas até o próximo desafiante
  const endless = snapshot.mode === 'horde' && snapshot.horde.totalWaves === 0;
  const trackLength = endless ? HORDE_ENDLESS.cycle : snapshot.horde.totalWaves;
  const trackAt = endless ? snapshot.horde.waveIndex % HORDE_ENDLESS.cycle : snapshot.horde.waveIndex;

  const hints = inputManager.getHints(activeDevice);
  const spHints: [string, string, string] = [hints.sp1, hints.sp2, hints.sp3];

  const tutorialSteps = [
    {
      title: '1/4 · COMBO & DASH CANCEL',
      body: t`Acerte 3x [${hints.attack}] e cancele no meio com [${hints.dash}]!`,
    },
    {
      title: t('2/4 · GOLPE CARREGADO (SUPER ARMOR)'),
      body: t`Segure [${hints.attack}] até brilhar dourado e solte para quebrar guarda!`,
    },
    {
      title: t('3/4 · PARRY CIANO PERFEITO'),
      body: t`Aperte [${hints.block}] no momento exato do impacto (+15 Guarda & Stun)!`,
    },
    {
      title: t('4/4 · AGARRÃO & ESPECIAIS'),
      body: t`Quebre defesa com [${hints.throwKey}] de perto ou use [${hints.sp1} / ${hints.sp2} / ${hints.sp3}]!`,
    },
  ];
  const activeTutorialStep =
    tutorialStepIndex !== null && tutorialStepIndex >= 0 && tutorialStepIndex < tutorialSteps.length
      ? tutorialSteps[tutorialStepIndex]
      : null;

  const [slideDir, setSlideDir] = useState<-1 | 0 | 1>(0);
  const [joyActive, setJoyActive] = useState(false);
  const [joyUpHot, setJoyUpHot] = useState(false);
  const joyKnobRef = useRef<HTMLSpanElement | null>(null);
  const joyAnchorXRef = useRef(0);
  // Direto no elemento: redesenhar o placar inteiro a cada movimento do dedo atrasaria o comando
  const placeKnob = (x: number, y: number) => {
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = `translate(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px))`;
    }
  };
  const joyDirRef = useRef<-1 | 0 | 1>(0);
  const joyJumpLatchedRef = useRef<boolean>(false);
  const joyDownRef = useRef<boolean>(false);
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

  const updateJoystickFromEvent = (e: React.PointerEvent<HTMLDivElement>, start = false) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const maxR = Math.max(18, Math.min(rect.width, rect.height) * 0.36);
    const pointerX = e.clientX - (rect.left + rect.width * 0.5);
    const { anchorX, normX } = readStickX(start ? 0 : joyAnchorXRef.current, pointerX, maxR);
    joyAnchorXRef.current = anchorX;
    // Na vertical o centro é fixo: descer o dedo depois de pular não pode virar "baixo"
    const normY = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height * 0.5)) / maxR));
    const dz = Math.max(0.14, Math.min(0.45, controlSettings.gamepadDeadzone ?? 0.22));

    const nextDir = stickDir(normX, dz);
    if (nextDir !== joyDirRef.current) {
      joyDirRef.current = nextDir;
      setSlideDir(nextDir);
      onMoveP1(nextDir);
    }

    // Pulo dentro do joystick (vertical ou diagonal superior) com histerese limpa
    const upThreshold = -0.48;
    const upRelease = -0.25;
    const pushingUp = controlSettings.joystickUpJump && normY <= upThreshold;
    if (pushingUp && !joyJumpLatchedRef.current) {
      joyJumpLatchedRef.current = true;
      onActionP1('jump');
    } else if (normY > upRelease) {
      joyJumpLatchedRef.current = false;
    }

    // Puxar para baixo no ar + ATK = mergulho
    const pullingDown = normY >= 0.5;
    if (pullingDown !== joyDownRef.current) {
      joyDownRef.current = pullingDown;
      onDownHoldP1(pullingDown);
    }

    const kx = knobX(normX, maxR);
    const ky = normY * maxR;
    const over = Math.max(1, Math.hypot(kx, ky) / maxR);
    placeKnob(kx / over, ky / over);
    setJoyActive(true);
    setJoyUpHot(pushingUp);
  };

  const releaseJoystick = () => {
    joyPointerIdRef.current = null;
    joyJumpLatchedRef.current = false;
    if (joyDownRef.current) {
      joyDownRef.current = false;
      onDownHoldP1(false);
    }
    if (joyDirRef.current !== 0) {
      joyDirRef.current = 0;
      setSlideDir(0);
      onMoveP1(0);
    }
    placeKnob(0, 0);
    setJoyActive(false);
    setJoyUpHot(false);
  };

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

  const fightBannerTone: BannerTone = snapshot.fight
    ? resolveBannerTone(
        snapshot.fight.bannerTitle,
        false,
        snapshot.fight.phase === 'round_ko' || snapshot.fight.perfectRound
      )
    : 'round';

  return (
    <div className="hud-layer">
      {/* Scrim superior leve para garantir contraste >= 4.5:1 sobre qualquer cenário */}
      <div className="gm-hud-top-scrim" aria-hidden="true" />

      {/* Alerta diegético de HP Crítico nas bordas */}
      {p1Critical && !snapshot.outcome && (
        <div className="hud-critical-vignette" aria-hidden="true" />
      )}

      {/* Horda: borda vermelha a cada golpe recebido */}
      {snapshot.mode === 'horde' && snapshot.horde.hurtFlash > 0 && !snapshot.outcome && (
        <div
          className="hud-hurt-vignette"
          style={{ opacity: snapshot.horde.hurtFlash }}
          aria-hidden="true"
        />
      )}

      {/* TOP BAR EDITORIAL (Sem caixas roxas) */}
      <div className="hud-top gm-hud-top">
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
            spendsEnergy
            level={snapshot.p1.level}
          />
          {snapshot.p1.comboCount > 1 && (
            <div className="gm-hud-combo tabular-nums" aria-live="polite">
              <span className="gm-hud-combo-num">{snapshot.p1.comboCount}</span>
              <span className="gm-hud-combo-lbl">HITS · {snapshot.p1.comboRank}</span>
            </div>
          )}
        </div>

        {/* Placar / Timer Central */}
        <div className="gm-hud-center">
          {isWave ? (
            <>
              <div className="gm-hud-score-big tabular-nums">{snapshot.p1.score}</div>
              <div className="gm-hud-score-sub tabular-nums">
                KO {String(snapshot.horde.kills).padStart(2, '0')} {t('· ONDA')}{' '}
                {endless
                  ? snapshot.horde.waveIndex + 1
                  : `${Math.min(snapshot.horde.waveIndex + 1, snapshot.horde.totalWaves)}/${snapshot.horde.totalWaves}`}
              </div>
              {snapshot.mode === 'horde' && (
                <div className="gm-hud-wave-track" aria-hidden="true">
                  {Array.from({ length: trackLength }, (_, i) => (
                    <span
                      key={i}
                      className={
                        i < trackAt
                          ? 'is-done'
                          : i === trackAt
                            ? 'is-now'
                            : ''
                      }
                    />
                  ))}
                </div>
              )}
            </>
          ) : snapshot.mode === 'training' ? (
            <>
              <div className="gm-hud-score-big is-compact tabular-nums">
                {snapshot.training?.comboDamage ?? 0}
              </div>
              <div className="gm-hud-score-sub tabular-nums">
                {t('TREINO · HIT')} {snapshot.training?.lastHitDamage ?? 0}
              </div>
              <button
                type="button"
                className="gm-hud-pause-btn is-mini"
                aria-label={isPaused ? t('Retomar') : t('Pausar')}
                onClick={() => {
                  soundEngine.playUiClick();
                  onTogglePause();
                }}
              >
                {isPaused ? '▶' : 'II'}
              </button>
            </>
          ) : (
            <>
              <div className="gm-hud-score-big is-compact tabular-nums">
                {mins}:{secs}
              </div>
              <div className="gm-hud-score-sub tabular-nums">
                ROUND {snapshot.fight?.roundNumber ?? 1} ·{' '}
                {snapshot.mode === 'arcade'
                  ? 'ARCADE'
                  : snapshot.opponentType === 'p2'
                    ? '2P'
                    : 'CPU'}
              </div>
              <button
                type="button"
                className="gm-hud-pause-btn is-mini"
                aria-label={isPaused ? t('Retomar') : t('Pausar')}
                onClick={() => {
                  soundEngine.playUiClick();
                  onTogglePause();
                }}
              >
                {isPaused ? '▶' : 'II'}
              </button>
            </>
          )}
        </div>

        {/* Direita: P2 simétrico (1x1 / Arcade / Treino) OU Fase + Botão Pause circular (Horda / Boss Rush) */}
        {(isDuel || snapshot.mode === 'training') && snapshot.p2 ? (
          <div className="hud-meter-block">
            <GothicCombatHudPlate
              characterId={snapshot.p2.characterId}
              palette={p2Palette}
              label={snapshot.mode === 'training' ? t('BONECO (∞)') : snapshot.p2.name}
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
              spendsEnergy={snapshot.mode === 'fight' && snapshot.opponentType === 'p2'}
              reversed
            />
          </div>
        ) : (
          <div className="gm-hud-right-stage">
            <div className="gm-hud-stage-meta">
              <div className="gm-hud-stage-name">{snapshot.horde.stageName}</div>
              <div className="gm-hud-stage-rem tabular-nums">
                {t('restantes')} {snapshot.horde.remainingEnemies}
              </div>
            </div>
            <button
              type="button"
              className="gm-hud-pause-btn"
              aria-label={isPaused ? t('Retomar jogo') : t('Pausar jogo')}
              onClick={() => {
                soundEngine.playUiClick();
                onTogglePause();
              }}
            >
              {isPaused ? '▶' : 'II'}
            </button>
          </div>
        )}
      </div>

      {/* MICRO-TUTORIAL EDITORIAL TRANSLÚCIDO */}
      {activeTutorialStep && !isPaused && !snapshot.outcome && !snapshot.horde.pendingUpgrade && !(isWave && snapshot.horde.bannerTimer > 0) && (
        <div className="gm-hud-tut-band" role="status" aria-live="polite">
          <div className="gm-hud-tut-title">{activeTutorialStep.title}</div>
          <div className="gm-hud-tut-body">{activeTutorialStep.body}</div>
          <div className="gm-hud-tut-foot">
            <span className="gm-hud-tut-dots" aria-hidden="true">
              {tutorialSteps.map((_, idx) => (
                <span
                  key={idx}
                  className={`gm-hud-tut-dot ${
                    tutorialStepIndex !== null && idx < tutorialStepIndex
                      ? 'is-done'
                      : idx === tutorialStepIndex
                        ? 'is-now'
                        : ''
                  }`}
                />
              ))}
            </span>
            <button
              type="button"
              className="gm-hud-tut-link is-gold"
              onClick={() => {
                soundEngine.playUiClick();
                onAdvanceTutorial?.();
              }}
            >
              {tutorialStepIndex === tutorialSteps.length - 1 ? 'OK ✓' : t('PRÓX ›')}
            </button>
            <button
              type="button"
              className="gm-hud-tut-link"
              onClick={() => {
                soundEngine.playUiClick();
                onDismissTutorial?.();
              }}
            >
              {t('PULAR')}
            </button>
          </div>
        </div>
      )}

      {/* BARRA SANDBOX DE TREINO RÁPIDO (TEST_ARENA) */}
      {snapshot.mode === 'training' && snapshot.training && !isPaused && (
        <div className="gm-training-bar">
          <span className="gm-training-stat tabular-nums">
            TOTAL {snapshot.training.totalDamage}
          </span>
          <button
            type="button"
            className="gm-training-btn"
            onClick={() => {
              soundEngine.playUiConfirm();
              onTrainingRestart?.();
            }}
          >
            {t('REINICIAR')}
          </button>
          <button
            type="button"
            className="gm-training-btn"
            onClick={() => onTrainingResetCd?.()}
          >
            {t('ZERA CD')}
          </button>
          <button
            type="button"
            className={`gm-training-btn ${snapshot.training.dummyAttacking ? 'is-hot' : ''}`}
            onClick={() => onTrainingToggleDummy?.()}
          >
            PARRY: {snapshot.training.dummyAttacking ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className="gm-training-btn"
            onClick={() => onTrainingSpawnCrystal?.()}
          >
            {t('CRISTAL')}
          </button>
          {onCycleTrainingFighter && (
            <button
              type="button"
              className="gm-training-btn"
              onClick={() => {
                soundEngine.playModeSwitch();
                onCycleTrainingFighter();
              }}
            >
              {t('↻ LUTADOR')}
            </button>
          )}
        </div>
      )}

      {/* NOVOS BANNERS TIPOGRÁFICOS LIMPOS (FIGHT!, K.O., PERFECT, ROUND) */}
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
            <EditorialCombatBanner
              title={
                snapshot.fight.perfectRound
                  ? 'PERFECT'
                  : snapshot.fight.bannerTitle.toUpperCase() === 'KO!'
                    ? 'K.O.'
                    : snapshot.fight.bannerTitle
              }
              subtitle={snapshot.fight.bannerSubtitle}
              tone={snapshot.fight.perfectRound ? 'perfect' : fightBannerTone}
              size="hero"
            />
          </div>
        )}

      {/* Barra do desafiante da Horda (o chefe final tem três trechos, um por fase) */}
      {snapshot.horde.boss && !snapshot.horde.pendingUpgrade && !isPaused && !snapshot.outcome && (
        <div
          className={`gm-boss-bar is-phase-${snapshot.horde.boss.phase ?? 1}`}
          aria-label={t`Vida de ${snapshot.horde.boss.name}`}
        >
          <div>
            <strong>{snapshot.horde.boss.name}</strong>
            <span className="tabular-nums">
              {snapshot.horde.boss.phase ? t`FASE ${snapshot.horde.boss.phase}/3` : t('DESAFIO')}
            </span>
          </div>
          <span className="gm-boss-track">
            <span style={{ width: `${snapshot.horde.boss.hp * 100}%` }} />
            {snapshot.horde.boss.phase && (
              <>
                <i style={{ left: '30%' }} />
                <i style={{ left: '60%' }} />
              </>
            )}
          </span>
        </div>
      )}

      {/* WAVE / CHEFE BANNER LIMPO (Modo Horda & Boss Rush) */}
      {isWave &&
        snapshot.horde.bannerTimer > 0 &&
        !snapshot.horde.pendingUpgrade &&
        !isPaused && (
          <div className="hud-banner-wrap">
            <EditorialCombatBanner
              title={
                snapshot.horde.isBossWave && snapshot.mode !== 'horde'
                  ? t('CHEFE · PERIGO')
                  : snapshot.horde.bannerText
              }
              subtitle={
                snapshot.horde.isBossWave
                  ? snapshot.mode === 'horde'
                    ? snapshot.horde.boss && t`${snapshot.horde.boss.name} TE DESAFIA`
                    : snapshot.horde.stageName
                  : undefined
              }
              tone={snapshot.horde.isBossWave ? 'boss' : 'fight'}
              size="header"
              rule={snapshot.horde.rule}
            />
          </div>
        )}

      {/* REST BEAT UPGRADE MODAL — 3 CARTAS GÓTICAS EM MOLDURA EDITORIAL */}
      {snapshot.mode === 'horde' && snapshot.horde.pendingUpgrade && !isPaused && (
        <div className="gm-outcome-overlay">
          <div className="gm-upgrade-editorial">
            <div className="gm-upgrade-eyebrow">{t('ONDA VENCIDA · ESCOLHA SUA BÊNÇÃO')}</div>
            <div className="gm-upgrade-sub">
              {endless ? t('Vale até o fim da partida') : t('Vale até o fim desta fase')}
            </div>
            <div className="gm-outcome-rule" aria-hidden="true">
              <span />
              <div className="gm-outcome-gem" />
              <span />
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
                    src={up.art}
                    alt=""
                    className="gm-upgrade-card-art"
                  />
                  <div className="gm-upgrade-card-tint" aria-hidden="true" />
                  {up.rank > 1 && (
                    <span className="gm-upgrade-card-rank tabular-nums">
                      {up.rank >= up.max ? t('NÍVEL MÁXIMO') : t`NÍVEL ${up.rank}`}
                    </span>
                  )}
                  <div className="gm-upgrade-card-scrim" aria-hidden="true" />
                  <div className="gm-upgrade-card-copy">
                    <strong className="gm-upgrade-card-title" style={{ color: up.accent }}>
                      {up.title}
                    </strong>
                    <span className="gm-upgrade-card-sub">{up.subtitle}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM ANDROID TOUCH CONTROLS: Joystick 360° (pulo integrado) ou Pílula + Botões Circulares Editoriais */}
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
        {/* Esquerda: Botão PULO dedicado opcional acima + Joystick 360° (padrão) ou Pílula */}
        <div className={`touch-left-cluster ${useJoystick ? 'is-joystick-mode' : 'is-pill-mode'}`}>
          {showLeftJump && (
            <button
              type="button"
              className="touch-jump-orb is-left-dock has-icon"
              aria-label={t('Pular ou Air Tech')}
              onPointerDown={(e) => {
                e.preventDefault();
                onActionP1('jump');
              }}
            >
              <img
                src={COMMON_ACTION_ICONS.jump}
                alt=""
                aria-hidden="true"
                className="rad-icon"
                draggable={false}
              />
              <span className="rad-sub-tag">{t('PULO')}</span>
            </button>
          )}

          {useJoystick ? (
            <div
              className={`touch-joystick-base ${joyActive ? 'is-active' : ''} ${
                slideDir === -1 ? 'is-left' : slideDir === 1 ? 'is-right' : ''
              } ${joyUpHot ? 'is-up' : ''}`}
              role="group"
              aria-label={t('Joystick analógico de movimento e pulo')}
              onPointerDown={(e) => {
                e.preventDefault();
                joyPointerIdRef.current = e.pointerId;
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // Ignora caso pointerId não suporte capture
                }
                updateJoystickFromEvent(e, true);
              }}
              onPointerMove={(e) => {
                if (e.pointerId === joyPointerIdRef.current) updateJoystickFromEvent(e);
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
                <span className={`touch-joy-dir is-u ${joyUpHot ? 'is-hot' : ''}`}>▲</span>
              )}
              <span className={`touch-joy-dir is-l ${slideDir === -1 ? 'is-hot' : ''}`}>◀</span>
              <span className={`touch-joy-dir is-r ${slideDir === 1 ? 'is-hot' : ''}`}>▶</span>
              <span className="touch-joy-ring" aria-hidden="true" />
              <span
                ref={joyKnobRef}
                className="touch-joy-knob"
                aria-hidden="true"
              />
            </div>
          ) : (
            <div
              className={`touch-move-pill ${
                slideDir === -1 ? 'is-left' : slideDir === 1 ? 'is-right' : ''
              }`}
              role="group"
              aria-label={t('Controle direcional deslizante')}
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
        </div>

        {/* Direita: Botões Circulares Editoriais com Ícones Exclusivos por Lutador */}
        {(() => {
          const fighterIcons = getFighterActionIcons(snapshot.p1.characterId);
          const spIcons: [string, string, string] = [
            fighterIcons.special1,
            fighterIcons.special2,
            fighterIcons.special3,
          ];
          return (
            <div className="touch-radial-cluster" aria-label={t('Botões de Ação e Habilidades')}>
              {showRightJump && (
                <button
                  type="button"
                  className="rad-btn is-sat has-icon rad-slot-jump"
                  aria-label={t('Pular ou Air Tech')}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    onActionP1('jump');
                  }}
                >
                  <img
                    src={COMMON_ACTION_ICONS.jump}
                    alt=""
                    aria-hidden="true"
                    className="rad-icon"
                    draggable={false}
                  />
                  <span className="rad-sub-tag">{t('PULO')}</span>
                </button>
              )}

              {/* DEFESA / PARRY */}
              <button
                type="button"
                className={`rad-btn is-sat has-icon rad-slot-def ${
                  snapshot.p1.blocking ? 'is-active-def' : ''
                }`}
                aria-label={t('Defesa e Parry')}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onBlockHoldP1(true);
                }}
                onPointerUp={() => onBlockHoldP1(false)}
                onPointerLeave={() => onBlockHoldP1(false)}
                onPointerCancel={() => onBlockHoldP1(false)}
              >
                <img
                  src={COMMON_ACTION_ICONS.def}
                  alt=""
                  aria-hidden="true"
                  className="rad-icon"
                  draggable={false}
                />
                <span className="rad-sub-tag">{t('DEF')}</span>
              </button>

              {/* AGARRÃO / THROW */}
              <button
                type="button"
                className="rad-btn is-sat has-icon rad-slot-throw"
                aria-label={t('Agarrão (Quebra Defesa)')}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1('throw');
                }}
              >
                <img
                  src={COMMON_ACTION_ICONS.grab}
                  alt=""
                  aria-hidden="true"
                  className="rad-icon"
                  draggable={false}
                />
                <span className="rad-sub-tag">{t('AGAR')}</span>
              </button>

              {/* ESPECIAIS (SP1, SP2, ULT) COM ÍCONES DE CADA PERSONAGEM */}
              {p1Spec.specials.map((sp, i) => {
                const cd = snapshot.p1.specialCds[i];
                const maxCd = snapshot.p1.specialMaxCds[i];
                const pct = Math.min(100, (cd / Math.max(0.01, maxCd)) * 100);
                const hold = (held: boolean) => onSpecialHoldP1(i as 0 | 1 | 2, held);
                const slotCls = i === 0 ? 'rad-slot-sp1' : i === 1 ? 'rad-slot-sp2' : 'rad-slot-sp3';
                const lockLevel = snapshot.p1.specialLocks[i];
                const onCd = cd > 0.08;
                return (
                  <button
                    key={sp.id}
                    type="button"
                    className={`rad-btn is-sat has-icon is-skill-orb ${slotCls} ${
                      i === 2 ? 'is-ult-slot' : ''
                    } ${snapshot.p1.overdriveReady && !onCd && !lockLevel ? 'is-overdrive-orb' : ''} ${
                      onCd ? 'is-on-cd' : ''
                    } ${lockLevel ? 'is-level-locked' : ''}`}
                    style={{ '--sp-accent': sp.primaryColor } as React.CSSProperties}
                    aria-label={lockLevel ? t`${sp.name}, libera no nível ${lockLevel}` : sp.name}
                    onPointerDown={(e) => {
                      e.preventDefault();
                      hold(true);
                    }}
                    onPointerUp={() => hold(false)}
                    onPointerLeave={() => hold(false)}
                    onPointerCancel={() => hold(false)}
                  >
                    <img
                      src={spIcons[i]}
                      alt=""
                      aria-hidden="true"
                      className={`rad-icon ${onCd ? 'is-dimmed' : ''}`}
                      draggable={false}
                    />
                    {pct > 0 && <div className="rad-cd-mask" style={{ height: `${pct}%` }} />}
                    {onCd ? (
                      <span className="rad-cd-num tabular-nums">{cd.toFixed(1)}</span>
                    ) : (
                      <span className={`rad-sub-tag ${i === 2 ? 'is-gold' : ''}`}>
                        {lockLevel ? t`NV ${lockLevel}` : i === 2 ? 'ULT' : sp.shortLabel}
                      </span>
                    )}
                  </button>
                );
              })}

              {/* DASH / ESQUIVA */}
              <button
                type="button"
                className={`rad-btn is-sat has-icon rad-slot-dash ${
                  snapshot.p1.escapeReady ? 'is-escape' : dashOnCd ? 'is-on-cd' : ''
                }`}
                aria-label={snapshot.p1.escapeReady ? t('Escapar do combo') : t('Dash e Esquiva')}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1('dash');
                }}
              >
                <img
                  src={COMMON_ACTION_ICONS.dash}
                  alt=""
                  aria-hidden="true"
                  className={`rad-icon ${dashOnCd && !snapshot.p1.escapeReady ? 'is-dimmed' : ''}`}
                  draggable={false}
                />
                {dashPct > 0 && !snapshot.p1.escapeReady && (
                  <div className="rad-cd-mask" style={{ height: `${dashPct}%` }} />
                )}
                {snapshot.p1.escapeReady ? (
                  <span className="rad-sub-tag">{t('ESCAPAR')}</span>
                ) : dashOnCd ? (
                  <span className="rad-cd-num tabular-nums">{snapshot.p1.dashCd.toFixed(1)}</span>
                ) : (
                  <span className="rad-sub-tag">DASH</span>
                )}
              </button>

              {/* Âncora Principal: ATAQUE BÁSICO & GOLPE CARREGADO COM ÍCONE DO PERSONAGEM */}
              <button
                type="button"
                className={`rad-btn is-atk-main has-icon ${
                  chargeMax ? 'is-charge-max' : chargePct > 0 ? 'is-charging' : ''
                }`}
                style={{ '--sp-accent': p1Spec.primaryColor } as React.CSSProperties}
                aria-label={t('Ataque Básico ou Segure para Golpe Carregado')}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onAttackHoldP1(true);
                }}
                onPointerUp={() => onAttackHoldP1(false)}
                onPointerLeave={() => onAttackHoldP1(false)}
                onPointerCancel={() => onAttackHoldP1(false)}
              >
                <img
                  src={fighterIcons.atk}
                  alt=""
                  aria-hidden="true"
                  className="rad-icon is-atk-icon"
                  draggable={false}
                />
                {chargePct > 0 && (
                  <div
                    className={`rad-charge-fill ${chargeMax ? 'is-max' : ''}`}
                    style={{ height: `${chargePct}%` }}
                  />
                )}
                {chargePct > 0 ? (
                  <span className="rad-atk-charge-tag">{chargeMax ? 'MAX!' : t('SOLTE')}</span>
                ) : (
                  <span className="rad-sub-tag is-gold">ATK</span>
                )}
              </button>
            </div>
          );
        })()}
      </div>

      {/* Strip Compacto de Cooldowns & Dispositivo para Teclado / Gamepad quando Touch está oculto */}
      {!showTouchControls &&
        (() => {
          const fighterIcons = getFighterActionIcons(snapshot.p1.characterId);
          const spIcons: [string, string, string] = [
            fighterIcons.special1,
            fighterIcons.special2,
            fighterIcons.special3,
          ];
          return (
            <div className="hud-compact-bar" aria-label={t('Atalhos e Recargas')}>
              <span className="hud-device-pill">
                {activeDevice === 'gamepad' ? 'PAD' : 'PC'}
              </span>
              <span className="hud-compact-chip">
                <img src={fighterIcons.atk} alt="" aria-hidden="true" className="hud-chip-icon" />
                [{hints.attack}] ATK
              </span>
              <span
                className={`hud-compact-chip ${snapshot.p1.escapeReady ? 'is-escape' : dashOnCd ? 'is-cd' : ''}`}
              >
                <img src={COMMON_ACTION_ICONS.dash} alt="" aria-hidden="true" className="hud-chip-icon" />
                [{hints.dash}]{' '}
                {snapshot.p1.escapeReady ? t('ESCAPAR') : dashOnCd ? snapshot.p1.dashCd.toFixed(1) : 'DASH'}
              </span>
              {p1Spec.specials.map((sp, i) => {
                const cd = snapshot.p1.specialCds[i];
                return (
                  <span
                    key={sp.id}
                    className={`hud-compact-chip tabular-nums ${cd > 0.08 ? 'is-cd' : ''}`}
                    style={{ borderColor: cd <= 0.08 ? sp.primaryColor : 'rgba(201,162,79,0.2)' }}
                  >
                    <img src={spIcons[i]} alt="" aria-hidden="true" className="hud-chip-icon" />
                    [{spHints[i]}] {sp.shortLabel} {cd > 0.08 ? cd.toFixed(1) : '◆'}
                  </span>
                );
              })}
              <span className="hud-compact-chip">
                <img src={COMMON_ACTION_ICONS.grab} alt="" aria-hidden="true" className="hud-chip-icon" />
                [{hints.throwKey}] ·
                <img src={COMMON_ACTION_ICONS.def} alt="" aria-hidden="true" className="hud-chip-icon" />
                [{hints.block}]
              </span>
            </div>
          );
        })()}
    </div>
  );
};
