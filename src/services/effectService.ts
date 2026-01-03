// Effect Service - Core logic for the effect system

import type { CombatEntity } from '../types/combat'
import type {
  EffectDefinition,
  EffectInstance,
  EffectTrigger,
  EffectsData,
} from '../types/effects'

// Parameters passed when applying an effect (calculated by actionService)
export interface EffectApplicationParams {
  duration?: number // override duration
  damagePerTick?: number // calculated damage (base + scaling)
  healPerTick?: number // calculated healing (base + scaling)
}

// In-memory cache of effect definitions (set during game initialization)
let effectsCache: Map<string, EffectDefinition> = new Map()

/**
 * Initialize the effect service with loaded effect definitions
 */
export function initializeEffects(effects: EffectsData): void {
  effectsCache = new Map(effects.map((e) => [e.id, e]))
}

/**
 * Get an effect definition by ID
 */
export function getEffectDefinition(effectId: string): EffectDefinition | undefined {
  return effectsCache.get(effectId)
}

/**
 * Apply an effect to a target entity
 * Handles stacking behavior (refresh, stack, independent, override)
 * @param params - Optional calculated values (damage/healing with scaling applied)
 */
export function applyEffect(
  target: CombatEntity,
  effectId: string,
  sourceEntityId: string,
  sourceItemId?: string,
  params?: EffectApplicationParams
): void {
  const definition = getEffectDefinition(effectId)
  if (!definition) {
    console.warn(`Effect definition not found: ${effectId}`)
    return
  }

  // Determine duration: params override > definition default > fallback
  const duration = params?.duration ?? definition.duration ?? 0

  const existingIndex = target.activeEffects.findIndex((e) => e.effectId === effectId)
  const existing = existingIndex >= 0 ? target.activeEffects[existingIndex] : null

  switch (definition.stackBehavior) {
    case 'refresh':
      // Reset duration, keep stacks at 1
      if (existing) {
        existing.remainingDuration = duration
        existing.sourceEntityId = sourceEntityId
        if (sourceItemId) existing.sourceItemId = sourceItemId
        // Update damage/healing if new params provided
        if (params?.damagePerTick !== undefined) existing.damagePerTick = params.damagePerTick
        if (params?.healPerTick !== undefined) existing.healPerTick = params.healPerTick
      } else {
        target.activeEffects.push(createEffectInstance(effectId, sourceEntityId, definition, sourceItemId, params))
      }
      break

    case 'stack':
      // Add a stack (up to max), reset duration
      if (existing) {
        existing.stacks = Math.min(existing.stacks + 1, definition.maxStacks)
        existing.remainingDuration = duration
        existing.sourceEntityId = sourceEntityId
        if (sourceItemId) existing.sourceItemId = sourceItemId
        // For stacking effects, we keep the original damage values (stacks multiply in processEffects)
      } else {
        target.activeEffects.push(createEffectInstance(effectId, sourceEntityId, definition, sourceItemId, params))
      }
      break

    case 'independent':
      // Add as new separate instance (no limit check for now)
      target.activeEffects.push(createEffectInstance(effectId, sourceEntityId, definition, sourceItemId, params))
      break

    case 'override':
      // Remove existing, add new
      if (existingIndex >= 0) {
        target.activeEffects.splice(existingIndex, 1)
      }
      target.activeEffects.push(createEffectInstance(effectId, sourceEntityId, definition, sourceItemId, params))
      break
  }
}

/**
 * Create a new effect instance
 */
function createEffectInstance(
  effectId: string,
  sourceEntityId: string,
  definition: EffectDefinition,
  sourceItemId?: string,
  params?: EffectApplicationParams
): EffectInstance {
  // Use params values if provided, otherwise fall back to definition defaults
  const duration = params?.duration ?? definition.duration ?? 0
  const damagePerTick = params?.damagePerTick ?? definition.damagePerTick
  const healPerTick = params?.healPerTick ?? definition.healPerTick

  return {
    effectId,
    sourceEntityId,
    sourceItemId,
    remainingDuration: duration,
    stacks: 1,
    lastTickTime: Date.now(),
    damagePerTick,
    healPerTick,
  }
}

/**
 * Process all active effects on an entity for this tick
 * Returns damage dealt by DoTs (for damage numbers)
 */
export function processEffects(
  entity: CombatEntity,
  deltaMs: number
): { damage: number; healing: number } {
  const now = Date.now()
  let totalDamage = 0
  let totalHealing = 0

  // Process each effect
  for (let i = entity.activeEffects.length - 1; i >= 0; i--) {
    const instance = entity.activeEffects[i]
    const definition = getEffectDefinition(instance.effectId)

    if (!definition) {
      // Remove invalid effects
      entity.activeEffects.splice(i, 1)
      continue
    }

    // Check if it's time to tick
    const timeSinceLastTick = now - instance.lastTickTime
    if (definition.tickInterval > 0 && timeSinceLastTick >= definition.tickInterval) {
      // Calculate ticks that should have happened (usually 1, but handles lag)
      const tickCount = Math.floor(timeSinceLastTick / definition.tickInterval)

      // Apply tick effects
      // Use instance values (calculated at apply time) with fallback to definition defaults
      const damagePerTick = instance.damagePerTick ?? definition.damagePerTick
      const healPerTick = instance.healPerTick ?? definition.healPerTick

      for (let t = 0; t < tickCount; t++) {
        // DoT damage
        if (damagePerTick) {
          const damage = damagePerTick * instance.stacks
          totalDamage += damage
        }

        // HoT healing
        if (healPerTick) {
          const healing = healPerTick * instance.stacks
          totalHealing += healing
        }
      }

      // Update last tick time (snap to intervals to prevent drift)
      instance.lastTickTime = now - (timeSinceLastTick % definition.tickInterval)
    }

    // Reduce remaining duration (skip for permanent effects with duration 0)
    if (instance.remainingDuration > 0) {
      instance.remainingDuration -= deltaMs

      // Remove expired effects
      if (instance.remainingDuration <= 0) {
        entity.activeEffects.splice(i, 1)
      }
    }
  }

  return { damage: totalDamage, healing: totalHealing }
}

/**
 * Get total stat modifiers from all active effects on an entity
 */
export function getEffectModifiers(entity: CombatEntity): {
  armor: number
  armorPercent: number
  damagePercent: number
  damageTakenPercent: number
  movementSpeedPercent: number
  attackSpeedPercent: number
} {
  const totals = {
    armor: 0,
    armorPercent: 0,
    damagePercent: 0,
    damageTakenPercent: 0,
    movementSpeedPercent: 0,
    attackSpeedPercent: 0,
  }

  for (const instance of entity.activeEffects) {
    const definition = getEffectDefinition(instance.effectId)
    if (!definition?.modifiers) continue

    const stacks = instance.stacks
    const mods = definition.modifiers

    if (mods.armor) totals.armor += mods.armor * stacks
    if (mods.armorPercent) totals.armorPercent += mods.armorPercent * stacks
    if (mods.damagePercent) totals.damagePercent += mods.damagePercent * stacks
    if (mods.damageTakenPercent) totals.damageTakenPercent += mods.damageTakenPercent * stacks
    if (mods.movementSpeedPercent) totals.movementSpeedPercent += mods.movementSpeedPercent * stacks
    if (mods.attackSpeedPercent) totals.attackSpeedPercent += mods.attackSpeedPercent * stacks
  }

  return totals
}

/**
 * Process on-hit effect triggers when an entity deals damage
 */
export function processOnHitTriggers(
  triggers: EffectTrigger[],
  attacker: CombatEntity,
  target: CombatEntity,
  sourceItemId?: string
): void {
  for (const trigger of triggers) {
    if (trigger.trigger !== 'onHit') continue

    // Check chance (defaults to 100%)
    const chance = trigger.chance ?? 1
    if (Math.random() > chance) continue

    // Apply the effect to target
    applyEffect(target, trigger.effectId, attacker.id, sourceItemId)
  }
}

/**
 * Check if an entity has a specific effect active
 */
export function hasEffect(entity: CombatEntity, effectId: string): boolean {
  return entity.activeEffects.some((e) => e.effectId === effectId)
}

/**
 * Get the stack count for an effect on an entity (0 if not present)
 */
export function getEffectStacks(entity: CombatEntity, effectId: string): number {
  const instance = entity.activeEffects.find((e) => e.effectId === effectId)
  return instance?.stacks ?? 0
}

/**
 * Remove all effects from an entity (used on death or combat end)
 */
export function clearAllEffects(entity: CombatEntity): void {
  entity.activeEffects = []
}

/**
 * Remove a specific effect from an entity
 */
export function removeEffect(entity: CombatEntity, effectId: string): void {
  const index = entity.activeEffects.findIndex((e) => e.effectId === effectId)
  if (index >= 0) {
    entity.activeEffects.splice(index, 1)
  }
}
