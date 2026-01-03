import { z } from 'zod'

// Type Definitions
export type ZoneId = string

export interface DifficultyRange {
  min: number
  max: number
}

export interface LootEntry {
  itemType: 'weapon' | 'armor' | 'tome' | 'resource' | 'gold'
  itemId?: string
  minAmount?: number
  maxAmount?: number
  dropChance: number
}

export interface WaveLootEntry {
  itemId: string
  dropChance: number // 0.0 to 1.0
}

export interface LootTable {
  zoneSpecific: LootEntry[]
  waveLootTable?: WaveLootEntry[] // Per-wave random drops for this zone
  weightedRarity: {
    common: number
    uncommon: number
    rare: number
    epic: number
    legendary: number
  }
}

export interface Zone {
  id: string
  name: string
  accentColor: string
  difficultyRange: DifficultyRange
  bossQuestThreshold: number
  enemyIds: string[]
  nextZones: string[]
  lootTable: LootTable
}

export type ZonesData = Zone[]

export interface GlobalLootTable {
  items: WaveLootEntry[]
}

// Validation Schemas
export const difficultyRangeSchema = z.object({
  min: z.number().min(0),
  max: z.number().min(0),
})

export const lootEntrySchema = z.object({
  itemType: z.enum(['weapon', 'armor', 'tome', 'resource', 'gold']),
  itemId: z.string().optional(),
  minAmount: z.number().min(0).optional(),
  maxAmount: z.number().min(0).optional(),
  dropChance: z.number().min(0).max(1),
})

export const waveLootEntrySchema = z.object({
  itemId: z.string(),
  dropChance: z.number().min(0).max(1),
})

export const lootTableSchema = z.object({
  zoneSpecific: z.array(lootEntrySchema),
  waveLootTable: z.array(waveLootEntrySchema).optional(),
  weightedRarity: z.object({
    common: z.number().min(0).max(1),
    uncommon: z.number().min(0).max(1),
    rare: z.number().min(0).max(1),
    epic: z.number().min(0).max(1),
    legendary: z.number().min(0).max(1),
  }),
})

export const zoneSchema = z.object({
  id: z.string(),
  name: z.string(),
  accentColor: z.string(),
  difficultyRange: difficultyRangeSchema,
  bossQuestThreshold: z.number().min(0).max(1),
  enemyIds: z.array(z.string()),
  nextZones: z.array(z.string()),
  lootTable: lootTableSchema,
})

export const zonesDataSchema = z.array(zoneSchema)

export const globalLootTableSchema = z.object({
  items: z.array(waveLootEntrySchema),
})

// Zone ID constants
export const ZONE_IDS = {
  ARCADIAN_MEADOWS: 'arcadian-meadows',
  SHADYBOUGH_WOODS: 'shadybough-woods',
  OLD_ROAD_WEST: 'old-road-west',
  FALLOW_FIELDS: 'fallow-fields',
  DUSTY_GORGE: 'dusty-gorge',
  MOONLIT_GROVES: 'moonlit-groves',
} as const
