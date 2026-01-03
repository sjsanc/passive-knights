import { z } from 'zod'

export interface GameConfig {
  knight: {
    baseHireCost: number
    baseHireIncrease: number
  }
  party: {
    maxParties: number
    maxKnightsPerParty: number
  }

  // Combat - Canvas and Movement
  COMBAT_CANVAS_HEIGHT: number
  COMBAT_CANVAS_WIDTH: number
  COMBAT_DEFAULT_MOVEMENT_SPEED: number
  COMBAT_DEFAULT_COLLISION_RADIUS: number
  COMBAT_GRID_SIZE: number
  COMBAT_BORDER_SQUARES: number
  COMBAT_MELEE_ATTACK_RANGE: number
  COMBAT_POLEARM_ATTACK_RANGE: number
  COMBAT_RANGED_ATTACK_RANGE: number
  COMBAT_BOW_ATTACK_RANGE: number
  COMBAT_TICK_RATE: number
  COMBAT_RETURN_DURATION: number

  // Combat - Knight Stats
  COMBAT_KNIGHT_BASE_HP: number
  COMBAT_KNIGHT_HP_PER_STRENGTH: number
  COMBAT_KNIGHT_HP_PER_LEVEL: number
  COMBAT_KNIGHT_DAMAGE_PER_STRENGTH: number
  COMBAT_KNIGHT_DAMAGE_PER_LEVEL: number
  COMBAT_SPELLPOWER_PER_INTELLECT: number

  // Combat - Enemy Stats
  COMBAT_DIFFICULTY_MULTIPLIER: number
  COMBAT_ENEMY_SPAWN_X_OFFSET: number
  COMBAT_ENEMY_SPAWN_Y_BASE: number
  COMBAT_ENEMY_SPAWN_Y_SPACING: number
  COMBAT_ENEMY_MOVEMENT_SPEED: number
  COMBAT_TURN_SPEED: number

  // Combat - Timing and Effects
  COMBAT_COUNTDOWN_VALUE: number
  COMBAT_COUNTDOWN_TIMER: number
  COMBAT_DAMAGE_NUMBER_EXPIRATION: number
  COMBAT_KNIGHT_SPAWN_X_OFFSET: number
  COMBAT_KNIGHT_SPAWN_Y_BASE: number
  COMBAT_KNIGHT_SPAWN_Y_SPACING: number
  COMBAT_CRIT_CHANCE: number
  COMBAT_CRIT_MULTIPLIER: number
  COMBAT_HP_CONSUMABLE_THRESHOLD: number
  COMBAT_MANA_CONSUMABLE_THRESHOLD: number

  // Projectile
  PROJECTILE_ARROW_SPEED: number
  PROJECTILE_BOLT_SPEED: number
  PROJECTILE_MAGIC_SPEED: number
  PROJECTILE_LIFETIME: number
  PROJECTILE_COLLISION_RADIUS: number

  // AI - Ability Priority
  AI_BASE_ABILITY_PRIORITY: number
  AI_CRITICAL_HP_THRESHOLD: number
  AI_EMERGENCY_HEAL_PRIORITY: number
  AI_URGENT_HP_THRESHOLD: number
  AI_URGENT_HEAL_PRIORITY: number
  AI_NORMAL_HP_THRESHOLD: number
  AI_NORMAL_HEAL_PRIORITY: number
  AI_HEALTHY_TARGET_PENALTY: number
  AI_LOW_ALLIES_HP_THRESHOLD: number
  AI_PRIORITY_PER_LOW_ALLY: number
  AI_DAMAGE_PRIORITY_BONUS: number
  AI_AOE_MAX_ENEMIES: number
  AI_AOE_PRIORITY_PER_ENEMY: number
  AI_EXECUTE_HP_THRESHOLD: number
  AI_EXECUTE_PRIORITY_BONUS: number
  AI_EFFECT_PRIORITY_BONUS: number
  AI_EXISTING_EFFECT_PENALTY: number
  AI_RESOURCE_ABUNDANCE_THRESHOLD: number
  AI_ABUNDANT_RESOURCE_BONUS: number
  AI_LOW_RESOURCE_THRESHOLD: number
  AI_LOW_RESOURCE_PENALTY: number
  AI_CAST_TIME_PENALTY: number

  // Ability - Resource Regeneration
  ABILITY_MANA_REGEN_BASE: number
  ABILITY_RAGE_REGEN_BASE: number
  ABILITY_ENERGY_REGEN_BASE: number
  ABILITY_MANA_REGEN_PER_INTELLECT: number
  ABILITY_RAGE_FROM_DAMAGE_DEALT: number
  ABILITY_RAGE_FROM_DAMAGE_TAKEN: number

  // Equipment
  EQUIPMENT_ARMOR_REDUCTION_BASE: number
  EQUIPMENT_DEFAULT_ATTACK_COOLDOWN: number
  EQUIPMENT_UNARMED_ATTACK_SPEED: number
  EQUIPMENT_UNARMED_MIN_DAMAGE: number
  EQUIPMENT_UNARMED_MAX_DAMAGE: number

  // Quest - Type Configuration
  QUEST_ERRAND_WAVES: number
  QUEST_ERRAND_REWARD_MULTIPLIER: number
  QUEST_ERRAND_XP_MULTIPLIER: number
  QUEST_SORTIE_WAVES: number
  QUEST_SORTIE_REWARD_MULTIPLIER: number
  QUEST_SORTIE_XP_MULTIPLIER: number
  QUEST_SOJOURN_WAVES: number
  QUEST_SOJOURN_REWARD_MULTIPLIER: number
  QUEST_SOJOURN_XP_MULTIPLIER: number
  QUEST_VOYAGE_WAVES: number
  QUEST_VOYAGE_REWARD_MULTIPLIER: number
  QUEST_VOYAGE_XP_MULTIPLIER: number

  // Quest - Rewards
  QUEST_GOLD_PER_WAVE: number
  QUEST_BASE_XP: number
  QUEST_XP_PER_DIFFICULTY: number
  QUEST_GOLD_VARIANCE_MIN: number
  QUEST_GOLD_VARIANCE_MAX: number

  // Game State
  GAME_INITIAL_GOLD: number
  GAME_INITIAL_ALLOWED_PARTIES: number
  GAME_NEW_KNIGHTS_COUNT: number
  GAME_DEFAULT_QUEST_COUNT: number
}

// Validation Schema
export const gameConfigSchema = z.object({
  knight: z.object({
    baseHireCost: z.number().min(0),
    baseHireIncrease: z.number().min(0),
  }),
  party: z.object({
    maxParties: z.number().min(1),
    maxKnightsPerParty: z.number().min(1),
  }),

  COMBAT_CANVAS_HEIGHT: z.number().positive(),
  COMBAT_CANVAS_WIDTH: z.number().positive(),
  COMBAT_DEFAULT_MOVEMENT_SPEED: z.number().positive(),
  COMBAT_DEFAULT_COLLISION_RADIUS: z.number().positive(),
  COMBAT_GRID_SIZE: z.number().positive(),
  COMBAT_BORDER_SQUARES: z.number().min(0),
  COMBAT_MELEE_ATTACK_RANGE: z.number().positive(),
  COMBAT_POLEARM_ATTACK_RANGE: z.number().positive(),
  COMBAT_RANGED_ATTACK_RANGE: z.number().positive(),
  COMBAT_BOW_ATTACK_RANGE: z.number().positive(),
  COMBAT_TICK_RATE: z.number().positive(),
  COMBAT_RETURN_DURATION: z.number().positive(),

  COMBAT_KNIGHT_BASE_HP: z.number().positive(),
  COMBAT_KNIGHT_HP_PER_STRENGTH: z.number().min(0),
  COMBAT_KNIGHT_HP_PER_LEVEL: z.number().min(0),
  COMBAT_KNIGHT_DAMAGE_PER_STRENGTH: z.number().min(0),
  COMBAT_KNIGHT_DAMAGE_PER_LEVEL: z.number().min(0),
  COMBAT_SPELLPOWER_PER_INTELLECT: z.number().min(0),

  COMBAT_DIFFICULTY_MULTIPLIER: z.number().positive(),
  COMBAT_ENEMY_SPAWN_X_OFFSET: z.number(),
  COMBAT_ENEMY_SPAWN_Y_BASE: z.number(),
  COMBAT_ENEMY_SPAWN_Y_SPACING: z.number(),
  COMBAT_ENEMY_MOVEMENT_SPEED: z.number().positive(),
  COMBAT_TURN_SPEED: z.number().positive(),

  COMBAT_COUNTDOWN_VALUE: z.number().min(0),
  COMBAT_COUNTDOWN_TIMER: z.number().positive(),
  COMBAT_DAMAGE_NUMBER_EXPIRATION: z.number().positive(),
  COMBAT_KNIGHT_SPAWN_X_OFFSET: z.number(),
  COMBAT_KNIGHT_SPAWN_Y_BASE: z.number(),
  COMBAT_KNIGHT_SPAWN_Y_SPACING: z.number(),
  COMBAT_CRIT_CHANCE: z.number().min(0).max(1),
  COMBAT_CRIT_MULTIPLIER: z.number().min(1),
  COMBAT_HP_CONSUMABLE_THRESHOLD: z.number().min(0).max(1),
  COMBAT_MANA_CONSUMABLE_THRESHOLD: z.number().min(0).max(1),

  PROJECTILE_ARROW_SPEED: z.number().positive(),
  PROJECTILE_BOLT_SPEED: z.number().positive(),
  PROJECTILE_MAGIC_SPEED: z.number().positive(),
  PROJECTILE_LIFETIME: z.number().positive(),
  PROJECTILE_COLLISION_RADIUS: z.number().positive(),

  AI_BASE_ABILITY_PRIORITY: z.number(),
  AI_CRITICAL_HP_THRESHOLD: z.number().min(0).max(1),
  AI_EMERGENCY_HEAL_PRIORITY: z.number(),
  AI_URGENT_HP_THRESHOLD: z.number().min(0).max(1),
  AI_URGENT_HEAL_PRIORITY: z.number(),
  AI_NORMAL_HP_THRESHOLD: z.number().min(0).max(1),
  AI_NORMAL_HEAL_PRIORITY: z.number(),
  AI_HEALTHY_TARGET_PENALTY: z.number(),
  AI_LOW_ALLIES_HP_THRESHOLD: z.number().min(0).max(1),
  AI_PRIORITY_PER_LOW_ALLY: z.number(),
  AI_DAMAGE_PRIORITY_BONUS: z.number(),
  AI_AOE_MAX_ENEMIES: z.number().min(1),
  AI_AOE_PRIORITY_PER_ENEMY: z.number(),
  AI_EXECUTE_HP_THRESHOLD: z.number().min(0).max(1),
  AI_EXECUTE_PRIORITY_BONUS: z.number(),
  AI_EFFECT_PRIORITY_BONUS: z.number(),
  AI_EXISTING_EFFECT_PENALTY: z.number(),
  AI_RESOURCE_ABUNDANCE_THRESHOLD: z.number().min(0).max(1),
  AI_ABUNDANT_RESOURCE_BONUS: z.number(),
  AI_LOW_RESOURCE_THRESHOLD: z.number().min(0).max(1),
  AI_LOW_RESOURCE_PENALTY: z.number(),
  AI_CAST_TIME_PENALTY: z.number(),

  ABILITY_MANA_REGEN_BASE: z.number().min(0),
  ABILITY_RAGE_REGEN_BASE: z.number(),
  ABILITY_ENERGY_REGEN_BASE: z.number().min(0),
  ABILITY_MANA_REGEN_PER_INTELLECT: z.number().min(0),
  ABILITY_RAGE_FROM_DAMAGE_DEALT: z.number().min(0),
  ABILITY_RAGE_FROM_DAMAGE_TAKEN: z.number().min(0),

  EQUIPMENT_ARMOR_REDUCTION_BASE: z.number().positive(),
  EQUIPMENT_DEFAULT_ATTACK_COOLDOWN: z.number().positive(),
  EQUIPMENT_UNARMED_ATTACK_SPEED: z.number().positive(),
  EQUIPMENT_UNARMED_MIN_DAMAGE: z.number().min(0),
  EQUIPMENT_UNARMED_MAX_DAMAGE: z.number().min(0),

  QUEST_ERRAND_WAVES: z.number().min(1),
  QUEST_ERRAND_REWARD_MULTIPLIER: z.number().positive(),
  QUEST_ERRAND_XP_MULTIPLIER: z.number().positive(),
  QUEST_SORTIE_WAVES: z.number().min(1),
  QUEST_SORTIE_REWARD_MULTIPLIER: z.number().positive(),
  QUEST_SORTIE_XP_MULTIPLIER: z.number().positive(),
  QUEST_SOJOURN_WAVES: z.number().min(1),
  QUEST_SOJOURN_REWARD_MULTIPLIER: z.number().positive(),
  QUEST_SOJOURN_XP_MULTIPLIER: z.number().positive(),
  QUEST_VOYAGE_WAVES: z.number().min(1),
  QUEST_VOYAGE_REWARD_MULTIPLIER: z.number().positive(),
  QUEST_VOYAGE_XP_MULTIPLIER: z.number().positive(),

  QUEST_GOLD_PER_WAVE: z.number().min(0),
  QUEST_BASE_XP: z.number().min(0),
  QUEST_XP_PER_DIFFICULTY: z.number().min(0),
  QUEST_GOLD_VARIANCE_MIN: z.number(),
  QUEST_GOLD_VARIANCE_MAX: z.number(),

  GAME_INITIAL_GOLD: z.number().min(0),
  GAME_INITIAL_ALLOWED_PARTIES: z.number().min(1),
  GAME_NEW_KNIGHTS_COUNT: z.number().min(0),
  GAME_DEFAULT_QUEST_COUNT: z.number().min(0),
})
