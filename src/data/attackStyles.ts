import type { CharacterId } from '../types/game';
import { t } from '../i18n';

/**
 * ============================================================================
 * ESTILO DE LUTA — o ataque comum e o golpe carregado de cada lenda
 * ============================================================================
 * Medidas em pixels do jogo, a partir do centro do lutador. `reach` soma com `attackRange` da ficha,
 * que é o alcance dos dois primeiros golpes: a CPU decide por ele quando já dá para bater.
 * O rastro é desenhado com estes mesmos números, então o golpe acerta até onde aparece.
 * Quem não está em STYLES (inimigos, chefes antigos, Crab) usa BASE_STYLE.
 */
export type TrailKind = 'scythe' | 'current' | 'claw' | 'scratch' | 'thrust' | 'water' | 'stomp' | 'blast';

/** Quadros da folha, na ordem em que aparecem. O corte vale do quadro `hit` ao `until` (posições na lista). */
export interface AttackClip {
  frames: number[];
  hit: number;
  until: number;
  /** 0.8 = 20% mais devagar que a folha */
  speed?: number;
}

export interface AttackHit {
  /** Vezes o ATK da ficha */
  damage: number;
  /** Soma com o alcance da ficha */
  reach: number;
  /** Até onde pega quem está nas costas */
  behind: number;
  /** Impulso para a frente ao começar */
  advance: number;
  /** Segundos até poder bater de novo (sem a pausa depois do 3º golpe) */
  cooldown: number;
  /** Vezes o empurrão da ficha */
  knockback: number;
  /** Força para cima: quanto mais negativo, mais alto */
  lift: number;
  hitstun: number;
  /** Velocidade de quem foi atingido, no lugar do empurrão: negativa puxa */
  shove?: number;
  /** Recuo de quem bate, no quadro do golpe */
  recoil?: number;
  /** Quem é pego só pela ponta leva mais dano: largura da ponta e multiplicador */
  tip?: { size: number; damage: number };
  /** Quadros de armadura (golpe carregado) */
  armor?: number;
  trail?: TrailKind;
  clip?: AttackClip;
}

export interface AttackStyle {
  name: string;
  text: string;
  /** O que o golpe carregado tem de próprio */
  hold: string;
  /** Tom do som do golpe: menor que 1 é mais grave */
  pitch: number;
  steps: [AttackHit, AttackHit, AttackHit];
  /** Golpe carregado: meia carga e carga cheia */
  charged: [AttackHit, AttackHit];
  chargedNames: [string, string];
}

const step = (hit: Partial<AttackHit>): AttackHit => ({
  damage: 1,
  reach: 0,
  behind: 16,
  advance: 52,
  cooldown: 0.27,
  knockback: 1,
  lift: -36,
  hitstun: 11,
  ...hit,
});
const finisher = (hit: Partial<AttackHit>): AttackHit =>
  step({ damage: 1.45, reach: 10, advance: 92, knockback: 1.45, lift: -96, hitstun: 16, ...hit });
const half = (hit: Partial<AttackHit>): AttackHit =>
  step({ damage: 1.78, reach: 16, advance: 122, cooldown: 0.3, knockback: 1.5, lift: -112, hitstun: 17, armor: 10, ...hit });
const full = (hit: Partial<AttackHit>): AttackHit =>
  step({ damage: 2.55, reach: 26, advance: 168, cooldown: 0.38, knockback: 1.85, lift: -148, hitstun: 22, armor: 18, ...hit });

export const BASE_STYLE: AttackStyle = {
  name: '',
  text: '',
  hold: '',
  pitch: 1,
  steps: [step({}), step({ damage: 1.14 }), finisher({})],
  charged: [half({}), full({})],
  chargedNames: [t('GOLPE PESADO!'), t('SOCÃO MÁXIMO!')],
};

const STYLES: Partial<Record<CharacterId, AttackStyle>> = {
  // Longe e pesado: o golpe mais comprido do jogo, e o mais lento
  soul_reaper: {
    name: t('CEIFA LONGA'),
    text: t('Lento, pesado e de longo alcance. A ponta da foice dói mais.'),
    hold: t('Segure: a ceifada mais forte de todas.'),
    pitch: 0.84,
    steps: [
      step({ damage: 1.08, advance: 38, cooldown: 0.35, hitstun: 17, tip: { size: 24, damage: 1.15 }, trail: 'scythe', clip: { frames: [0, 0, 1, 2, 2, 3], hit: 3, until: 4, speed: 0.8 } }),
      step({ damage: 1.2, advance: 38, cooldown: 0.37, hitstun: 18, tip: { size: 24, damage: 1.15 }, trail: 'scythe', clip: { frames: [6, 6, 3, 4, 4, 6], hit: 3, until: 4, speed: 0.8 } }),
      finisher({ damage: 1.5, reach: 8, advance: 64, cooldown: 0.39, tip: { size: 24, damage: 1.15 }, trail: 'scythe', clip: { frames: [1, 0, 0, 1, 5, 5, 6, 7], hit: 4, until: 5, speed: 0.9 } }),
    ],
    charged: [half({ damage: 2, trail: 'thrust' }), full({ damage: 2.9, reach: 18, trail: 'thrust' })],
    chargedNames: [t('CEIFADA!'), t('CEIFADA FINAL!')],
  },
  // Controla o espaço: varre os dois lados, junta o bando e depois joga longe
  musg: {
    name: t('CORRENTEZA'),
    text: t('Varre frente e costas. Puxa duas vezes e depois joga longe.'),
    hold: t('Segure: tromba d’água que empurra tudo.'),
    pitch: 0.94,
    steps: [
      step({ behind: 48, advance: 40, cooldown: 0.28, shove: -190, trail: 'current', clip: { frames: [0, 0, 1, 3, 3, 6], hit: 3, until: 4, speed: 0.9 } }),
      step({ damage: 1.12, behind: 48, advance: 40, cooldown: 0.28, shove: -190, trail: 'current', clip: { frames: [6, 6, 1, 4, 4, 6], hit: 3, until: 4, speed: 0.9 } }),
      finisher({ damage: 1.5, reach: 8, behind: 52, advance: 60, cooldown: 0.28, knockback: 1.9, shove: 340, trail: 'current', clip: { frames: [6, 0, 1, 5, 5, 6, 7], hit: 3, until: 4 } }),
    ],
    charged: [
      half({ damage: 1.7, knockback: 2.2, shove: 330, advance: 60, armor: 18, trail: 'water' }),
      full({ damage: 2.35, knockback: 2.2, shove: 460, advance: 80, armor: 28, trail: 'water' }),
    ],
    chargedNames: [t('JATO D’ÁGUA!'), t('TROMBA D’ÁGUA!')],
  },
  // Cola e não solta: rápido, curto, sempre andando para a frente
  curupira: {
    name: t('FÚRIA DA ONÇA'),
    text: t('O mais rápido e o mais curto. Cola no inimigo e não solta.'),
    hold: t('Segure: pisada que levanta dos dois lados.'),
    pitch: 1.16,
    steps: [
      step({ damage: 0.88, advance: 104, cooldown: 0.19, knockback: 0.7, trail: 'claw', clip: { frames: [0, 0, 1, 1, 2, 3, 4], hit: 2, until: 3 } }),
      step({ damage: 0.98, advance: 104, cooldown: 0.19, knockback: 0.7, trail: 'claw', clip: { frames: [0, 0, 1, 1, 2, 3, 4], hit: 2, until: 3 } }),
      finisher({ damage: 1.42, reach: 8, advance: 170, cooldown: 0.2, knockback: 1.3, trail: 'claw', clip: { frames: [0, 0, 1, 1, 2, 3, 4], hit: 2, until: 3 } }),
    ],
    charged: [
      half({ damage: 1.6, reach: 14, behind: 70, advance: 0, knockback: 0.7, lift: -205, trail: 'stomp' }),
      full({ damage: 2.25, reach: 24, behind: 80, advance: 0, knockback: 0.7, lift: -250, trail: 'stomp' }),
    ],
    chargedNames: [t('PISADA!'), t('PISADA FEROZ!')],
  },
  // Bate e sai: o terceiro golpe abre distância para a magia
  cuca: {
    name: t('GARRA E FEITIÇO'),
    text: t('Arranha duas vezes e recua, abrindo espaço para a magia.'),
    hold: t('Segure: feitiço que acerta de longe.'),
    pitch: 1.04,
    steps: [
      step({ advance: 60, cooldown: 0.26, trail: 'scratch', clip: { frames: [0, 0, 1, 2, 2, 7], hit: 3, until: 4 } }),
      step({ damage: 1.12, advance: 60, cooldown: 0.26, trail: 'scratch', clip: { frames: [4, 4, 0, 3, 3, 7], hit: 3, until: 4 } }),
      finisher({ damage: 1.5, advance: 40, cooldown: 0.27, knockback: 1.85, recoil: 250, trail: 'scratch', clip: { frames: [4, 4, 0, 5, 5, 6, 7], hit: 3, until: 4 } }),
    ],
    charged: [
      half({ damage: 1.5, reach: 46, advance: 0, knockback: 1.1, trail: 'blast' }),
      full({ damage: 2.1, reach: 64, advance: 0, knockback: 1.3, trail: 'blast' }),
    ],
    chargedNames: [t('FEITIÇO!'), t('FEITIÇO CHEIO!')],
  },
};

export const attackStyleOf = (id: CharacterId): AttackStyle => STYLES[id] ?? BASE_STYLE;

/** Golpe em andamento: o que ele faz, o que a folha mostra e quem já levou. */
export interface AttackSwing {
  hit: AttackHit;
  /** Já saiu e ainda corta */
  live: boolean;
  seen: Set<string>;
  /** Acerta quem estiver no alcance agora. Existe depois do quadro do golpe. */
  sweep?: () => void;
}

export const newSwing = (hit: AttackHit): AttackSwing => ({ hit, live: false, seen: new Set() });
