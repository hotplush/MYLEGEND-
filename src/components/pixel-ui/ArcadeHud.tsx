import React from 'react';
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
  GothicHexButton,
  GothicPanel,
  GothicPixelIcon,
} from './GothicChrome';
import { soundEngine } from '../../audio/soundEngine';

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

  const showTouchControls =
    controlSettings.touchVisibility === 'show'
      ? true
      : controlSettings.touchVisibility === 'hide'
        ? false
        : activeDevice === 'touch';
  const touchScaleMult =
    controlSettings.touchScale === 'sm' ? 0.82 : controlSettings.touchScale === 'lg' ? 1.16 : 1;

  const mins = String(Math.floor(snapshot.matchSeconds / 60)).padStart(2, '0');
  const secs = String(Math.floor(snapshot.matchSeconds % 60)).padStart(2, '0');
  const dashPct = Math.min(
    100,
    (snapshot.p1.dashCd / Math.max(0.01, snapshot.p1.dashMaxCd)) * 100
  );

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
            roundsToWin={snapshot.mode === 'fight' ? 2 : 0}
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
          {snapshot.mode === 'horde' ? (
            <>
              <div className="hud-center-title tabular-nums">
                F{snapshot.horde.stageIndex + 1} · ONDA {snapshot.horde.waveIndex + 1}/
                {snapshot.horde.totalWaves}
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
                ROUND {snapshot.fight?.roundNumber ?? 1} · Bo3 (
                {snapshot.opponentType === 'p2' ? '2P' : 'CPU'})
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

        {/* P2 Symmetrical Sculpted Plate (Fight / Training) OR Horde Stage Plaque */}
        {(snapshot.mode === 'fight' || snapshot.mode === 'training') && snapshot.p2 ? (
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
              roundsToWin={snapshot.mode === 'fight' ? 2 : 0}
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

      {/* BANNER ANIMADO DE ROUNDS MELHOR DE 3 (FIGHT 1x1: ROUND 1 — FIGHT! / K.O.! / FINAL ROUND / VICTORY) */}
      {snapshot.mode === 'fight' &&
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
            <GothicBannerCrest
              title={snapshot.fight.bannerTitle}
              subtitle={snapshot.fight.bannerSubtitle}
              size="hero"
            />
          </div>
        )}

      {/* Wave Banner Esculpido (Modo Horda) */}
      {snapshot.mode === 'horde' &&
        snapshot.horde.bannerTimer > 0 &&
        !snapshot.horde.pendingUpgrade &&
        !isPaused && (
          <div className="hud-banner-wrap">
            <GothicBannerCrest title={snapshot.horde.bannerText} size="header" />
          </div>
        )}

      {/* REST BEAT UPGRADE MODAL (entre Fases do Modo Horda) */}
      {snapshot.mode === 'horde' && snapshot.horde.pendingUpgrade && !isPaused && (
        <div className="outcome-backdrop">
          <GothicPanel className="goth-modal" cornerSize={28}>
            <div className="font-arcade goth-modal-title">
              FASE CONCLUÍDA · ESCOLHA SUA BÊNÇÃO
            </div>
            <div className="font-pixel goth-modal-sub">
              RESPIRO TÁTICO ANTES DO PRÓXIMO BIOMA GÓTICO
            </div>
            <div className="upgrade-grid">
              {snapshot.horde.upgradeChoices.map((up) => (
                <GothicHexButton
                  key={up.id}
                  variant="amethyst"
                  size="lg"
                  className="upgrade-card-btn"
                  onClick={() => onChooseUpgrade(up.id)}
                >
                  <div className="upgrade-card-inner">
                    <strong className="font-arcade" style={{ color: up.accent }}>
                      {up.title}
                    </strong>
                    <span className="font-pixel">{up.subtitle}</span>
                  </div>
                </GothicHexButton>
              ))}
            </div>
          </GothicPanel>
        </div>
      )}

      {/* BOTTOM TOUCH CONTROLS & SCULPTED GOTHIC ACTION BAR (Adaptativo Touch / Teclado / Gamepad) */}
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
        <div className="touch-dpad">
          <button
            type="button"
            className="px-pad-btn is-crystal-dir"
            aria-label="Mover Esquerda"
            onPointerDown={(e) => {
              e.preventDefault();
              onMoveP1(-1);
            }}
            onPointerUp={() => onMoveP1(0)}
            onPointerLeave={() => onMoveP1(0)}
            onPointerCancel={() => onMoveP1(0)}
          >
            ◀
          </button>
          <button
            type="button"
            className="px-pad-btn is-crystal-dir"
            aria-label="Mover Direita"
            onPointerDown={(e) => {
              e.preventDefault();
              onMoveP1(1);
            }}
            onPointerUp={() => onMoveP1(0)}
            onPointerLeave={() => onMoveP1(0)}
            onPointerCancel={() => onMoveP1(0)}
          >
            ▶
          </button>
          <button
            type="button"
            className="px-pad-btn is-crystal-dir"
            aria-label="Pular ou Air Tech"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('jump');
            }}
          >
            ▲
          </button>
          <button
            type="button"
            className={`px-pad-btn is-def ${snapshot.p1.blocking ? 'is-active-def' : ''}`}
            aria-label="Defesa e Parry"
            onPointerDown={(e) => {
              e.preventDefault();
              onBlockHoldP1(true);
            }}
            onPointerUp={() => onBlockHoldP1(false)}
            onPointerLeave={() => onBlockHoldP1(false)}
            onPointerCancel={() => onBlockHoldP1(false)}
          >
            <GothicPixelIcon kind="shield" size={18} />
            <span className="px-pad-sub">{hints.block}</span>
          </button>
        </div>

        {/* Barra Esculpida de Skills (Ref. ACTION & SKILL BARS com gema ametista no topo!) */}
        <div className="hud-skill-deck">
          <div className="hud-deck-crown" aria-hidden="true">
            <GothicGem color="amethyst" size={13} />
          </div>

          <button
            type="button"
            className="px-skill-btn is-dash"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('dash');
            }}
          >
            {dashPct > 0 && (
              <div className="px-skill-cd-mask" style={{ height: `${dashPct}%` }} />
            )}
            <span className="px-skill-label">DASH</span>
            <span className="px-skill-key tabular-nums">
              {snapshot.p1.dashCd > 0.08 ? snapshot.p1.dashCd.toFixed(1) : hints.dash}
            </span>
          </button>

          <button
            type="button"
            className="px-skill-btn is-throw"
            aria-label="Agarrão (Quebra Defesa)"
            onPointerDown={(e) => {
              e.preventDefault();
              onActionP1('throw');
            }}
          >
            <span className="px-skill-label">AGAR</span>
            <span className="px-skill-key">{hints.throwKey}</span>
          </button>

          {p1Spec.specials.map((sp, i) => {
            const cd = snapshot.p1.specialCds[i];
            const maxCd = snapshot.p1.specialMaxCds[i];
            const pct = Math.min(100, (cd / Math.max(0.01, maxCd)) * 100);
            const actionName = i === 0 ? 'special1' : i === 1 ? 'special2' : 'special3';
            return (
              <button
                key={sp.id}
                type="button"
                className={`px-skill-btn ${
                  snapshot.p1.overdriveReady && cd <= 0.05 ? 'is-overdrive-btn' : ''
                }`}
                style={{ borderColor: cd <= 0.05 ? sp.primaryColor : '#694d26' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1(actionName);
                }}
              >
                {pct > 0 && <div className="px-skill-cd-mask" style={{ height: `${pct}%` }} />}
                <span className="px-skill-label" style={{ color: sp.secondaryColor }}>
                  {sp.shortLabel}
                </span>
                <span className="px-skill-key tabular-nums">
                  {cd > 0.08 ? cd.toFixed(1) : spHints[i]}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            className={`px-skill-btn is-atk ${
              chargeMax ? 'is-charge-max' : chargePct > 0 ? 'is-charging' : ''
            }`}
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
                className={`px-atk-charge-fill ${chargeMax ? 'is-max' : ''}`}
                style={{ height: `${chargePct}%` }}
              />
            )}
            <span className="px-skill-label">{chargeMax ? 'MAX!' : 'ATK'}</span>
            <span className="px-skill-key">{chargePct > 0 ? hints.charge : hints.attack}</span>
          </button>
        </div>
      </div>

      {/* Strip Compacto de Cooldowns & Dispositivo para Teclado / Gamepad quando Touch está oculto */}
      {!showTouchControls && (
        <div className="hud-compact-bar" aria-label="Atalhos e Recargas">
          <span className="hud-device-pill font-arcade">
            {activeDevice === 'gamepad' ? '🎮 PAD' : '⌨ PC'}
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
