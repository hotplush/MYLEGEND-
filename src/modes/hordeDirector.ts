import type { DifficultyLevel, FighterActor } from '../types/game';
import { CHARACTERS_DB } from '../data/charactersDb';

/**
 * ============================================================================
 * DIRETOR DA HORDA — organiza o bando para cercar em vez de fazer fila
 * ============================================================================
 * Poucos atacam por vez; os outros esperam em volta e trocam de lado para cercar.
 * Quem está nas costas do jogador ataca primeiro. Voador, atirador e chefe ficam de fora:
 * têm comportamento próprio.
 */
const RULES: Record<DifficultyLevel, { attackers: number; flankers: number }> = {
  normal: { attackers: 4, flankers: 2 },
  hard: { attackers: 5, flankers: 2 },
  insane: { attackers: 6, flankers: 3 },
};
/** Segundos com a vez de atacar antes de passar adiante */
const TURN_SEC = 1.5;
/** Folga além do alcance do jogador, para quem espera */
const RING_GAP = 34;
const SLOT_GAP = 24;

export interface HordeOrder {
  /** Pode atacar agora. Sem a vez, só bate se o jogador chegar perto */
  attack: boolean;
  /** Onde esperar */
  waitX: number;
}

interface Seat {
  turn: number;
  rest: number;
  side: 1 | -1;
}

export class HordeDirector {
  private seats = new WeakMap<FighterActor, Seat>();
  private timer = 0;

  private static managed(mob: FighterActor): boolean {
    const spec = CHARACTERS_DB[mob.characterId];
    return !mob.isBoss && !spec.isFlying && mob.aiProfile !== 'zoner' && mob.state !== 'death';
  }

  public update(mobs: FighterActor[], pick: (mob: FighterActor) => FighterActor, dt: number, difficulty: DifficultyLevel, partners = 0): void {
    for (const mob of mobs) {
      const seat = this.seats.get(mob);
      if (!seat) continue;
      if (seat.turn > 0) {
        seat.turn -= dt;
        // Apanhou ou já bateu: passa a vez
        if (seat.turn <= 0 || mob.state === 'hit' || (mob.state === 'attack' && mob.stateTriggerFired)) {
          seat.turn = 0;
          seat.rest = 0.5;
        }
      } else seat.rest = Math.max(0, seat.rest - dt);
    }
    this.timer -= dt;
    if (this.timer > 0) return;
    this.timer = 0.12;

    const pack = mobs.filter(HordeDirector.managed);
    for (const mob of pack) {
      if (this.seats.has(mob)) continue;
      this.seats.set(mob, { turn: 0, rest: 0, side: mob.x >= pick(mob).x ? 1 : -1 });
    }
    const rule = RULES[difficulty];
    const attackers = rule.attackers + Math.max(0, partners);

    // Cerco: se quase todos estão do mesmo lado, manda os mais leves pelas costas
    const right = pack.filter((m) => this.seats.get(m)!.side === 1);
    const left = pack.filter((m) => this.seats.get(m)!.side === -1);
    const crossing = pack.filter((m) => (m.x >= pick(m).x ? 1 : -1) !== this.seats.get(m)!.side).length;
    if (Math.abs(right.length - left.length) >= 2 && crossing < rule.flankers) {
      const crowd = right.length > left.length ? right : left;
      const light = crowd.filter(
        (m) => this.seats.get(m)!.turn <= 0 && m.y === 0 && m.characterId !== 'bruto' && m.characterId !== 'guarda_lamina'
      );
      const runner = light.sort((a, b) => Math.abs(a.x - pick(a).x) - Math.abs(b.x - pick(b).x))[0];
      if (runner) this.seats.get(runner)!.side = crowd === right ? -1 : 1;
    }

    // Vez de atacar: costas do jogador primeiro, depois quem está mais perto
    let active = pack.filter((m) => this.seats.get(m)!.turn > 0).length;
    const queue = pack
      .filter((m) => {
        const seat = this.seats.get(m)!;
        return seat.turn <= 0 && seat.rest <= 0 && m.hitstunFrames <= 0;
      })
      .map((m) => {
        const foe = pick(m);
        const behind = (m.x - foe.x) * foe.facing < 0;
        return { m, score: Math.abs(m.x - foe.x) - (behind ? 90 : 0) };
      })
      .sort((a, b) => a.score - b.score);
    for (const { m } of queue) {
      if (active >= attackers) break;
      this.seats.get(m)!.turn = TURN_SEC;
      active += 1;
    }
  }

  public orderFor(mob: FighterActor, foe: FighterActor, mobs: FighterActor[]): HordeOrder | null {
    const seat = this.seats.get(mob);
    if (!seat || !HordeDirector.managed(mob)) return null;
    let slot = 0;
    for (const other of mobs) {
      if (other === mob) break;
      const s = this.seats.get(other);
      if (s && s.side === seat.side && s.turn <= 0 && other.state !== 'death') slot += 1;
    }
    const ring = CHARACTERS_DB[foe.characterId].attackRange + RING_GAP + slot * SLOT_GAP;
    return { attack: seat.turn > 0, waitX: foe.x + seat.side * ring };
  }
}
