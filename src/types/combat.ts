import type { EffectInstance } from './effects'
import type { AbilityInstance, CastingState } from './abilities'
import type { Projectile } from './projectiles'
import { CONFIG } from '../config'

// Combat Type Definitions

export type CombatPhase = 'idle' | 'fighting' | 'countdown' | 'spawning' | 'victory' | 'defeat'

// Vector2 for position and movement
export interface Vector2 {
  x: number
  y: number
}

// Re-export CONFIG for direct access
export { CONFIG }

// Lazy-evaluated derived constants - computed on first access
// These are imported as getters from config and called when first accessed
let _borderSize: number | null = null
let _worldWidth: number | null = null
let _worldHeight: number | null = null
let _pathableMinX: number | null = null
let _pathableMaxX: number | null = null
let _pathableMinY: number | null = null
let _pathableMaxY: number | null = null

export function getBORDER_SIZE(): number {
  if (_borderSize === null) {
    const config = CONFIG
    _borderSize = config.COMBAT_BORDER_SQUARES * config.COMBAT_GRID_SIZE
  }
  return _borderSize
}

export function getWORLD_WIDTH(): number {
  if (_worldWidth === null) {
    _worldWidth = CONFIG.COMBAT_CANVAS_WIDTH + getBORDER_SIZE() * 2
  }
  return _worldWidth
}

export function getWORLD_HEIGHT(): number {
  if (_worldHeight === null) {
    _worldHeight = CONFIG.COMBAT_CANVAS_HEIGHT + getBORDER_SIZE() * 2
  }
  return _worldHeight
}

export function getPATHABLE_MIN_X(): number {
  if (_pathableMinX === null) {
    _pathableMinX = getBORDER_SIZE()
  }
  return _pathableMinX
}

export function getPATHABLE_MAX_X(): number {
  if (_pathableMaxX === null) {
    _pathableMaxX = getWORLD_WIDTH() - getBORDER_SIZE()
  }
  return _pathableMaxX
}

export function getPATHABLE_MIN_Y(): number {
  if (_pathableMinY === null) {
    _pathableMinY = getBORDER_SIZE()
  }
  return _pathableMinY
}

export function getPATHABLE_MAX_Y(): number {
  if (_pathableMaxY === null) {
    _pathableMaxY = getWORLD_HEIGHT() - getBORDER_SIZE()
  }
  return _pathableMaxY
}

// Entity state for animation/behavior
export type CombatEntityState = 'idle' | 'moving' | 'attacking' | 'dead'

// Weapon configuration for combat entities
export interface EntityWeaponConfig {
  minDamage: number
  maxDamage: number
  attackSpeed: number
  range: number
}

// Floating damage number
export interface DamageNumber {
  id: string
  x: number
  y: number
  damage: number
  createdAt: number
  isCritical?: boolean
}

// Equipped consumable at runtime
export interface EquippedConsumable {
  itemId: string
  remainingCharges: number
}

// Full combat entity with position and movement
export interface CombatEntity {
  id: string
  name: string
  currentHp: number
  maxHp: number
  isKnight: boolean
  sourceId: string
  // Position and movement
  position: Vector2
  velocity: Vector2
  collisionRadius: number
  state: CombatEntityState
  targetId: string | null
  attackCooldown: number
  movementSpeed: number
  preferredRange: number
  // Orientation (radians, 0 = facing right, PI/2 = facing down)
  orientation: number
  // Combat stats (current weapon - switches for ranged entities)
  attackPower: number
  attackSpeed: number // Seconds between attacks (used to calculate cooldown)
  armor: number // Damage reduction stat
  minDamage: number // For damage variance
  maxDamage: number // For damage variance
  // Weapon configurations for ranged entities that can switch weapons
  isRanged: boolean // True if entity prefers ranged combat
  rangedWeapon?: EntityWeaponConfig // Primary ranged weapon (for ranged entities)
  meleeWeapon: EntityWeaponConfig // Melee weapon or unarmed fallback
  // Active effects (DoTs, HoTs, buffs, debuffs)
  activeEffects: EffectInstance[]

  // Resources (runtime state)
  currentMana: number
  maxMana: number
  currentRage: number
  maxRage: number
  currentEnergy: number
  maxEnergy: number

  // Scaling stats
  spellPower: number // For spell damage/healing scaling
  spirit: number // For regen and some healing scaling
  intellect: number // For mana regen scaling

  // Ability system
  abilityCooldowns: AbilityInstance[] // Cooldown state for each learned ability
  casting: CastingState | null // Current casting state (null if not casting)

  // Equipped consumables (copied from knight at combat start)
  equippedConsumables: EquippedConsumable[]
}

export interface CombatState {
  isActive: boolean
  questId: string | null
  partyId: string | null
  phase: CombatPhase
  currentWaveIndex: number
  totalWaves: number
  waveEnemiesTotal: number
  waveEnemiesDefeated: number
  elapsedTime: number
  knightEntities: CombatEntity[]
  enemyEntities: CombatEntity[]
  knightStartPositions: Map<string, Vector2>
  damageNumbers: DamageNumber[]
  activeProjectiles: Projectile[]
  countdownValue: number // 3, 2, 1 countdown between waves
  countdownTimer: number // ms remaining until next countdown tick
}
