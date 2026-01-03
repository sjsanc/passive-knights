// Action System Type Definitions
// Actions are primitive behaviors that can be triggered by abilities, consumables, etc.

import type { DamageType } from './effects'

// Primitive action types
export type ActionType =
  | 'deal_damage' // Instant damage to target(s)
  | 'heal' // Instant healing to target(s)
  | 'apply_effect' // Apply an effect from effects.json
  | 'restore_resource' // Restore mana/rage/energy
  | 'resurrect' // Bring back from dead

// Resource types for abilities and items
export type ResourceType = 'mana' | 'rage' | 'energy' | 'none'

// Stat scaling references for damage/healing calculations
export type ScalingStat = 'attackPower' | 'spellPower' | 'spirit' | 'maxHp'

// Scaling configuration
export interface StatScaling {
  stat: ScalingStat
  coefficient: number // e.g., 0.5 = 50% of the stat value
}

// A single action with its parameters
export interface Action {
  type: ActionType

  // For deal_damage
  baseDamage?: number
  damageType?: DamageType
  damageScaling?: StatScaling[]

  // For heal
  baseHealing?: number
  healingScaling?: StatScaling[]
  healPercent?: number // heal % of max HP instead of flat amount

  // For apply_effect
  effectId?: string
  effectChance?: number // 0-1, default 1 (100%)
  effectDuration?: number // ms, overrides definition default
  baseDamagePerTick?: number // base damage before scaling (scaling defined on effect)
  baseHealPerTick?: number // base healing before scaling (scaling defined on effect)

  // For restore_resource
  resourceType?: ResourceType
  resourceAmount?: number

  // For resurrect
  resurrectHpPercent?: number // what % HP to revive with (e.g., 20 = 20%)
}

// Sequence of actions (what abilities/consumables execute)
export type ActionSequence = Action[]
