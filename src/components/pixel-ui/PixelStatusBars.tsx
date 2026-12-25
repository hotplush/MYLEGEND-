import React, { useEffect, useState } from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { FIGHTER_MEDIA } from '../../data/fighterMedia';
import { PixelPortrait } from './PixelPortrait';
import { t } from '../../i18n';

interface GothicCombatHudPlateProps {
  characterId: CharacterId;
  palette?: PaletteId;
  label: string;
  hp: number;
  trailHp: number;
  maxHp: number;
  energy: number;
  maxEnergy: number;
  guardGauge?: number;
  guardMax?: number;
  guardCrushed?: boolean;
  roundWins?: number;
  roundsToWin?: number;
  overdriveReady?: boolean;
  /** Uma pessoa escolhe como gastar: mostra a marca de metade (escape) e como usar a barra cheia */
  spendsEnergy?: boolean;
  reversed?: boolean;
  /** Só na Horda: nível e quanto falta para o próximo (0-1) */
  level?: { level: number; progress: number };
}

/**
 * Placa Editorial de Combate (V2):
 * - Retrato circular com moldura dourada fina (e micro-barra de Guarda integrada abaixo)
 * - Nome em Cinzel, HP numérico tabular e diamantes de vitória de round (1×1 / Arcade)
 * - Barras finas de alta legibilidade: HP carmesim com trail de dano + Energia ciano elétrica
 * - Zero caixas roxas pesadas, mantendo simetria P1 / P2 via `.is-rev`.
 */
export const GothicCombatHudPlate: React.FC<GothicCombatHudPlateProps> = ({
  characterId,
  palette = 'original',
  label,
  hp,
  trailHp,
  maxHp,
  energy,
  maxEnergy,
  guardGauge = 100,
  guardMax = 100,
  guardCrushed = false,
  roundWins = 0,
  roundsToWin = 0,
  overdriveReady = false,
  spendsEnergy = false,
  reversed = false,
  level,
}) => {
  const hpPct = Math.max(0, Math.min(100, (hp / Math.max(1, maxHp)) * 100));
  const trailPct = Math.max(hpPct, Math.min(100, (trailHp / Math.max(1, maxHp)) * 100));
  const enPct = Math.max(0, Math.min(100, (energy / Math.max(1, maxEnergy)) * 100));
  const guardPct = Math.max(0, Math.min(100, Math.round((guardGauge / Math.max(1, guardMax)) * 100)));
  const guardLow = !guardCrushed && guardPct <= 35;
  const isCritical = hp > 0 && hpPct <= 28;

  const tileSrc = palette === 'original' ? FIGHTER_MEDIA[characterId]?.tileSrc : undefined;
  const [tileFailed, setTileFailed] = useState(false);

  useEffect(() => {
    setTileFailed(false);
  }, [characterId, palette]);

  const useTileArt = Boolean(tileSrc) && !tileFailed;

  return (
    <div className={`gm-hud-plate ${reversed ? 'is-rev' : ''}`}>
      {/* Retrato circular dourado + micro-barra de guarda */}
      <div className="gm-hud-avatar-wrap">
        <div
          className={`gm-hud-avatar-ring ${isCritical ? 'is-critical' : ''} ${
            guardCrushed ? 'is-guard-crushed' : ''
          }`}
        >
          {useTileArt ? (
            <img
              src={tileSrc}
              alt={label}
              className={`gm-hud-avatar-img ${reversed ? 'is-mirrored' : ''}`}
              onError={() => setTileFailed(true)}
            />
          ) : (
            <PixelPortrait
              characterId={characterId}
              palette={palette}
              facing={reversed ? -1 : 1}
              width={52}
              height={52}
              scale={0.66}
              showFloor={false}
            />
          )}
        </div>

        <div
          className={`gm-hud-guard-bar ${guardCrushed ? 'is-crushed' : guardLow ? 'is-low' : ''}`}
          aria-label={t`Guarda ${guardPct}%`}
          title={t`Guarda: ${guardPct}%`}
        >
          <span className="gm-hud-guard-fill" style={{ width: `${guardPct}%` }} />
        </div>
      </div>

      {/* Coluna de Nome, Barras Finas e Overdrive */}
      <div className="gm-hud-bars-col">
        <div className="gm-hud-name-row">
          <span className="gm-hud-fighter-name">{label}</span>
          {level && <span className="gm-hud-level tabular-nums">{t('NV')} {level.level}</span>}

          {roundsToWin > 0 && (
            <div
              className="gm-hud-round-pips"
              aria-label={t`Vitórias de round: ${roundWins} de ${roundsToWin}`}
            >
              {Array.from({ length: roundsToWin }).map((_, idx) => {
                const won = idx < roundWins;
                return (
                  <span
                    key={idx}
                    className={`gm-hud-round-pip ${won ? 'is-won' : ''} ${
                      reversed ? 'is-p2' : ''
                    }`}
                  />
                );
              })}
            </div>
          )}

          <span className="gm-hud-hp-num tabular-nums">
            {hp}/{maxHp}
          </span>
        </div>

        {/* Barra de HP fina com rastro de dano */}
        <div className={`gm-hud-track is-hp ${isCritical ? 'is-critical' : ''}`}>
          <span className="gm-hud-fill is-trail" style={{ width: `${trailPct}%` }} />
          <span className="gm-hud-fill is-hp" style={{ width: `${hpPct}%` }} />
        </div>

        {/* Barra de Energia fina */}
        <div className={`gm-hud-track is-en ${overdriveReady ? 'is-overdrive' : ''}`}>
          <span className="gm-hud-fill is-en" style={{ width: `${enPct}%` }} />
          {spendsEnergy && <span className="gm-hud-notch" aria-hidden="true" />}
        </div>

        {level && (
          <div className="gm-hud-xp" aria-label={`XP ${Math.round(level.progress * 100)}%`}>
            <span style={{ width: `${level.progress * 100}%` }} />
          </div>
        )}

        {/* Aviso discreto abaixo das barras */}
        {guardCrushed ? (
          <span className="gm-hud-status-tag is-crush">{t('GUARDA QUEBRADA!')}</span>
        ) : overdriveReady ? (
          <span className="gm-hud-status-tag is-overdrive">
            {spendsEnergy ? t('SEGURE O ESPECIAL') : t('OVERDRIVE MÁX!')}
          </span>
        ) : null}
      </div>
    </div>
  );
};
