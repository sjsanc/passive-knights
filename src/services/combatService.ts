// Combat Service Functions
// Pure functions for combat logic calculations

import type { Knight } from '../types/knight'
import type { QuestWave } from '../types/quests'
import type { StaticData } from '../types/staticData'
import type { Mob } from '../types/mobs'
import type { CombatEntity, Vector2, EntityWeaponConfig } from '../types/combat'
import {
  getWeaponStats,
  calculateTotalArmor,
  getEquippedWeapon,
  getWeaponRange,
  isRangedWeapon,
} from './equipmentService'
import { CONFIG, getBorderSize } from '../config'

// Vector utility functions
export function createVector2(x = 0, y = 0): Vector2 {
  return { x, y }
}

export function distanceBetween(a: Vector2, b: Vector2): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  return Math.sqrt(dx * dx + dy * dy)
}

export function normalizeVector(v: Vector2): Vector2 {
  const len = Math.sqrt(v.x * v.x + v.y * v.y)
  if (len === 0) return { x: 0, y: 0 }
  return { x: v.x / len, y: v.y / len }
}

export function addVectors(a: Vector2, b: Vector2): Vector2 {
  return { x: a.x + b.x, y: a.y + b.y }
}

export function scaleVector(v: Vector2, scalar: number): Vector2 {
  return { x: v.x * scalar, y: v.y * scalar }
}

export function findNearestEnemy(entity: CombatEntity, enemies: CombatEntity[]): CombatEntity | null {
  let nearest: CombatEntity | null = null
  let nearestDist = Infinity

  for (const enemy of enemies) {
    if (enemy.state === 'dead') continue
    const dist = distanceBetween(entity.position, enemy.position)
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = enemy
    }
  }

  return nearest
}

export function isInRange(attacker: CombatEntity, target: CombatEntity, range: number): boolean {
  const distance = distanceBetween(attacker.position, target.position)
  const effectiveRange = range + attacker.collisionRadius + target.collisionRadius
  return distance <= effectiveRange
}

/**
 * Calculate knight HP from stats (simplified formula)
 * Can be expanded when stats system is complete
 */
export function calculateKnightHp(knight: Knight): number {
  // Base HP + strength bonus
  return CONFIG.COMBAT_KNIGHT_BASE_HP + knight.strength * CONFIG.COMBAT_KNIGHT_HP_PER_STRENGTH + knight.level * CONFIG.COMBAT_KNIGHT_HP_PER_LEVEL
}

/**
 * Calculate base damage bonus from knight stats (added to weapon damage)
 */
export function calculateKnightBaseDamage(knight: Knight): number {
  return Math.floor(knight.strength * CONFIG.COMBAT_KNIGHT_DAMAGE_PER_STRENGTH + knight.level * CONFIG.COMBAT_KNIGHT_DAMAGE_PER_LEVEL)
}

/**
 * Get full combat stats for a knight including equipment
 */
export function getKnightCombatStats(
  knight: Knight,
  staticData: StaticData
): {
  minDamage: number
  maxDamage: number
  attackSpeed: number
  armor: number
  preferredRange: number
  isRanged: boolean
} {
  const baseDamage = calculateKnightBaseDamage(knight)
  const weaponStats = getWeaponStats(knight.equipment, staticData)
  const weapon = getEquippedWeapon(knight.equipment, staticData)
  const armor = calculateTotalArmor(knight.equipment, staticData)
  const preferredRange = getWeaponRange(weapon)
  const isRanged = weapon ? isRangedWeapon(weapon.type) : false

  if (weaponStats) {
    // Has weapon equipped
    return {
      minDamage: weaponStats.minDamage + baseDamage,
      maxDamage: weaponStats.maxDamage + baseDamage,
      attackSpeed: weaponStats.attackSpeed,
      armor,
      preferredRange,
      isRanged,
    }
  } else {
    // Unarmed combat
    return {
      minDamage: CONFIG.EQUIPMENT_UNARMED_MIN_DAMAGE + baseDamage,
      maxDamage: CONFIG.EQUIPMENT_UNARMED_MAX_DAMAGE + baseDamage,
      attackSpeed: CONFIG.EQUIPMENT_UNARMED_ATTACK_SPEED,
      armor,
      preferredRange: CONFIG.COMBAT_MELEE_ATTACK_RANGE,
      isRanged: false,
    }
  }
}

/**
 * Build enemy entities from a quest wave with positions
 */
export function buildEnemyEntities(
  wave: QuestWave,
  staticData: StaticData | null,
  questDifficulty: number
): CombatEntity[] {
  if (!staticData) return []

  const entities: CombatEntity[] = []
  let entityIndex = 0

  for (const mobEntry of wave.mobPack.mobs) {
    const mob = staticData.mobs.find((m) => m.id === mobEntry.mobId)
    if (!mob) continue

    // Apply difficulty scaling to mob stats
    const difficultyMultiplier = 1 + (questDifficulty - 1) * CONFIG.COMBAT_DIFFICULTY_MULTIPLIER
    const scaledHp = Math.floor(mob.baseStats.hp * difficultyMultiplier)

    // Determine if this is a ranged mob
    const isRanged = mob.type === 'ranged'

    // Scale primary weapon (ranged for ranged mobs, melee for melee mobs)
    const scaledPrimaryMinDmg = Math.floor(mob.weapon.minDamage * difficultyMultiplier)
    const scaledPrimaryMaxDmg = Math.floor(mob.weapon.maxDamage * difficultyMultiplier)
    const primaryRange = isRanged
      ? (mob.weapon.range ?? CONFIG.COMBAT_RANGED_ATTACK_RANGE)
      : CONFIG.COMBAT_MELEE_ATTACK_RANGE

    // Build melee weapon config (fallback for ranged mobs, or primary for melee mobs)
    let meleeWeapon: EntityWeaponConfig
    if (isRanged && mob.meleeWeapon) {
      // Ranged mob with defined melee fallback
      meleeWeapon = {
        minDamage: Math.floor(mob.meleeWeapon.minDamage * difficultyMultiplier),
        maxDamage: Math.floor(mob.meleeWeapon.maxDamage * difficultyMultiplier),
        attackSpeed: mob.meleeWeapon.attackSpeed,
        range: CONFIG.COMBAT_MELEE_ATTACK_RANGE,
      }
    } else if (isRanged) {
      // Ranged mob without melee weapon - use unarmed
      meleeWeapon = {
        minDamage: CONFIG.EQUIPMENT_UNARMED_MIN_DAMAGE,
        maxDamage: CONFIG.EQUIPMENT_UNARMED_MAX_DAMAGE,
        attackSpeed: CONFIG.EQUIPMENT_UNARMED_ATTACK_SPEED,
        range: CONFIG.COMBAT_MELEE_ATTACK_RANGE,
      }
    } else {
      // Melee mob - primary weapon is melee
      meleeWeapon = {
        minDamage: scaledPrimaryMinDmg,
        maxDamage: scaledPrimaryMaxDmg,
        attackSpeed: mob.weapon.attackSpeed,
        range: CONFIG.COMBAT_MELEE_ATTACK_RANGE,
      }
    }

    // Build ranged weapon config (only for ranged mobs)
    const rangedWeapon: EntityWeaponConfig | undefined = isRanged
      ? {
          minDamage: scaledPrimaryMinDmg,
          maxDamage: scaledPrimaryMaxDmg,
          attackSpeed: mob.weapon.attackSpeed,
          range: primaryRange,
        }
      : undefined

    // Initial weapon stats - ranged mobs start with ranged weapon
    const initialMinDmg = isRanged ? scaledPrimaryMinDmg : meleeWeapon.minDamage
    const initialMaxDmg = isRanged ? scaledPrimaryMaxDmg : meleeWeapon.maxDamage
    const initialAttackSpeed = isRanged ? mob.weapon.attackSpeed : meleeWeapon.attackSpeed
    const avgDamage = Math.floor((initialMinDmg + initialMaxDmg) / 2)

    for (let i = 0; i < mobEntry.count; i++) {
      entities.push({
        id: `enemy-${wave.waveNumber}-${entityIndex}`,
        name: mob.name,
        currentHp: scaledHp,
        maxHp: scaledHp,
        isKnight: false,
        sourceId: mob.id,
        // Position on right side of pathable area (world coordinates with border offset)
        position: { x: getBorderSize() + CONFIG.COMBAT_CANVAS_WIDTH - CONFIG.COMBAT_ENEMY_SPAWN_X_OFFSET, y: getBorderSize() + CONFIG.COMBAT_ENEMY_SPAWN_Y_BASE + entityIndex * CONFIG.COMBAT_ENEMY_SPAWN_Y_SPACING },
        velocity: { x: 0, y: 0 },
        collisionRadius: CONFIG.COMBAT_DEFAULT_COLLISION_RADIUS,
        state: 'idle',
        targetId: null,
        attackCooldown: 0,
        movementSpeed: CONFIG.COMBAT_ENEMY_MOVEMENT_SPEED, // Enemies move slower than knights
        preferredRange: primaryRange,
        orientation: Math.PI, // Facing left (toward knights)
        // Combat stats (initial weapon)
        attackPower: avgDamage,
        attackSpeed: initialAttackSpeed,
        armor: 0, // Mobs have no armor by default (could be added to Mob type later)
        minDamage: initialMinDmg,
        maxDamage: initialMaxDmg,
        // Weapon configs for switching
        isRanged,
        rangedWeapon,
        meleeWeapon,
        // Active effects (empty at spawn)
        activeEffects: [],
        // Resources (enemies don't use resources for now)
        currentMana: 0,
        maxMana: 0,
        currentRage: 0,
        maxRage: 0,
        currentEnergy: 0,
        maxEnergy: 0,
        // Scaling stats
        spellPower: 0,
        spirit: mob.baseStats.spirit,
        intellect: mob.baseStats.intellect,
        // Ability system (enemies don't have abilities yet)
        abilityCooldowns: [],
        casting: null,
        // No consumables for enemies
        equippedConsumables: [],
      })
      entityIndex++
    }
  }

  return entities
}

/**
 * Calculate enemy damage (simplified)
 */
export function calculateEnemyDamage(mob: Mob, questDifficulty: number): number {
  const avgDamage = (mob.weapon.minDamage + mob.weapon.maxDamage) / 2
  const difficultyMultiplier = 1 + (questDifficulty - 1) * CONFIG.COMBAT_DIFFICULTY_MULTIPLIER
  return Math.floor(avgDamage * difficultyMultiplier)
}

/**
 * Calculate knight resources from equipped items
 * Resources come from equipment (rings give mana, talismans give rage, etc.)
 */
export function calculateKnightResources(
  knight: Knight,
  staticData: StaticData
): { maxMana: number; maxRage: number; maxEnergy: number } {
  let maxMana = 0
  let maxRage = 0
  let maxEnergy = 0

  // Sum resource grants from all equipped items
  for (const itemId of Object.values(knight.equipment)) {
    if (!itemId) continue
    const item = staticData.items.find((i) => i.id === itemId)
    if (!item?.components?.resourceGrant) continue

    const grant = item.components.resourceGrant
    switch (grant.resourceType) {
      case 'mana':
        maxMana += grant.amount
        break
      case 'rage':
        maxRage += grant.amount
        break
      case 'energy':
        maxEnergy += grant.amount
        break
    }
  }

  return { maxMana, maxRage, maxEnergy }
}

/**
 * Calculate knight spell power from stats
 */
export function calculateKnightSpellPower(knight: Knight): number {
  // Spell power scales with intellect
  return Math.floor(knight.intellect * CONFIG.COMBAT_SPELLPOWER_PER_INTELLECT)
}
