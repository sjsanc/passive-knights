// Action Service - Core logic for executing actions
// Actions are the primitive behaviors triggered by abilities, consumables, etc.

import type { CombatEntity } from '../types/combat'
import type { Action, ActionSequence, ResourceType, ScalingStat } from '../types/actions'
import type { EffectScalingStat } from '../types/effects'
import { applyEffect, getEffectDefinition, type EffectApplicationParams } from './effectService'

// Result of executing action(s)
export interface ActionResult {
  damageDealt: Map<string, number> // entityId -> total damage
  healingDone: Map<string, number> // entityId -> total healing
  effectsApplied: Array<{ targetId: string; effectId: string }>
  resourcesRestored: Map<string, { type: ResourceType; amount: number }>
  resurrections: string[] // entity IDs revived
}

// Create an empty action result
function createEmptyResult(): ActionResult {
  return {
    damageDealt: new Map(),
    healingDone: new Map(),
    effectsApplied: [],
    resourcesRestored: new Map(),
    resurrections: [],
  }
}

// Merge two action results
function mergeResults(a: ActionResult, b: ActionResult): ActionResult {
  const result = createEmptyResult()

  // Merge damage
  for (const [id, dmg] of a.damageDealt) {
    result.damageDealt.set(id, (result.damageDealt.get(id) ?? 0) + dmg)
  }
  for (const [id, dmg] of b.damageDealt) {
    result.damageDealt.set(id, (result.damageDealt.get(id) ?? 0) + dmg)
  }

  // Merge healing
  for (const [id, heal] of a.healingDone) {
    result.healingDone.set(id, (result.healingDone.get(id) ?? 0) + heal)
  }
  for (const [id, heal] of b.healingDone) {
    result.healingDone.set(id, (result.healingDone.get(id) ?? 0) + heal)
  }

  // Merge effects
  result.effectsApplied = [...a.effectsApplied, ...b.effectsApplied]

  // Merge resources
  for (const [id, res] of a.resourcesRestored) {
    result.resourcesRestored.set(id, res)
  }
  for (const [id, res] of b.resourcesRestored) {
    result.resourcesRestored.set(id, res)
  }

  // Merge resurrections
  result.resurrections = [...a.resurrections, ...b.resurrections]

  return result
}

/**
 * Get a stat value from a combat entity for scaling calculations
 */
function getStatValue(entity: CombatEntity, stat: ScalingStat | EffectScalingStat): number {
  switch (stat) {
    case 'attackPower':
      return entity.attackPower
    case 'spellPower':
      return entity.spellPower ?? 0
    case 'spirit':
      return entity.spirit ?? 0
    case 'maxHp':
      return entity.maxHp
    default:
      return 0
  }
}

/**
 * Calculate damage from an action, including scaling
 */
export function calculateDamage(action: Action, source: CombatEntity): number {
  if (action.type !== 'deal_damage') return 0

  let damage = action.baseDamage ?? 0

  // Apply stat scaling
  if (action.damageScaling) {
    for (const scaling of action.damageScaling) {
      const statValue = getStatValue(source, scaling.stat)
      damage += Math.floor(statValue * scaling.coefficient)
    }
  }

  return Math.max(0, damage)
}

/**
 * Calculate healing from an action, including scaling
 */
export function calculateHealing(
  action: Action,
  source: CombatEntity,
  target: CombatEntity
): number {
  if (action.type !== 'heal') return 0

  // Percentage-based healing
  if (action.healPercent !== undefined) {
    return Math.floor(target.maxHp * (action.healPercent / 100))
  }

  // Flat healing with scaling
  let healing = action.baseHealing ?? 0

  if (action.healingScaling) {
    for (const scaling of action.healingScaling) {
      const statValue = getStatValue(source, scaling.stat)
      healing += Math.floor(statValue * scaling.coefficient)
    }
  }

  return Math.max(0, healing)
}

/**
 * Execute a single action against target(s)
 */
export function executeAction(
  action: Action,
  source: CombatEntity,
  targets: CombatEntity[]
): ActionResult {
  const result = createEmptyResult()

  switch (action.type) {
    case 'deal_damage': {
      const damage = calculateDamage(action, source)
      for (const target of targets) {
        if (target.state === 'dead') continue
        result.damageDealt.set(target.id, damage)
      }
      break
    }

    case 'heal': {
      for (const target of targets) {
        if (target.state === 'dead') continue
        const healing = calculateHealing(action, source, target)
        result.healingDone.set(target.id, healing)
      }
      break
    }

    case 'apply_effect': {
      if (!action.effectId) break

      const chance = action.effectChance ?? 1
      const effectDef = getEffectDefinition(action.effectId)

      // Calculate effect parameters with scaling from effect definition
      const effectParams: EffectApplicationParams = {}

      if (action.effectDuration !== undefined) {
        effectParams.duration = action.effectDuration
      }

      // Calculate damage per tick with scaling (scaling defined on effect)
      if (action.baseDamagePerTick !== undefined) {
        let damage = action.baseDamagePerTick
        if (effectDef?.damageScaling) {
          for (const scaling of effectDef.damageScaling) {
            const statValue = getStatValue(source, scaling.stat)
            damage += Math.floor(statValue * scaling.coefficient)
          }
        }
        effectParams.damagePerTick = Math.max(0, damage)
      }

      // Calculate healing per tick with scaling (scaling defined on effect)
      if (action.baseHealPerTick !== undefined) {
        let healing = action.baseHealPerTick
        if (effectDef?.healingScaling) {
          for (const scaling of effectDef.healingScaling) {
            const statValue = getStatValue(source, scaling.stat)
            healing += Math.floor(statValue * scaling.coefficient)
          }
        }
        effectParams.healPerTick = Math.max(0, healing)
      }

      for (const target of targets) {
        if (target.state === 'dead') continue

        // Roll for effect chance
        if (Math.random() <= chance) {
          applyEffect(target, action.effectId, source.id, undefined, effectParams)
          result.effectsApplied.push({
            targetId: target.id,
            effectId: action.effectId,
          })
        }
      }
      break
    }

    case 'restore_resource': {
      if (!action.resourceType || action.resourceType === 'none') break

      const amount = action.resourceAmount ?? 0
      for (const target of targets) {
        if (target.state === 'dead') continue
        result.resourcesRestored.set(target.id, {
          type: action.resourceType,
          amount,
        })
      }
      break
    }

    case 'resurrect': {
      const hpPercent = action.resurrectHpPercent ?? 20
      for (const target of targets) {
        // Only resurrect dead targets
        if (target.state !== 'dead') continue
        result.resurrections.push(target.id)
        // The actual resurrection (setting HP, state) is handled by the caller
        // We just record the healing amount based on hp percent
        const healAmount = Math.floor(target.maxHp * (hpPercent / 100))
        result.healingDone.set(target.id, healAmount)
      }
      break
    }
  }

  return result
}

/**
 * Execute a sequence of actions against target(s)
 */
export function executeActionSequence(
  actions: ActionSequence,
  source: CombatEntity,
  targets: CombatEntity[]
): ActionResult {
  let combinedResult = createEmptyResult()

  for (const action of actions) {
    const result = executeAction(action, source, targets)
    combinedResult = mergeResults(combinedResult, result)
  }

  return combinedResult
}

/**
 * Apply an action result to entities (mutates entities)
 * Returns damage numbers to display
 */
export function applyActionResult(
  result: ActionResult,
  allEntities: CombatEntity[]
): Array<{ entityId: string; amount: number; type: 'damage' | 'heal' }> {
  const displayNumbers: Array<{ entityId: string; amount: number; type: 'damage' | 'heal' }> = []
  const entityMap = new Map(allEntities.map((e) => [e.id, e]))

  // Apply damage
  for (const [entityId, damage] of result.damageDealt) {
    const entity = entityMap.get(entityId)
    if (!entity || entity.state === 'dead') continue

    entity.currentHp = Math.max(0, entity.currentHp - damage)
    displayNumbers.push({ entityId, amount: damage, type: 'damage' })

    if (entity.currentHp <= 0) {
      entity.state = 'dead'
    }
  }

  // Apply healing
  for (const [entityId, healing] of result.healingDone) {
    const entity = entityMap.get(entityId)
    if (!entity) continue

    // Handle resurrection case
    if (result.resurrections.includes(entityId)) {
      entity.state = 'idle'
      entity.currentHp = healing // Set HP to the resurrection amount
    } else if (entity.state !== 'dead') {
      // Normal healing
      entity.currentHp = Math.min(entity.maxHp, entity.currentHp + healing)
    }

    displayNumbers.push({ entityId, amount: healing, type: 'heal' })
  }

  // Apply resource restoration
  for (const [entityId, { type, amount }] of result.resourcesRestored) {
    const entity = entityMap.get(entityId)
    if (!entity || entity.state === 'dead') continue

    switch (type) {
      case 'mana':
        entity.currentMana = Math.min(entity.maxMana, entity.currentMana + amount)
        break
      case 'rage':
        entity.currentRage = Math.min(entity.maxRage, entity.currentRage + amount)
        break
      case 'energy':
        entity.currentEnergy = Math.min(entity.maxEnergy, entity.currentEnergy + amount)
        break
    }
  }

  return displayNumbers
}
