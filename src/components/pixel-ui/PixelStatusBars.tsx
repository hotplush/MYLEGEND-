import React from 'react';
import type { CharacterId, PaletteId } from '../../types/game';
import { PixelPortrait } from './PixelPortrait';
import { GothicGem, GothicPixelIcon } from './GothicChrome';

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
  reversed?: boolean;
}

const SEGMENTS = 10;

/**
 * Placa de HUD Gótica-Futurista (Réplica fiel de `RESOURCE BARS & GAUGES` — Row 2 esquerda
 * do MASTER_VISUAL_IDENTITY):
 * - Escudo de retrato com chifres de ferro/ouro + 4 pontas de cristal ametista + micro-barra de Guarda
 * - Indicadores de vitórias de round em gemas cristalinas (Fight 1x1 Melhor de 3)
 * - Barras duplas de ferro/bronze com medalhões de Coração & Raio + LANÇA DE CRISTAL AMETISTA na ponta!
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
  reversed = false,
}) => {
  const hpRatio = Math.max(0, Math.min(1, hp / Math.max(1, maxHp)));
  const trailRatio = Math.max(hpRatio, Math.min(1, trailHp / Math.max(1, maxHp)));
  const enRatio = Math.max(0, Math.min(1, energy / Math.max(1, maxEnergy)));
  const guardPct = Math.max(0, Math.min(100, Math.round((guardGauge / Math.max(1, guardMax)) * 100)));
  const guardLow = !guardCrushed && guardPct <= 35;
  const hpSegs = Math.ceil(hpRatio * SEGMENTS);
  const trailSegs = Math.ceil(trailRatio * SEGMENTS);
  const enSegs = Math.floor(enRatio * SEGMENTS);
  const isCritical = hp > 0 && hpRatio <= 0.28;

  return (
    <div className={`goth-combat-plate ${reversed ? 'is-rev' : ''}`}>
      {/* ESCUDO HEROICO DE RETRATO COM CHIFRES METÁLICOS + CRISTAIS AMETISTA + MICRO-BARRA DE GUARDA */}
      <div
        className={`goth-shield-avatar ${isCritical ? 'is-critical' : ''} ${
          guardCrushed ? 'is-guard-crushed' : ''
        }`}
      >
        <svg viewBox="0 0 88 94" className="goth-shield-frame-svg" aria-hidden="true">
          {/* Asas/chifres de ferro sombreado */}
          <polygon points="8,20 22,8 30,22 14,32" fill="#2A263D" stroke="#0C0816" strokeWidth="2.5" />
          <polygon points="80,20 66,8 58,22 74,32" fill="#2A263D" stroke="#0C0816" strokeWidth="2.5" />
          <polygon points="6,54 16,42 22,64 12,72" fill="#3B3752" stroke="#0C0816" strokeWidth="2.5" />
          <polygon points="82,54 72,42 66,64 76,72" fill="#3B3752" stroke="#0C0816" strokeWidth="2.5" />
          {/* Moldura octogonal dupla em ferro e ouro envelhecido (centro vazado para exibir o retrato) */}
          <polygon
            points="44,8 72,22 76,54 58,76 30,76 12,54 16,22"
            fill="none"
            stroke={guardCrushed ? '#FF3864' : '#C9974B'}
            strokeWidth="4"
          />
          <polygon
            points="44,12 68,24 71,52 56,72 32,72 17,52 20,24"
            fill="none"
            stroke={guardCrushed ? '#FF9EB5' : '#F3CE84'}
            strokeWidth="1.5"
          />
          {/* Coroa de cristal ametista no topo */}
          <polygon points="44,0 53,12 44,21 35,12" fill="#140822" />
          <polygon points="44,2 50,12 44,19 38,12" fill="#A845F7" />
          <polygon points="44,2 44,19 38,12" fill="#F0C4FF" />
          {/* Cristais laterais */}
          <polygon points="4,40 12,35 16,42 10,48" fill="#B54CFF" stroke="#140822" strokeWidth="1.5" />
          <polygon points="84,40 76,35 72,42 78,48" fill="#B54CFF" stroke="#140822" strokeWidth="1.5" />
          {/* Placa de nome esculpida na base */}
          <polygon
            points="16,74 72,74 66,89 44,93 22,89"
            fill="#18132B"
            stroke="#C9974B"
            strokeWidth="2.5"
          />
        </svg>

        <div className="goth-shield-portrait-inner">
          <PixelPortrait
            characterId={characterId}
            palette={palette}
            facing={reversed ? -1 : 1}
            width={52}
            height={52}
            scale={0.62}
            showFloor={false}
          />
        </div>

        <span className="goth-shield-tag font-arcade">
          {guardCrushed ? 'CRUSH!' : reversed ? 'P2' : 'P1'}
        </span>

        {/* Micro-barra de Guarda integrada ao escudo chifrado */}
        <div
          className={`goth-shield-guard-wrap ${guardCrushed ? 'is-crushed' : guardLow ? 'is-low' : ''}`}
          aria-label={`Guarda ${guardPct}%`}
          title={`Barra de Guarda: ${guardPct}%`}
        >
          <div className="goth-shield-guard-fill" style={{ width: `${guardPct}%` }} />
        </div>
      </div>

      {/* CHASSI DE BARRAS DUPLAS EM FERRO/BRONZE + LANÇA DE CRISTAL AMETISTA */}
      <div className="goth-bars-chassis">
        <div className="goth-bars-head">
          <span className="goth-bars-name font-arcade">{label}</span>
          {roundsToWin > 0 && (
            <div className="goth-round-gems" aria-label={`Vitórias de round: ${roundWins} de ${roundsToWin}`}>
              {Array.from({ length: roundsToWin }).map((_, idx) => {
                const won = idx < roundWins;
                return (
                  <span
                    key={idx}
                    className={`goth-round-gem-slot ${won ? 'is-won' : 'is-empty'}`}
                    title={won ? 'Round Vencido' : 'Round Pendente'}
                  >
                    <GothicGem color={won ? (reversed ? 'cyan' : 'gold') : 'amethyst'} size={13} />
                  </span>
                );
              })}
            </div>
          )}
          <span className="goth-bars-hpnum font-arcade tabular-nums">
            {hp}/{maxHp}
          </span>
        </div>

        <div className="goth-bars-housing">
          <div className="goth-bars-stack">
            {/* Barra HP (Coração Rubi + 10 segmentos carmesim/magenta brilhantes) */}
            <div className={`goth-bar-row ${reversed ? 'is-rev' : ''}`}>
              <div className="goth-hud-medallion is-hp">
                <GothicPixelIcon kind="heart" size={16} />
              </div>
              <div className={`goth-bar-track is-hp ${isCritical ? 'is-critical' : ''}`}>
                {Array.from({ length: SEGMENTS }).map((_, i) => {
                  const idx = reversed ? SEGMENTS - 1 - i : i;
                  const isLit = idx < hpSegs;
                  const isTrail = !isLit && idx < trailSegs;
                  return (
                    <span
                      key={i}
                      className={`goth-bar-seg ${
                        isLit ? 'hp-lit' : isTrail ? 'hp-depleting' : 'is-empty'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Barra Energia / Overdrive (Raio Ciano + 10 segmentos elétricos) */}
            <div className={`goth-bar-row ${reversed ? 'is-rev' : ''}`}>
              <div className="goth-hud-medallion is-en">
                <GothicPixelIcon kind="bolt" size={15} />
              </div>
              <div className={`goth-bar-track is-en ${overdriveReady ? 'is-overdrive' : ''}`}>
                {Array.from({ length: SEGMENTS }).map((_, i) => {
                  const idx = reversed ? SEGMENTS - 1 - i : i;
                  const isLit = idx < enSegs;
                  return (
                    <span
                      key={i}
                      className={`goth-bar-seg ${isLit ? 'en-lit' : 'is-empty'}`}
                    />
                  );
                })}
                {overdriveReady && (
                  <span className="goth-overdrive-pill font-arcade">OVERDRIVE MAX!</span>
                )}
              </div>
            </div>
          </div>

          {/* LANÇA DE CRISTAL AMETISTA NA EXTREMIDADE (assinatura do Master Visual Identity!) */}
          <svg viewBox="0 0 32 48" className="goth-bar-spear" aria-hidden="true">
            <polygon points="0,4 16,14 31,24 16,34 0,44" fill="#140822" />
            <polygon points="0,7 14,16 14,32 0,41" fill="#C9974B" />
            <polygon points="2,11 12,18 12,30 2,37" fill="#322C4A" />
            <polygon points="10,16 28,24 10,32 6,24" fill="#9D4EDD" />
            <polygon points="10,16 28,24 14,24 8,20" fill="#F0C4FF" />
            <polygon points="13,21 24,24 13,27" fill="#FFFFFF" opacity="0.8" />
          </svg>
        </div>
      </div>
    </div>
  );
};
