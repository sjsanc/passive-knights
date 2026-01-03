// Consumable Service - Logic for consumable trigger checking and execution

import type { CombatEntity } from '../types/combat'
import type { ConsumableTrigger, Item } from '../types/items'
import type { StaticData } from '../types/staticData'
import { executeActionSequence, applyActionResult, type ActionResult } from './actionService'

/**
 * Check if a consumable should trigger based on current conditions
 */
function shouldTrigger(
  trigger: ConsumableTrigger,
  threshold: number | undefined,
  entity: CombatEntity
): boolean {
  switch (trigger) {
    case 'quest_start':
      // This is handled separately at quest start
      return false

    case 'hp_below': {
      if (threshold === undefined) return false
      const hpPercent = (entity.currentHp / entity.maxHp) * 100
      return hpPercent <= threshold
    }

    case 'mana_below': {
      if (threshold === undefined || entity.maxMana <= 0) return false
      const manaPercent = (entity.currentMana / entity.maxMana) * 100
      return manaPercent <= threshold
    }

    case 'on_death':
      // Handled separately when entity dies
      return false

    default:
      return false
  }
}

/**
 * Execute a consumable on an entity
 */
export function executeConsumable(
  entity: CombatEntity,
  consumableIndex: number,
  item: Item,
  allEntities: CombatEntity[]
): ActionResult | null {
  const consumable = item.components?.consumable
  if (!consumable) return null

  // Check if consumable has charges
  const equipped = entity.equippedConsumables[consumableIndex]
  if (!equipped || equipped.remainingCharges <= 0) return null

  // Execute the action sequence (targets self by default for consumables)
  const result = executeActionSequence(consumable.actions, entity, [entity])

  // Apply the results
  applyActionResult(result, allEntities)

  // Consume a charge
  equipped.remainingCharges -= 1

  return result
}

/**
 * Check and execute consumable triggers for an entity
 * Returns array of action results from any triggered consumables
 */
export function checkConsumableTriggers(
  entity: CombatEntity,
  trigger: ConsumableTrigger,
  staticData: StaticData,
  allEntities: CombatEntity[]
): ActionResult[] {
  const results: ActionResult[] = []

  for (let i = 0; i < entity.equippedConsumables.length; i++) {
    const equipped = entity.equippedConsumables[i]
    if (!equipped || equipped.remainingCharges <= 0) continue

    // Find the item definition
    const item = staticData.items.find((it) => it.id === equipped.itemId)
    if (!item?.components?.consumable) continue

    const consumable = item.components.consumable

    // Check if this trigger matches
    if (consumable.trigger !== trigger) continue

    // Check if trigger condition is met
    if (!shouldTrigger(trigger, consumable.triggerThreshold, entity)) continue

    // Execute the consumable
    const result = executeConsumable(entity, i, item, allEntities)
    if (result) {
      results.push(result)
    }
  }

  return results
}

/**
 * Check and execute on_death consumables (like Ankh of Reincarnation)
 * Called when an entity would die, before finalizing death
 * Returns true if death was prevented
 */
export function checkOnDeathConsumables(
  entity: CombatEntity,
  staticData: StaticData,
  allEntities: CombatEntity[]
): boolean {
  for (let i = 0; i < entity.equippedConsumables.length; i++) {
    const equipped = entity.equippedConsumables[i]
    if (!equipped || equipped.remainingCharges <= 0) continue

    const item = staticData.items.find((it) => it.id === equipped.itemId)
    if (!item?.components?.consumable) continue

    const consumable = item.components.consumable
    if (consumable.trigger !== 'on_death') continue

    // Execute the consumable (which should include a resurrect action)
    const result = executeConsumable(entity, i, item, allEntities)
    if (result && result.resurrections.includes(entity.id)) {
      // Death was prevented
      return true
    }
  }

  return false
}

/**
 * Execute quest_start consumables at the beginning of a quest
 */
export function executeQuestStartConsumables(
  entity: CombatEntity,
  staticData: StaticData,
  allEntities: CombatEntity[]
): ActionResult[] {
  const results: ActionResult[] = []

  for (let i = 0; i < entity.equippedConsumables.length; i++) {
    const equipped = entity.equippedConsumables[i]
    if (!equipped || equipped.remainingCharges <= 0) continue

    const item = staticData.items.find((it) => it.id === equipped.itemId)
    if (!item?.components?.consumable) continue

    const consumable = item.components.consumable
    if (consumable.trigger !== 'quest_start') continue

    const result = executeConsumable(entity, i, item, allEntities)
    if (result) {
      results.push(result)
    }
  }

  return results
}
