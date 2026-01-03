// # ===========================================================================
// # ABILITIES
// # These are castable skills that execute sequences of actions such as applying
// # an effect, dealing damage, or healing an ally.
// # ===========================================================================

import { z } from 'zod'
import type { ActionSequence, ResourceType } from './actions'

export type WeaponRequirement = 'melee' | 'ranged' | 'any' | 'none'

export type AbilityRank = 1 | 2 | 3 | 4 | 5

export type TargetingType =
  | 'current_target'  // Attack target (melee/ranged abilities)
  | 'self'            // Self only (self-buffs)
  | 'lowest_hp_ally'  // Healing spells
  | 'lowest_hp_enemy' // Execute abilities
  | 'random_ally'     // Random buff/heal
  | 'random_enemy'    // Random damage
  | 'all_allies'      // AoE heal/buff
  | 'all_enemies'     // AoE damage

export interface AbilityDefinition {
  id: string
  name: string
  description: string
  icon?: string

  baseId: string // Identity for upgrade tracking e.g."fireball" (shared across ranks)
  rank: AbilityRank

  weaponRequirement: WeaponRequirement
  resourceType: ResourceType
  resourceCost: number

  cooldown: number
  castTime?: number // 0 or omit = instant

  targeting: TargetingType
  maxTargets?: number // for AoE abilities, default 1
  range?: number // omit = unlimited

  actions: ActionSequence
}

export interface AbilityInstance {
  abilityId: string
  currentCooldown: number // ms remaining (0 = ready)
}

// Casting state for abilities with cast time
export interface CastingState {
  abilityId: string
  elapsed: number // ms into cast
  totalCastTime: number // total cast time in ms
  targetIds: string[] // target entity IDs (resolved at cast start)
}

// Data loaded from abilities.json
export type AbilitiesData = AbilityDefinition[]

// # ===========================================================================
// # VALIDATOR
// # ===========================================================================

export const abilitySchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  icon: z.string().optional(),
  baseId: z.string(),
  rank: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]),
  weaponRequirement: z.enum(['melee', 'ranged', 'any', 'none']),
  resourceType: z.enum(['mana', 'rage', 'energy', 'none']),
  resourceCost: z.number().min(0),
  cooldown: z.number().min(0),
  castTime: z.number().min(0).optional(),
  targeting: z.enum(['current_target', 'self', 'lowest_hp_ally', 'lowest_hp_enemy', 'random_ally', 'random_enemy', 'all_allies', 'all_enemies']),
  maxTargets: z.number().optional(),
  range: z.number().optional(),
  actions: z.array(z.any()),
})

export const abilitiesDataSchema = z.array(abilitySchema)
