// Effect System Type Definitions

export type EffectType = 'dot' | 'hot' | 'buff' | 'debuff' | 'control'

export type DamageType = 'physical' | 'nature' | 'fire' | 'frost' | 'arcane' | 'shadow' | 'holy'

export type StackBehavior = 'refresh' | 'stack' | 'independent' | 'override'

export type TriggerType = 'onHit' | 'onTakeDamage' | 'onKill' | 'onCombatStart'

// Stat modifiers applied while effect is active
export interface EffectModifiers {
  armor?: number
  armorPercent?: number
  damagePercent?: number
  damageTakenPercent?: number
  movementSpeedPercent?: number
  attackSpeedPercent?: number
}

// Stat scaling for effect damage/healing
export type EffectScalingStat = 'attackPower' | 'spellPower' | 'spirit' | 'maxHp'

export interface EffectScaling {
  stat: EffectScalingStat
  coefficient: number // e.g., 0.2 = 20% of the stat value added per tick
}

// Effect definition (data-driven, loaded from effects.json)
// This is a TEMPLATE - base damage/healing/duration values are provided by abilities
export interface EffectDefinition {
  id: string
  name: string
  description: string
  type: EffectType

  // Timing (in milliseconds)
  // These are DEFAULTS - abilities can override them
  duration?: number // 0 = permanent (equipment auras)
  tickInterval: number // ms between ticks (e.g., 1000 = every second)

  // Stacking behavior
  stackBehavior: StackBehavior
  maxStacks: number

  // Default damage/healing per tick (can be overridden by abilities)
  damagePerTick?: number
  damageType?: DamageType
  healPerTick?: number

  // Scaling - how this effect scales with stats (defined on effect, not ability)
  damageScaling?: EffectScaling[]
  healingScaling?: EffectScaling[]

  // Stat modifiers (applied while active)
  modifiers?: EffectModifiers

  // Visual (for future UI)
  icon?: string
}

// Runtime instance of an effect on an entity
export interface EffectInstance {
  effectId: string
  sourceEntityId: string // who applied it
  sourceItemId?: string // what weapon/item applied it (for tooltips)

  remainingDuration: number // ms remaining
  stacks: number
  lastTickTime: number // timestamp of last tick

  // Calculated values at application time (includes scaling from source stats)
  // These override the definition's default values
  damagePerTick?: number // calculated damage per tick
  healPerTick?: number // calculated healing per tick
}

// Trigger definition for weapons/items
export interface EffectTrigger {
  trigger: TriggerType
  effectId: string
  chance?: number // 0-1, defaults to 1 (100%)
}

// Type alias for effects data loaded from JSON
export type EffectsData = EffectDefinition[]
