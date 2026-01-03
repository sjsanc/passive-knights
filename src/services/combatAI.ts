// Combat AI Service - Logic for auto-selecting abilities for knights
// Since this is an idle/passive game, knights automatically use their abilities

import type { CombatEntity } from '../types/combat'
import {
  getAbilityDefinition,
  canUseAbility,
  resolveTargets,
} from './abilityService'
import { CONFIG } from '../config'

export interface AbilitySelection {
  abilityId: string
  targets: CombatEntity[]
}

/**
 * Select the best ability for an entity to use this tick
 * Returns null if no ability should be used (will fall back to auto-attack)
 */
export function selectAbility(
  entity: CombatEntity,
  allKnights: CombatEntity[],
  allEnemies: CombatEntity[]
): AbilitySelection | null {
  // Don't use abilities if currently casting
  if (entity.casting) return null

  // Get alive allies and enemies
  const aliveAllies = entity.isKnight
    ? allKnights.filter((k) => k.state !== 'dead')
    : allEnemies.filter((e) => e.state !== 'dead')

  const aliveEnemies = entity.isKnight
    ? allEnemies.filter((e) => e.state !== 'dead')
    : allKnights.filter((k) => k.state !== 'dead')

  // No enemies = no combat abilities needed
  if (aliveEnemies.length === 0) return null

  // Build a list of usable abilities with priority scores
  const candidates: Array<{
    abilityId: string
    targets: CombatEntity[]
    priority: number
  }> = []

  for (const cooldown of entity.abilityCooldowns) {
    const abilityId = cooldown.abilityId
    const result = canUseAbility(entity, abilityId, allKnights, allEnemies)

    if (!result.canUse) continue

    const definition = getAbilityDefinition(abilityId)
    if (!definition) continue

    const targets = resolveTargets(
      entity,
      definition.targeting,
      definition.maxTargets ?? 1,
      allKnights,
      allEnemies
    )

    if (targets.length === 0) continue

    // Calculate priority based on ability type and situation
    const priority = calculateAbilityPriority(
      definition,
      entity,
      targets,
      aliveAllies,
      aliveEnemies
    )

    candidates.push({ abilityId, targets, priority })
  }

  // Sort by priority (higher = better) and pick the best
  candidates.sort((a, b) => b.priority - a.priority)

  // Only use ability if it has positive priority
  if (candidates.length > 0 && candidates[0].priority > 0) {
    return {
      abilityId: candidates[0].abilityId,
      targets: candidates[0].targets,
    }
  }

  return null
}

/**
 * Calculate priority score for an ability based on current combat situation
 * Higher score = more likely to be selected
 */
function calculateAbilityPriority(
  definition: ReturnType<typeof getAbilityDefinition>,
  source: CombatEntity,
  targets: CombatEntity[],
  aliveAllies: CombatEntity[],
  aliveEnemies: CombatEntity[]
): number {
  if (!definition) return 0

  let priority = CONFIG.AI_BASE_ABILITY_PRIORITY // Base priority for any usable ability

  // Analyze the ability's actions
  const hasHealing = definition.actions.some((a) => a.type === 'heal')
  const hasDamage = definition.actions.some((a) => a.type === 'deal_damage')
  const hasEffect = definition.actions.some((a) => a.type === 'apply_effect')

  // Healing priority - increases dramatically when allies are low
  if (hasHealing) {
    const targetHpPercent = targets[0].currentHp / targets[0].maxHp

    if (targetHpPercent <= CONFIG.AI_CRITICAL_HP_THRESHOLD) {
      // Emergency heal - very high priority
      priority += CONFIG.AI_EMERGENCY_HEAL_PRIORITY
    } else if (targetHpPercent <= CONFIG.AI_URGENT_HP_THRESHOLD) {
      // Urgent heal
      priority += CONFIG.AI_URGENT_HEAL_PRIORITY
    } else if (targetHpPercent <= CONFIG.AI_NORMAL_HP_THRESHOLD) {
      // Normal heal
      priority += CONFIG.AI_NORMAL_HEAL_PRIORITY
    } else {
      // Target is healthy - low priority for healing
      priority -= CONFIG.AI_HEALTHY_TARGET_PENALTY
    }

    // Bonus if multiple allies are low
    const lowAllies = aliveAllies.filter((a) => a.currentHp / a.maxHp <= CONFIG.AI_LOW_ALLIES_HP_THRESHOLD)
    priority += lowAllies.length * CONFIG.AI_PRIORITY_PER_LOW_ALLY
  }

  // Damage priority - prefer when enemies are present
  if (hasDamage) {
    priority += CONFIG.AI_DAMAGE_PRIORITY_BONUS

    // Bonus for AoE against multiple enemies
    if (definition.maxTargets && definition.maxTargets > 1) {
      priority += Math.min(aliveEnemies.length - 1, CONFIG.AI_AOE_MAX_ENEMIES) * CONFIG.AI_AOE_PRIORITY_PER_ENEMY
    }

    // Bonus for execute-style abilities (targeting low HP enemies)
    if (definition.targeting === 'lowest_hp_enemy') {
      const targetHpPercent = targets[0].currentHp / targets[0].maxHp
      if (targetHpPercent <= CONFIG.AI_EXECUTE_HP_THRESHOLD) {
        priority += CONFIG.AI_EXECUTE_PRIORITY_BONUS
      }
    }
  }

  // Effect priority - usually moderate
  if (hasEffect && !hasDamage && !hasHealing) {
    priority += CONFIG.AI_EFFECT_PRIORITY_BONUS

    // Check if target already has the effect (avoid wasting resources)
    const effectId = definition.actions.find((a) => a.type === 'apply_effect')?.effectId
    if (effectId && targets[0].activeEffects.some((e) => e.effectId === effectId)) {
      priority -= CONFIG.AI_EXISTING_EFFECT_PENALTY // Reduce priority if effect already active
    }
  }

  // Resource efficiency - prefer abilities when we have plenty of resources
  const resourcePercent = getResourcePercent(source, definition.resourceType)
  if (resourcePercent >= CONFIG.AI_RESOURCE_ABUNDANCE_THRESHOLD) {
    priority += CONFIG.AI_ABUNDANT_RESOURCE_BONUS // Bonus for having plenty of resources
  } else if (resourcePercent <= CONFIG.AI_LOW_RESOURCE_THRESHOLD) {
    priority -= CONFIG.AI_LOW_RESOURCE_PENALTY // Penalty for low resources (conserve for emergencies)
  }

  // Cast time penalty - instant abilities slightly preferred
  if (definition.castTime && definition.castTime > 0) {
    priority -= CONFIG.AI_CAST_TIME_PENALTY
  }

  return priority
}

/**
 * Get resource percentage for an entity
 */
function getResourcePercent(
  entity: CombatEntity,
  resourceType: string
): number {
  switch (resourceType) {
    case 'mana':
      return entity.maxMana > 0 ? entity.currentMana / entity.maxMana : 1
    case 'rage':
      return entity.maxRage > 0 ? entity.currentRage / entity.maxRage : 1
    case 'energy':
      return entity.maxEnergy > 0 ? entity.currentEnergy / entity.maxEnergy : 1
    default:
      return 1
  }
}

/**
 * Initialize ability cooldowns for an entity based on their learned abilities
 */
export function initializeAbilityCooldowns(
  entity: CombatEntity,
  learnedAbilityIds: string[]
): void {
  entity.abilityCooldowns = learnedAbilityIds.map((abilityId) => ({
    abilityId,
    currentCooldown: 0, // Start ready to use
  }))
}
