import { z } from 'zod'

// Type Definitions
export interface MobWeapon {
  attackSpeed: number
  minDamage: number
  maxDamage: number
  range?: number // Custom attack range (optional, uses default based on mob type)
}

export interface MobBaseStats {
  hp: number
  strength: number
  agility: number
  intellect: number
  spirit: number
}

export interface Mob {
  id: string
  name: string
  type: 'melee' | 'ranged'
  category: 'humanoid' | 'beast' | 'demon' | 'elemental' | 'undead'
  isBoss: boolean
  baseStats: MobBaseStats
  weapon: MobWeapon // Primary weapon (ranged for ranged mobs, melee for melee mobs)
  meleeWeapon?: MobWeapon // Fallback melee weapon for ranged mobs (uses unarmed if not defined)
  specialTraits?: string[]
}

export type MobsData = Mob[]

export interface MobPackEntry {
  mobId: string
  count: number
}

export interface MobPack {
  id: string
  name: string
  mobs: MobPackEntry[]
  zoneId: string
}

export type MobPacksData = Record<string, MobPack[]>

// Validation Schemas
export const mobWeaponSchema = z.object({
  attackSpeed: z.number().positive(),
  minDamage: z.number().min(0),
  maxDamage: z.number().min(0),
  range: z.number().optional(),
})

export const mobBaseStatsSchema = z.object({
  hp: z.number().positive(),
  strength: z.number().min(0),
  agility: z.number().min(0),
  intellect: z.number().min(0),
  spirit: z.number().min(0),
})

export const mobSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['melee', 'ranged']),
  category: z.enum(['humanoid', 'beast', 'demon', 'elemental', 'undead']),
  isBoss: z.boolean(),
  baseStats: mobBaseStatsSchema,
  weapon: mobWeaponSchema,
  meleeWeapon: mobWeaponSchema.optional(),
  specialTraits: z.array(z.string()).optional(),
})

export const mobsDataSchema = z.array(mobSchema)

export const mobPackEntrySchema = z.object({
  mobId: z.string(),
  count: z.number().min(1),
})

export const mobPackSchema = z.object({
  id: z.string(),
  name: z.string(),
  mobs: z.array(mobPackEntrySchema),
  zoneId: z.string(),
})

export const mobPacksDataSchema = z.record(z.string(), z.array(mobPackSchema))
