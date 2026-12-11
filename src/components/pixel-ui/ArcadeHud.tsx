import React from 'react';
import type { CombatSnapshot, HordeUpgradeId } from '../../types/game';
import { CHARACTERS_DB } from '../../data/charactersDb';
import { PixelEnergyBar, PixelHealthBar } from './PixelStatusBars';
import { soundEngine } from '../../audio/soundEngine';

interface ArcadeHudProps {
  snapshot: CombatSnapshot;
  isPaused: boolean;
  onTogglePause: () => void;
  onMoveP1: (dir: number) => void;
  onActionP1: (action: 'jump' | 'attack' | 'dash' | 'special1' | 'special2' | 'special3') => void;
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
  isPaused,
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

      {/* TOP BAR: Hierarquia Tier 1 (HP/Energia) + Centro limpo (Placar + PAUSE instantâneo) */}
      <div className="hud-top">
        <div className="hud-meter-block">
          <PixelHealthBar
            hp={snapshot.p1.hp}
            trailHp={snapshot.p1.trailHp}
            maxHp={snapshot.p1.maxHp}
            label={`P1 · ${snapshot.p1.name}`}
          />
          <PixelEnergyBar
            energy={snapshot.p1.energy}
            maxEnergy={snapshot.p1.maxEnergy}
            overdriveReady={snapshot.p1.overdriveReady}
          />
          {snapshot.p1.comboCount > 1 && (
            <div className="hud-combo-badge font-arcade">
              <span className="combo-rank">{snapshot.p1.comboRank}</span>
              <span>{snapshot.p1.comboCount} HITS</span>
            </div>
          )}
        </div>

        {/* Center Arcade Counter + Instant Pause */}
        <div className="hud-center-box">
          {snapshot.mode === 'horde' ? (
            <>
              <div className="hud-center-title">
                F{snapshot.horde.stageIndex + 1} · ONDA {snapshot.horde.waveIndex + 1}/
                {snapshot.horde.totalWaves}
              </div>
              <div className="hud-center-num">
                KO:{String(snapshot.horde.kills).padStart(2, '0')} · {snapshot.p1.score}
              </div>
            </>
          ) : snapshot.mode === 'training' ? (
            <>
              <div className="hud-center-title">TEST_ARENA · SANDBOX</div>
              <div className="hud-center-num">
                HIT:{snapshot.training?.lastHitDamage ?? 0} · COMBO:
                {snapshot.training?.comboDamage ?? 0}
              </div>
            </>
          ) : (
            <>
              <div className="hud-center-title">
                FIGHT 1x1 ({snapshot.opponentType === 'p2' ? 'P2' : 'CPU'})
              </div>
              <div className="hud-center-num">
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

        {/* P2 Symmetrical Bars (Fight / Training) OR Horde Stage Info */}
        {(snapshot.mode === 'fight' || snapshot.mode === 'training') && snapshot.p2 ? (
          <div className="hud-meter-block">
            <PixelHealthBar
              hp={snapshot.p2.hp}
              trailHp={snapshot.p2.trailHp}
              maxHp={snapshot.p2.maxHp}
              label={
                snapshot.mode === 'training'
                  ? 'BONECO DE TESTES (∞)'
                  : `${snapshot.p2.name} · ${snapshot.opponentType === 'p2' ? 'P2' : 'CPU'}`
              }
              reversed
            />
            <PixelEnergyBar
              energy={snapshot.p2.energy}
              maxEnergy={snapshot.p2.maxEnergy}
              overdriveReady={snapshot.p2.energy >= snapshot.p2.maxEnergy}
              reversed
            />
          </div>
        ) : (
          <div className="hud-horde-stage-card">
            <div className="font-arcade" style={{ fontSize: '7.5px', color: '#84fff2' }}>
              {snapshot.horde.stageName}
            </div>
            <div
              className="font-arcade"
              style={{ fontSize: '8px', color: '#ffd166', marginTop: '3px' }}
            >
              RESTANTES: {snapshot.horde.remainingEnemies}
            </div>
          </div>
        )}
      </div>

      {/* BARRA SANDBOX DE TREINO RÁPIDO (TEST_ARENA) */}
      {snapshot.mode === 'training' && snapshot.training && !isPaused && (
        <div className="training-sandbox-bar">
          <span className="font-arcade training-stat">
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

      {/* Wave Banner */}
      {snapshot.mode === 'horde' &&
        snapshot.horde.bannerTimer > 0 &&
        !snapshot.horde.pendingUpgrade &&
        !isPaused && <div className="hud-banner">{snapshot.horde.bannerText}</div>}

      {/* REST BEAT UPGRADE MODAL (entre Fases do Modo Horda) */}
      {snapshot.mode === 'horde' && snapshot.horde.pendingUpgrade && !isPaused && (
        <div className="outcome-backdrop">
          <div className="arcane-panel" style={{ maxWidth: '90%' }}>
            <div
              className="font-arcade"
              style={{ fontSize: '12px', color: '#ffd166', textShadow: '2px 2px 0 #000' }}
            >
              FASE CONCLUÍDA! ESCOLHA SUA BÊNÇÃO
            </div>
            <div
              className="font-pixel"
              style={{ fontSize: '13px', color: '#e5d8ff', marginTop: '4px' }}
            >
              RESPIRO TÁTICO ANTES DO PRÓXIMO BIOMA
            </div>
            <div className="upgrade-grid">
              {snapshot.horde.upgradeChoices.map((up) => (
                <button
                  key={up.id}
                  type="button"
                  className="arcane-bar-btn upgrade-card-btn"
                  style={{ borderColor: up.accent }}
                  onClick={() => onChooseUpgrade(up.id)}
                >
                  <strong className="font-arcade" style={{ fontSize: '9px', color: up.accent }}>
                    {up.title}
                  </strong>
                  <span className="font-pixel" style={{ fontSize: '12px', color: '#f6f2ff' }}>
                    {up.subtitle}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* BOTTOM TOUCH & SKILL DECK */}
      <div className="hud-bottom">
        <div className="touch-dpad">
          <button
            type="button"
            className="px-pad-btn"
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
            className="px-pad-btn"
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
            className="px-pad-btn"
            aria-label="Pular"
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
            DEF
          </button>
        </div>

        {/* Canto Inferior Direito: DASH + 3 ESPECIAIS + ATK (Segure para SOCÃO!) */}
        <div className="hud-skill-deck">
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
            <span className="px-skill-key">
              {snapshot.p1.dashCd > 0.08 ? snapshot.p1.dashCd.toFixed(1) : 'SHFT'}
            </span>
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
                style={{ borderColor: cd <= 0.05 ? sp.primaryColor : '#5e6880' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  onActionP1(actionName);
                }}
              >
                {pct > 0 && <div className="px-skill-cd-mask" style={{ height: `${pct}%` }} />}
                <span className="px-skill-label" style={{ color: sp.secondaryColor }}>
                  {sp.shortLabel}
                </span>
                <span className="px-skill-key">{cd > 0.08 ? cd.toFixed(1) : sp.keyHint}</span>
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
            <span className="px-skill-key">{chargePct > 0 ? 'SOLTE' : 'J/HOLD'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
