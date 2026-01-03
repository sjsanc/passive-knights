// Ability Service - Logic for ability validation, targeting, casting, and cooldowns

import type { CombatEntity } from '../types/combat'
import type {
  AbilityDefinition,
  AbilitiesData,
  TargetingType,
  CastingState,
} from '../types/abilities'
import type { ResourceType } from '../types/actions'
import { executeActionSequence, applyActionResult, type ActionResult } from './actionService'
import { CONFIG } from '../config'

// In-memory cache of ability definitions
let abilitiesCache: Map<string, AbilityDefinition> = new Map()

// Base resource regeneration rates (per second)
// Lazy evaluation to ensure CONFIG is initialized
function getBaseRegen(): Record<ResourceType, number> {
  return {
    mana: CONFIG.ABILITY_MANA_REGEN_BASE,
    rage: CONFIG.ABILITY_RAGE_REGEN_BASE,
    energy: CONFIG.ABILITY_ENERGY_REGEN_BASE,
    none: 0,
  }
}

/**
 * Initialize the ability service with loaded ability definitions
 */
export function initializeAbilities(abilities: AbilitiesData): void {
  abilitiesCache = new Map(abilities.map((a) => [a.id, a]))
}

/**
 * Get an ability definition by ID
 */
export function getAbilityDefinition(id: string): AbilityDefinition | undefined {
  return abilitiesCache.get(id)
}

/**
 * Check if an entity has enough resources for an ability
 */
export function hasResource(
  entity: CombatEntity,
  type: ResourceType,
  amount: number
): boolean {
  switch (type) {
    case 'mana':
      return entity.currentMana >= amount
    case 'rage':
      return entity.currentRage >= amount
    case 'energy':
      return entity.currentEnergy >= amount
    case 'none':
      return true
  }
}

/**
 * Consume resource for an ability
 */
export function consumeResource(
  entity: CombatEntity,
  type: ResourceType,
  amount: number
): void {
  switch (type) {
    case 'mana':
      entity.currentMana = Math.max(0, entity.currentMana - amount)
      break
    case 'rage':
      entity.currentRage = Math.max(0, entity.currentRage - amount)
      break
    case 'energy':
      entity.currentEnergy = Math.max(0, entity.currentEnergy - amount)
      break
  }
}

/**
 * Regenerate resources for an entity (called each tick)
 */
export function regenResources(entity: CombatEntity, deltaMs: number): void {
  const seconds = deltaMs / 1000

  // Mana regen (base + intellect scaling)
  if (entity.maxMana > 0) {
    const manaRegen = getBaseRegen().mana + entity.intellect * CONFIG.ABILITY_MANA_REGEN_PER_INTELLECT
    entity.currentMana = Math.min(entity.maxMana, entity.currentMana + manaRegen * seconds)
  }

  // Energy regen (flat rate)
  if (entity.maxEnergy > 0) {
    entity.currentEnergy = Math.min(
      entity.maxEnergy,
      entity.currentEnergy + getBaseRegen().energy * seconds
    )
  }

  // Rage decays out of combat (not implemented here - handled separately)
}

/**
 * Generate rage from damage dealt/taken
 */
export function generateRage(
  entity: CombatEntity,
  damageDealt: number,
  damageTaken: number
): void {
  if (entity.maxRage <= 0) return

  const rageFromDealt = Math.floor(damageDealt * CONFIG.ABILITY_RAGE_FROM_DAMAGE_DEALT)
  const rageFromTaken = Math.floor(damageTaken * CONFIG.ABILITY_RAGE_FROM_DAMAGE_TAKEN)
  entity.currentRage = Math.min(entity.maxRage, entity.currentRage + rageFromDealt + rageFromTaken)
}

/**
 * Check if weapon requirement is met
 */
function meetsWeaponRequirement(
  entity: CombatEntity,
  requirement: AbilityDefinition['weaponRequirement']
): boolean {
  switch (requirement) {
    case 'none':
      return true
    case 'any':
      return true // Any weapon works
    case 'melee':
      return !entity.isRanged
    case 'ranged':
      return entity.isRanged
  }
}

/**
 * Get ability cooldown instance for an entity
 */
function getAbilityCooldown(
  entity: CombatEntity,
  abilityId: string
): { instance: typeof entity.abilityCooldowns[0]; index: number } | null {
  const index = entity.abilityCooldowns.findIndex((a) => a.abilityId === abilityId)
  if (index === -1) return null
  return { instance: entity.abilityCooldowns[index], index }
}

/**
 * Check if an ability can be used
 */
export function canUseAbility(
  entity: CombatEntity,
  abilityId: string,
  allKnights: CombatEntity[],
  allEnemies: CombatEntity[]
): { canUse: boolean; reason?: string } {
  const definition = getAbilityDefinition(abilityId)
  if (!definition) {
    return { canUse: false, reason: 'ability_not_found' }
  }

  // Check if currently casting
  if (entity.casting) {
    return { canUse: false, reason: 'already_casting' }
  }

  // Check cooldown
  const cooldownState = getAbilityCooldown(entity, abilityId)
  if (cooldownState && cooldownState.instance.currentCooldown > 0) {
    return { canUse: false, reason: 'on_cooldown' }
  }

  // Check resource
  if (!hasResource(entity, definition.resourceType, definition.resourceCost)) {
    return { canUse: false, reason: 'insufficient_resource' }
  }

  // Check weapon requirement
  if (!meetsWeaponRequirement(entity, definition.weaponRequirement)) {
    return { canUse: false, reason: 'wrong_weapon' }
  }

  // Check if valid targets exist
  const targets = resolveTargets(entity, definition.targeting, definition.maxTargets ?? 1, allKnights, allEnemies)
  if (targets.length === 0) {
    return { canUse: false, reason: 'no_valid_target' }
  }

  return { canUse: true }
}

/**
 * Resolve targets based on targeting type
 */
export function resolveTargets(
  source: CombatEntity,
  targeting: TargetingType,
  maxTargets: number,
  allKnights: CombatEntity[],
  allEnemies: CombatEntity[]
): CombatEntity[] {
  const allies = source.isKnight
    ? allKnights.filter((k) => k.state !== 'dead')
    : allEnemies.filter((e) => e.state !== 'dead')

  const enemies = source.isKnight
    ? allEnemies.filter((e) => e.state !== 'dead')
    : allKnights.filter((k) => k.state !== 'dead')

  switch (targeting) {
    case 'current_target': {
      // Find source's current target or nearest enemy
      if (source.targetId) {
        const target = enemies.find((e) => e.id === source.targetId)
        if (target) return [target]
      }
      // Fall back to nearest enemy
      if (enemies.length > 0) {
        return [findNearest(source, enemies)]
      }
      return []
    }

    case 'self':
      return [source]

    case 'lowest_hp_ally': {
      if (allies.length === 0) return []
      const sorted = [...allies].sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)
      return sorted.slice(0, maxTargets)
    }

    case 'lowest_hp_enemy': {
      if (enemies.length === 0) return []
      const sorted = [...enemies].sort((a, b) => a.currentHp / a.maxHp - b.currentHp / b.maxHp)
      return sorted.slice(0, maxTargets)
    }

    case 'random_ally': {
      if (allies.length === 0) return []
      const shuffled = [...allies].sort(() => Math.random() - 0.5)
      return shuffled.slice(0, maxTargets)
    }

    case 'random_enemy': {
      if (enemies.length === 0) return []
      const shuffled = [...enemies].sort(() => Math.random() - 0.5)
      return shuffled.slice(0, maxTargets)
    }

    case 'all_allies':
      return allies.slice(0, maxTargets)

    case 'all_enemies':
      return enemies.slice(0, maxTargets)

    default:
      return []
  }
}

/**
 * Find nearest entity to source
 */
function findNearest(source: CombatEntity, entities: CombatEntity[]): CombatEntity {
  let nearest = entities[0]
  let nearestDist = Infinity

  for (const entity of entities) {
    const dx = entity.position.x - source.position.x
    const dy = entity.position.y - source.position.y
    const dist = Math.sqrt(dx * dx + dy * dy)
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = entity
    }
  }

  return nearest
}

/**
 * Begin casting an ability (or execute immediately if instant)
 */
export function beginAbility(
  entity: CombatEntity,
  abilityId: string,
  targets: CombatEntity[]
): CastingState | null {
  const definition = getAbilityDefinition(abilityId)
  if (!definition) return null

  // Consume resource upfront
  consumeResource(entity, definition.resourceType, definition.resourceCost)

  // Set cooldown
  let cooldownState = getAbilityCooldown(entity, abilityId)
  if (!cooldownState) {
    // Add new cooldown entry
    entity.abilityCooldowns.push({
      abilityId,
      currentCooldown: definition.cooldown,
    })
  } else {
    cooldownState.instance.currentCooldown = definition.cooldown
  }

  // If instant (no cast time), execute immediately
  if (!definition.castTime || definition.castTime <= 0) {
    return null // No casting state needed
  }

  // Start casting
  const castingState: CastingState = {
    abilityId,
    elapsed: 0,
    totalCastTime: definition.castTime,
    targetIds: targets.map((t) => t.id),
  }

  entity.casting = castingState
  return castingState
}

/**
 * Execute an ability immediately (for instant abilities or when cast completes)
 */
export function executeAbility(
  entity: CombatEntity,
  abilityId: string,
  targets: CombatEntity[],
  allEntities: CombatEntity[]
): ActionResult {
  const definition = getAbilityDefinition(abilityId)
  if (!definition) {
    return {
      damageDealt: new Map(),
      healingDone: new Map(),
      effectsApplied: [],
      resourcesRestored: new Map(),
      resurrections: [],
    }
  }

  // Execute the action sequence
  const result = executeActionSequence(definition.actions, entity, targets)

  // Apply the results to entities
  applyActionResult(result, allEntities)

  return result
}

/**
 * Process casting progress, returns ActionResult when cast completes
 */
export function processCasting(
  entity: CombatEntity,
  deltaMs: number,
  allKnights: CombatEntity[],
  allEnemies: CombatEntity[]
): ActionResult | null {
  if (!entity.casting) return null

  entity.casting.elapsed += deltaMs

  // Check if cast complete
  if (entity.casting.elapsed >= entity.casting.totalCastTime) {
    const abilityId = entity.casting.abilityId
    const targetIds = entity.casting.targetIds

    // Clear casting state
    entity.casting = null

    // Resolve targets (they may have died during cast)
    const allEntities = [...allKnights, ...allEnemies]
    const targets = allEntities.filter(
      (e) => targetIds.includes(e.id) && e.state !== 'dead'
    )

    if (targets.length === 0) {
      // No valid targets left - ability fizzles
      return null
    }

    // Execute the ability
    return executeAbility(entity, abilityId, targets, allEntities)
  }

  return null // Still casting
}

/**
 * Tick all ability cooldowns for an entity
 */
export function tickAbilityCooldowns(entity: CombatEntity, deltaMs: number): void {
  for (const cooldown of entity.abilityCooldowns) {
    if (cooldown.currentCooldown > 0) {
      cooldown.currentCooldown = Math.max(0, cooldown.currentCooldown - deltaMs)
    }
  }
}

/**
 * Cancel current cast (e.g., when entity moves or dies)
 */
export function cancelCast(entity: CombatEntity): void {
  entity.casting = null
}

/**
 * Check if entity is currently casting
 */
export function isCasting(entity: CombatEntity): boolean {
  return entity.casting !== null
}

/**
 * Get remaining cooldown for an ability (0 if ready or not found)
 */
export function getAbilityRemainingCooldown(entity: CombatEntity, abilityId: string): number {
  const cooldownState = getAbilityCooldown(entity, abilityId)
  return cooldownState?.instance.currentCooldown ?? 0
}
