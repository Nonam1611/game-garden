import {
  getElementMatchup,
  getPlantBattleElement,
  getPlantBattleSkills,
  getPlantBattleStats,
  getPlantLevel,
  getPlantSkillLevels,
} from './battle';
import { PLANTS } from './data';
import { getBreakthroughLevel, getEvolutionStars, getTraitLevels } from './engine';
import type {
  BattleElement,
  BattleSkillDef,
  BattleStageDef,
  GameState,
  SkillLevels,
} from './types';

export interface BattleStatuses {
  atkBuffTurns: number;
  defBreakTurns: number;
  atkDownTurns: number;
  burnTurns: number;
  poisonStacks: number;
  poisonTurns: number;
  stunTurns: number;
  spdBuffTurns: number;
  royalStacks: number;
  reviveReady: boolean;
}

export interface BattleUnit {
  uid: string;
  team: 'player' | 'enemy';
  slot: number; // 0..2
  plantId: string;
  name: string;
  element: BattleElement;
  level: number;
  isBoss?: boolean;
  maxHp: number;
  hp: number;
  shield: number;
  atk: number;
  def: number;
  spd: number;
  skills: [BattleSkillDef, BattleSkillDef, BattleSkillDef, BattleSkillDef];
  skillLevels: SkillLevels;
  cooldowns: [number, number, number, number]; // turns left per skill index
  statuses: BattleStatuses;
  alive: boolean;
}

export interface BattleLogEntry {
  id: number;
  turn: number;
  text: string;
  tone: 'neutral' | 'player' | 'enemy' | 'adv' | 'dis' | 'heal' | 'win' | 'lose';
}

export interface BattleSession {
  stage: BattleStageDef;
  turn: number;
  maxTurns: number;
  energy: number;
  maxEnergy: number;
  units: BattleUnit[];
  turnQueue: string[]; // unit uids ordered by speed for current round
  activeUid: string | null;
  status: 'ongoing' | 'victory' | 'defeat';
  logs: BattleLogEntry[];
  nextLogId: number;
  lastHitUid?: string | null;
  lastEffectText?: string;
  counterHitUid?: string | null;
  counterEffectText?: string;
}

export type BattleActionKind = 'basic' | 'special' | 'active' | 'passive' | 'support';

function emptyStatuses(): BattleStatuses {
  return {
    atkBuffTurns: 0,
    defBreakTurns: 0,
    atkDownTurns: 0,
    burnTurns: 0,
    poisonStacks: 0,
    poisonTurns: 0,
    stunTurns: 0,
    spdBuffTurns: 0,
    royalStacks: 0,
    reviveReady: false,
  };
}

/** Internal enemy scaling curve across stages 1..200 (never shown as a player requirement). */
function getEnemyScalingLevel(stage: BattleStageDef): number {
  return Math.max(1, Math.min(100, Math.round(1 + (stage.index - 1) * 0.92)));
}

function getEffectiveSpd(unit: BattleUnit): number {
  return unit.spd * (unit.statuses.spdBuffTurns > 0 ? 1.2 + (unit.skillLevels[3] - 1) * 0.015 : 1);
}

function buildOrder(units: BattleUnit[]): string[] {
  return units
    .filter((u) => u.alive)
    .sort((a, b) => getEffectiveSpd(b) - getEffectiveSpd(a) || (a.team === 'player' ? -1 : 1) || a.slot - b.slot)
    .map((u) => u.uid);
}

function pushLog(
  session: BattleSession,
  text: string,
  tone: BattleLogEntry['tone'] = 'neutral'
): BattleSession {
  const entry: BattleLogEntry = {
    id: session.nextLogId,
    turn: session.turn,
    text,
    tone,
  };
  return {
    ...session,
    nextLogId: session.nextLogId + 1,
    logs: [entry, ...session.logs].slice(0, 40),
  };
}

function cloneUnits(units: BattleUnit[]): BattleUnit[] {
  return units.map((u) => ({
    ...u,
    cooldowns: [...u.cooldowns] as [number, number, number, number],
    statuses: { ...u.statuses },
  }));
}

export function createBattleSession(
  state: GameState,
  stage: BattleStageDef,
  deckIds: string[]
): BattleSession {
  const validDeck = deckIds.filter((id) => Boolean(PLANTS[id])).slice(0, 3);
  const playerUnits: BattleUnit[] = validDeck.map((pid, idx) => {
    const lv = getPlantLevel(state, pid);
    const skLvs = getPlantSkillLevels(state, pid);
    const skills = getPlantBattleSkills(pid, skLvs);
    const stats = getPlantBattleStats(
      pid,
      lv,
      getTraitLevels(state, pid),
      getBreakthroughLevel(state, pid),
      getEvolutionStars(state, pid),
      skLvs
    );
    const passive = skills[2];
    const hasRootPassive = passive.name.includes('Rễ Bám Đất');
    const hasRevivePassive = passive.name.includes('Bất Diệt');
    const hpBoost = hasRootPassive ? 1.12 + (skLvs[2] - 1) * 0.02 : 1;
    const maxHp = Math.round(stats.hp * hpBoost);
    return {
      uid: `p_${idx}`,
      team: 'player',
      slot: idx,
      plantId: pid,
      name: PLANTS[pid]?.n || pid,
      element: getPlantBattleElement(pid),
      level: lv,
      maxHp,
      hp: maxHp,
      shield: 0,
      atk: stats.atk,
      def: stats.def,
      spd: stats.spd,
      skills,
      skillLevels: skLvs,
      cooldowns: [0, 0, 0, 0],
      statuses: {
        ...emptyStatuses(),
        reviveReady: hasRevivePassive,
      },
      alive: true,
    };
  });

  const enemyLv = getEnemyScalingLevel(stage);
  const enemySkLv = Math.max(1, Math.min(10, Math.ceil(stage.chapter * 0.8)));
  const enemySkLvs: SkillLevels = [enemySkLv, enemySkLv, enemySkLv, enemySkLv];

  const enemyUnits: BattleUnit[] = stage.enemies.map((eid, idx) => {
    const isBossSlot = Boolean(stage.isBoss) && idx === 0;
    const skills = getPlantBattleSkills(eid, enemySkLvs);
    const baseStats = getPlantBattleStats(eid, enemyLv, [0, 0, 0, 0, 0, 0, 0, 0], 0, 0, enemySkLvs);
    const stageEase = Math.min(1, 0.78 + (stage.index - 1) * 0.012);
    const prestigeMult = stage.index > 100 ? 1 + (stage.index - 100) * 0.0085 : 1;
    const hpMult = (isBossSlot ? 1.45 : 0.9) * stageEase * prestigeMult;
    const atkMult = (isBossSlot ? 1.2 : 0.85) * stageEase * prestigeMult;
    const defMult = (isBossSlot ? 1.15 : 0.84) * stageEase * (1 + Math.max(0, stage.index - 100) * 0.004);
    const maxHp = Math.max(75, Math.round(baseStats.hp * hpMult));
    const startCds: [number, number, number, number] = isBossSlot
      ? [1, 0, 0, 1]
      : [1, 0, 0, 1];
    return {
      uid: `e_${idx}`,
      team: 'enemy',
      slot: idx,
      plantId: eid,
      name: `${isBossSlot ? 'Trùm ' : ''}${PLANTS[eid]?.n || eid}`,
      element: getPlantBattleElement(eid),
      level: enemyLv,
      isBoss: isBossSlot,
      maxHp,
      hp: maxHp,
      shield: stage.chapter === 6 || stage.chapter === 16 ? Math.round(maxHp * 0.16) : 0,
      atk: Math.max(12, Math.round(baseStats.atk * atkMult)),
      def: Math.max(6, Math.round(baseStats.def * defMult)),
      spd: Math.max(55, Math.round(baseStats.spd * (isBossSlot ? 1.04 : 0.92))),
      skills,
      skillLevels: enemySkLvs,
      cooldowns: startCds,
      statuses: emptyStatuses(),
      alive: true,
    };
  });

  const units = [...playerUnits, ...enemyUnits];
  const queue = buildOrder(units);
  let session: BattleSession = {
    stage,
    turn: 1,
    maxTurns: stage.turnsLimit,
    energy: 3,
    maxEnergy: 6,
    units,
    turnQueue: queue.slice(1),
    activeUid: queue[0] || null,
    status: 'ongoing',
    logs: [],
    nextLogId: 1,
    lastHitUid: null,
    lastEffectText: '',
    counterHitUid: null,
    counterEffectText: '',
  };

  session = pushLog(session, `Bắt đầu ${stage.name}! (${stage.turnsLimit} lượt)`, 'neutral');
  return applyStartOfTurn(session);
}

function applyDamage(
  attacker: BattleUnit,
  defender: BattleUnit,
  powerPct: number,
  ignoreDefRatio = 0
): { damage: number; matchupLabel: string; status: 'advantage' | 'disadvantage' | 'neutral'; revived: boolean } {
  const effectiveAtk =
    attacker.atk *
    (attacker.statuses.atkBuffTurns > 0 ? 1.24 : 1) *
    (attacker.statuses.atkDownTurns > 0 ? 0.82 : 1);
  const effectiveDef =
    defender.def *
    (1 - ignoreDefRatio) *
    (defender.statuses.defBreakTurns > 0 ? 0.8 : 1);
  const defMitigation = 100 / (100 + Math.max(0, effectiveDef) * 0.65);
  const matchup = getElementMatchup(attacker.element, defender.element);
  const variance = 0.95 + Math.random() * 0.1;
  // Passive: Vỏ Cây Cứng Cáp (reduce damage taken when HP < 50%)
  const barkMult =
    defender.skills[2].name.includes('Vỏ Cây') && defender.hp < defender.maxHp * 0.5
      ? Math.max(0.7, 1 - (0.1 + (defender.skillLevels[2] - 1) * 0.015))
      : 1;
  const rawDmg = effectiveAtk * (powerPct / 100) * defMitigation * matchup.mult * variance * barkMult;
  const damage = Math.max(5, Math.round(rawDmg));

  let remaining = damage;
  if (defender.shield > 0) {
    const absorbed = Math.min(defender.shield, remaining);
    defender.shield -= absorbed;
    remaining -= absorbed;
  }
  defender.hp = Math.max(0, defender.hp - remaining);

  let revived = false;
  if (defender.hp <= 0) {
    if (defender.statuses.reviveReady) {
      defender.statuses.reviveReady = false;
      defender.hp = Math.max(1, Math.round(defender.maxHp * 0.12));
      defender.shield += Math.round(defender.maxHp * 0.2);
      revived = true;
    } else {
      defender.alive = false;
    }
  }
  return { damage, matchupLabel: matchup.label, status: matchup.status, revived };
}

/** Surviving, non-stunned enemies can counterattack right after being hit by the player. */
function tryEnemyCounterattack(
  session: BattleSession,
  attacker: BattleUnit,
  candidates: BattleUnit[]
): BattleSession {
  if (attacker.team !== 'player' || !attacker.alive) return session;
  const eligible = candidates
    .filter((e) => e.team === 'enemy' && e.alive && e.statuses.stunTurns <= 0)
    .sort((a, b) => (a.isBoss ? -1 : b.isBoss ? 1 : b.spd - a.spd));
  if (eligible.length === 0) return session;

  const responder = eligible[0];
  let chance = responder.isBoss ? 0.45 : 0.28;
  if (responder.element === 'Hỏa' || responder.element === 'Phong') chance += 0.1;
  if (Math.random() > chance) return session;

  const powerPct = responder.isBoss ? 70 : 60;
  const counterHit = applyDamage(responder, attacker, powerPct);
  const next: BattleSession = {
    ...session,
    counterHitUid: attacker.uid,
    counterEffectText: `Phản đòn -${counterHit.damage}`,
  };
  return pushLog(
    next,
    `↩ ${responder.name} phản đòn ${attacker.name}: -${counterHit.damage} HP${counterHit.status !== 'neutral' ? ` · ${counterHit.matchupLabel}` : ''}${counterHit.revived ? ' · Bất Diệt kích hoạt!' : ''}`,
    'enemy'
  );
}

/** Passive: Phấn Hoa Phản Kích (30%+ chance to counter for 45%+ ATK when hit). */
function tryPassivePollenCounters(
  session: BattleSession,
  attacker: BattleUnit,
  defenders: BattleUnit[]
): BattleSession {
  let next = session;
  for (const defender of defenders) {
    if (!attacker.alive || !defender.alive) break;
    if (defender.uid === attacker.uid || defender.team === attacker.team) continue;
    if (!defender.skills[2].name.includes('Phấn Hoa Phản Kích')) continue;
    const chance = Math.min(0.65, 0.3 + (defender.skillLevels[2] - 1) * 0.03);
    if (Math.random() > chance) continue;
    const powerPct = 45 + (defender.skillLevels[2] - 1) * 3;
    const counter = applyDamage(defender, attacker, powerPct);
    if (!next.counterHitUid) {
      next = {
        ...next,
        counterHitUid: attacker.uid,
        counterEffectText: `Phấn hoa -${counter.damage}`,
      };
    }
    next = pushLog(
      next,
      `✦ ${defender.name} kích hoạt [Phấn Hoa Phản Kích] lên ${attacker.name}: -${counter.damage} HP${counter.revived ? ' · Bất Diệt kích hoạt!' : ''}`,
      defender.team === 'player' ? 'player' : 'enemy'
    );
  }
  return next;
}

function checkOutcome(session: BattleSession): BattleSession {
  const playersAlive = session.units.some((u) => u.team === 'player' && u.alive);
  const enemiesAlive = session.units.some((u) => u.team === 'enemy' && u.alive);
  if (!enemiesAlive) {
    return pushLog({ ...session, status: 'victory', activeUid: null }, 'Chiến thắng! Đã hạ gục toàn bộ đội hình đối thủ!', 'win');
  }
  if (!playersAlive) {
    return pushLog({ ...session, status: 'defeat', activeUid: null }, 'Thất bại! Đội hình của bạn đã ngã xuống.', 'lose');
  }
  if (session.turn > session.maxTurns) {
    return pushLog({ ...session, status: 'defeat', activeUid: null }, `Hết ${session.maxTurns} lượt mà chưa hạ hết địch!`, 'lose');
  }
  return session;
}

function applyStartOfTurn(session: BattleSession): BattleSession {
  if (session.status !== 'ongoing' || !session.activeUid) return session;
  const units = cloneUnits(session.units);
  const unit = units.find((u) => u.uid === session.activeUid);
  if (!unit || !unit.alive) {
    return advanceToNextUnit({ ...session, units });
  }

  let next = { ...session, units };
  // Tick cooldowns down by 1
  unit.cooldowns = [
    Math.max(0, unit.cooldowns[0] - 1),
    Math.max(0, unit.cooldowns[1] - 1),
    0,
    Math.max(0, unit.cooldowns[3] - 1),
  ];

  // Player gains +1 energy per own turn
  if (unit.team === 'player') {
    next.energy = Math.min(next.maxEnergy, next.energy + 1);
  }

  // Passive: Quang Hợp Siêu Tốc
  if (unit.skills[2].name.includes('Quang Hợp')) {
    const heal = Math.round(unit.maxHp * (0.05 + (unit.skillLevels[2] - 1) * 0.008));
    unit.hp = Math.min(unit.maxHp, unit.hp + heal);
    if (unit.team === 'player' && Math.random() < 0.35) {
      next.energy = Math.min(next.maxEnergy, next.energy + 1);
    }
  }

  // Burn & Poison DoT
  if (unit.statuses.burnTurns > 0) {
    const dmg = Math.max(4, Math.round(unit.maxHp * 0.06));
    unit.hp = Math.max(0, unit.hp - dmg);
    unit.statuses.burnTurns--;
    next = pushLog(next, `${unit.name} chịu ${dmg} sát thương Thiêu Đốt.`, unit.team === 'enemy' ? 'player' : 'enemy');
  }
  if (unit.hp > 0 && unit.statuses.poisonTurns > 0 && unit.statuses.poisonStacks > 0) {
    const dmg = Math.max(4, Math.round(unit.maxHp * 0.045 * unit.statuses.poisonStacks));
    unit.hp = Math.max(0, unit.hp - dmg);
    unit.statuses.poisonTurns--;
    if (unit.statuses.poisonTurns <= 0) unit.statuses.poisonStacks = 0;
    next = pushLog(next, `${unit.name} chịu ${dmg} sát thương Độc.`, unit.team === 'enemy' ? 'player' : 'enemy');
  }

  // Decrement buff/debuff turns
  if (unit.statuses.atkBuffTurns > 0) unit.statuses.atkBuffTurns--;
  if (unit.statuses.defBreakTurns > 0) unit.statuses.defBreakTurns--;
  if (unit.statuses.atkDownTurns > 0) unit.statuses.atkDownTurns--;
  if (unit.statuses.spdBuffTurns > 0) unit.statuses.spdBuffTurns--;

  if (unit.hp <= 0) {
    if (unit.statuses.reviveReady) {
      unit.statuses.reviveReady = false;
      unit.hp = Math.max(1, Math.round(unit.maxHp * 0.12));
      unit.shield += Math.round(unit.maxHp * 0.2);
      next = pushLog(next, `✦ ${unit.name} thoát chết nhờ [Hạt Giống Bất Diệt] (nhận lá chắn)!`, 'heal');
    } else {
      unit.alive = false;
      next = pushLog(next, `${unit.name} bị hạ gục bởi hiệu ứng xấu!`, 'neutral');
      next = checkOutcome(next);
      if (next.status !== 'ongoing') return next;
      return advanceToNextUnit(next);
    }
  }

  // Stun skips turn
  if (unit.statuses.stunTurns > 0) {
    unit.statuses.stunTurns--;
    next = pushLog(next, `${unit.name} bị trói chân, bỏ qua lượt!`, 'neutral');
    return advanceToNextUnit(next);
  }

  return next;
}

function advanceToNextUnit(session: BattleSession): BattleSession {
  const checked = checkOutcome(session);
  if (checked.status !== 'ongoing') return checked;

  const units = checked.units;
  let queue = checked.turnQueue.filter((uid) => units.some((u) => u.uid === uid && u.alive));
  let turn = checked.turn;

  if (queue.length === 0) {
    turn += 1;
    // Biome Chapter 4 ambient poison every 3 turns on player team
    let ambient = { ...checked, turn };
    if (turn > ambient.maxTurns) {
      return checkOutcome(ambient);
    }
    queue = buildOrder(units);
    if ((ambient.stage.chapter === 4 || ambient.stage.chapter === 14) && turn % 3 === 0) {
      const uClone = cloneUnits(ambient.units);
      for (const u of uClone) {
        if (u.alive && u.team === 'player') {
          u.statuses.poisonStacks = Math.min(3, u.statuses.poisonStacks + 1);
          u.statuses.poisonTurns = Math.max(u.statuses.poisonTurns, 2);
        }
      }
      ambient = pushLog(
        { ...ambient, units: uClone },
        ambient.stage.chapter === 14 ? 'Đầm độc tung 1 tầng Độc nhẹ!' : 'Rừng nấm tung 1 tầng Độc nhẹ!',
        'enemy'
      );
    }
    ambient = {
      ...ambient,
      activeUid: queue[0] || null,
      turnQueue: queue.slice(1),
    };
    return applyStartOfTurn(ambient);
  }

  const nextUid = queue[0];
  return applyStartOfTurn({
    ...checked,
    activeUid: nextUid,
    turnQueue: queue.slice(1),
  });
}

export function canUseSkill(
  session: BattleSession,
  unit: BattleUnit,
  kind: BattleActionKind
): boolean {
  if (session.status !== 'ongoing') return false;
  if (kind === 'basic') return true;
  if (kind === 'passive') return false;
  const idx = kind === 'special' ? 0 : kind === 'active' ? 1 : 3;
  const sk = unit.skills[idx];
  if (unit.cooldowns[idx] > 0) return false;
  if (unit.team === 'player' && session.energy < sk.energyCost) return false;
  return true;
}

export function executeBattleAction(
  session: BattleSession,
  kind: BattleActionKind,
  targetUid?: string
): BattleSession {
  if (session.status !== 'ongoing' || !session.activeUid) return session;
  const units = cloneUnits(session.units);
  const actor = units.find((u) => u.uid === session.activeUid);
  if (!actor || !actor.alive) return advanceToNextUnit({ ...session, units });
  if (!canUseSkill(session, actor, kind)) return session;

  let next: BattleSession = {
    ...session,
    units,
    lastHitUid: null,
    lastEffectText: '',
    counterHitUid: null,
    counterEffectText: '',
  };
  const enemies = units.filter((u) => u.team !== actor.team && u.alive);
  const allies = units.filter((u) => u.team === actor.team && u.alive);
  if (enemies.length === 0) return checkOutcome(next);

  const primaryTarget =
    enemies.find((e) => e.uid === targetUid) ||
    enemies.sort((a, b) => a.hp - b.hp)[0];

  const actorTone = actor.team === 'player' ? 'player' : 'enemy';

  if (kind === 'basic') {
    const hit = applyDamage(actor, primaryTarget, 100);
    if (actor.team === 'player') next.energy = Math.min(next.maxEnergy, next.energy + 1);
    next.lastHitUid = primaryTarget.uid;
    next.lastEffectText = `-${hit.damage}`;
    next = pushLog(
      next,
      `${actor.name} đánh thường ${primaryTarget.name}: -${hit.damage} HP${hit.status !== 'neutral' ? ` · ${hit.matchupLabel}` : ''}${actor.team === 'player' ? ' (+1 NL)' : ''}${hit.revived ? ' · Bất Diệt kích hoạt!' : ''}`,
      hit.status === 'advantage' ? 'adv' : hit.status === 'disadvantage' ? 'dis' : actorTone
    );
    next = tryPassivePollenCounters(next, actor, [primaryTarget]);
    next = tryEnemyCounterattack(next, actor, [primaryTarget]);
  } else if (kind === 'active') {
    const sk = actor.skills[1];
    if (actor.team === 'player') next.energy -= sk.energyCost;
    actor.cooldowns[1] = sk.cooldown;
    const hit = applyDamage(actor, primaryTarget, sk.powerPct || 120, actor.element === 'Thánh' ? 0.2 : 0);
    if (actor.element === 'Hỏa') primaryTarget.statuses.burnTurns = Math.max(primaryTarget.statuses.burnTurns, 1);
    if (actor.element === 'Độc') {
      primaryTarget.statuses.poisonStacks = Math.min(3, primaryTarget.statuses.poisonStacks + 1);
      primaryTarget.statuses.poisonTurns = Math.max(primaryTarget.statuses.poisonTurns, 2);
    }
    if (actor.element === 'Thủy') primaryTarget.statuses.defBreakTurns = Math.max(primaryTarget.statuses.defBreakTurns, 2);
    if (actor.element === 'Thánh') primaryTarget.statuses.atkDownTurns = Math.max(primaryTarget.statuses.atkDownTurns, 1);
    next.lastHitUid = primaryTarget.uid;
    next.lastEffectText = `-${hit.damage}`;
    next = pushLog(
      next,
      `${actor.name} dùng [${sk.name}] lên ${primaryTarget.name}: -${hit.damage} HP${hit.status !== 'neutral' ? ` · ${hit.matchupLabel}` : ''}${hit.revived ? ' · Bất Diệt kích hoạt!' : ''}`,
      hit.status === 'advantage' ? 'adv' : actorTone
    );
    next = tryPassivePollenCounters(next, actor, [primaryTarget]);
    next = tryEnemyCounterattack(next, actor, [primaryTarget]);
  } else if (kind === 'support') {
    const sk = actor.skills[3];
    const lvMult = 1 + (actor.skillLevels[3] - 1) * 0.12;
    if (actor.team === 'player') next.energy -= sk.energyCost;
    actor.cooldowns[3] = sk.cooldown;

    const lowest = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (sk.name.includes('Mưa Phùn') || sk.name.includes('Thanh Lọc')) {
      const targetAll = sk.name.includes('Thanh Lọc');
      for (const a of targetAll ? allies : [lowest]) {
        const heal = Math.round(a.maxHp * (targetAll ? 0.1 : 0.18) * lvMult);
        a.hp = Math.min(a.maxHp, a.hp + heal);
        if (targetAll) {
          a.statuses.burnTurns = 0;
          a.statuses.poisonStacks = 0;
          a.statuses.poisonTurns = 0;
          a.statuses.atkDownTurns = 0;
          a.statuses.defBreakTurns = 0;
        }
      }
      next.lastHitUid = lowest.uid;
      next.lastEffectText = targetAll ? 'Thanh lọc!' : '+HP';
      next = pushLog(
        next,
        `${actor.name} dùng [${sk.name}] ${targetAll ? 'thanh tẩy & hồi nhẹ cả đội' : `hồi máu cho ${lowest.name}`}!`,
        'heal'
      );
    } else if (sk.name.includes('Lá Chắn')) {
      for (const a of allies) {
        a.shield += Math.round(a.maxHp * 0.18 * lvMult);
      }
      next.lastHitUid = actor.uid;
      next.lastEffectText = '+Khiên';
      next = pushLog(next, `${actor.name} dùng [${sk.name}] tạo lá chắn cho cả đội!`, 'heal');
    } else if (sk.name.includes('Gió Mát')) {
      const ally = allies.find((a) => a.uid === targetUid) || allies[0];
      ally.statuses.spdBuffTurns = Math.max(ally.statuses.spdBuffTurns, 2);
      if (actor.team === 'player') next.energy = Math.min(next.maxEnergy, next.energy + 1);
      next.lastHitUid = ally.uid;
      next.lastEffectText = '+SPD & +1 NL';
      next = pushLog(next, `${actor.name} dùng [${sk.name}] tăng SPD cho ${ally.name}${actor.team === 'player' ? ' (+1 NL)' : ''}!`, 'heal');
    } else if (sk.name.includes('Cộng Hưởng')) {
      const queuedAlly = allies.find((a) => next.turnQueue[0] === a.uid && a.uid !== actor.uid);
      const ally =
        allies.find((a) => a.uid === targetUid && a.uid !== actor.uid) ||
        queuedAlly ||
        allies.find((a) => a.uid !== actor.uid) ||
        actor;
      const reduceBy = 1 + Math.floor((actor.skillLevels[3] - 1) / 5);
      ally.cooldowns[1] = Math.max(0, ally.cooldowns[1] - reduceBy);
      next.lastHitUid = ally.uid;
      next.lastEffectText = `-${reduceBy} CD`;
      next = pushLog(next, `${actor.name} dùng [${sk.name}] giảm ${reduceBy} lượt hồi chiêu Chủ động cho ${ally.name}!`, 'heal');
    } else {
      const ally = allies.find((a) => a.uid === targetUid) || allies[0];
      ally.statuses.atkBuffTurns = Math.max(ally.statuses.atkBuffTurns, 2);
      next.lastHitUid = ally.uid;
      next.lastEffectText = '+ATK';
      next = pushLog(next, `${actor.name} dùng [${sk.name}] tăng ATK cho ${ally.name}!`, 'heal');
    }
  } else if (kind === 'special') {
    const sk = actor.skills[0];
    if (actor.team === 'player') next.energy -= sk.energyCost;
    actor.cooldowns[0] = sk.cooldown;

    const isAoe = !sk.name.includes('Liên Trảm') && !sk.name.includes('Hỏa Ngục');
    const targets = isAoe ? enemies : [primaryTarget];
    const ignoreDef = actor.element === 'Thánh' ? 0.35 : actor.element === 'Quang' ? 0.25 : 0;
    let totalDmg = 0;

    for (const t of targets) {
      const hit = applyDamage(actor, t, (sk.powerPct || 195) * (isAoe ? 0.85 : 1), ignoreDef);
      totalDmg += hit.damage;
      if (actor.element === 'Hỏa') t.statuses.burnTurns = Math.max(t.statuses.burnTurns, 2);
      if (actor.element === 'Độc') {
        t.statuses.poisonStacks = Math.min(3, t.statuses.poisonStacks + 2);
        t.statuses.poisonTurns = Math.max(t.statuses.poisonTurns, 3);
      }
      if (actor.element === 'Mộc' && Math.random() < 0.45) t.statuses.stunTurns = Math.max(t.statuses.stunTurns, 1);
      if (actor.element === 'Thủy') t.statuses.atkDownTurns = Math.max(t.statuses.atkDownTurns, 2);
    }

    if (actor.element === 'Mộc' || actor.element === 'Thủy' || actor.element === 'Thánh') {
      const healPct = actor.element === 'Thánh' ? 0.2 : 0.14;
      for (const a of actor.element === 'Thánh' ? allies : [actor]) {
        a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * healPct));
      }
    }
    if (actor.element === 'Quang' && actor.team === 'player') {
      next.energy = Math.min(next.maxEnergy, next.energy + 1);
    }

    next.lastHitUid = targets[0]?.uid || null;
    next.lastEffectText = `-${totalDmg}`;
    next = pushLog(
      next,
      `★ ${actor.name} tung Tuyệt Kỹ [${sk.name}] gây tổng ${totalDmg} sát thương${isAoe ? ' toàn sân' : ` lên ${primaryTarget.name}`}!`,
      'adv'
    );
    // Passive: Khí Chất Vương Giả (boost ATK +10% whenever an ally uses a Special skill, capped at 5 stacks)
    for (const a of allies) {
      if (a.uid === actor.uid || !a.skills[2].name.includes('Khí Chất Vương Giả')) continue;
      if (a.statuses.royalStacks >= 5) continue;
      a.statuses.royalStacks += 1;
      a.atk = Math.round(a.atk * (1.1 + (a.skillLevels[2] - 1) * 0.01));
      next = pushLog(next, `✦ ${a.name} kích hoạt [Khí Chất Vương Giả] (+ATK tầng ${a.statuses.royalStacks}/5)!`, actorTone);
    }
    next = tryPassivePollenCounters(next, actor, targets);
    next = tryEnemyCounterattack(next, actor, targets);
  }

  return advanceToNextUnit(next);
}

/** Smart AI selector for enemies (or player Auto-Battle). */
export function pickAutoAction(
  session: BattleSession,
  unit: BattleUnit
): { kind: BattleActionKind; targetUid?: string } {
  const allies = session.units.filter((u) => u.team === unit.team && u.alive);
  const enemies = session.units.filter((u) => u.team !== unit.team && u.alive);
  const lowestAlly = [...allies].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  const bestEnemy = [...enemies].sort((a, b) => {
    const advA = getElementMatchup(unit.element, a.element).mult;
    const advB = getElementMatchup(unit.element, b.element).mult;
    return advB - advA || a.hp - b.hp;
  })[0];

  if (lowestAlly && lowestAlly.hp / lowestAlly.maxHp < 0.55 && canUseSkill(session, unit, 'support')) {
    return { kind: 'support', targetUid: lowestAlly.uid };
  }
  if (canUseSkill(session, unit, 'special') && (unit.team === 'player' ? session.energy >= 3 : true)) {
    return { kind: 'special', targetUid: bestEnemy?.uid };
  }
  if (canUseSkill(session, unit, 'active') && (unit.team === 'player' ? session.energy >= 2 : true)) {
    return { kind: 'active', targetUid: bestEnemy?.uid };
  }
  return { kind: 'basic', targetUid: bestEnemy?.uid };
}
