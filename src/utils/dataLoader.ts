import { z } from 'zod'
import type { StaticData } from '../types/staticData'
import type { KnightNames } from '../types/knight'
import type { RacesData } from '../types/races'
import type { ZonesData } from '../types/zones'
import type { MobsData, MobPacksData } from '../types/mobs'
import type { GameConfig } from '../types/config'
import type { AbilitiesData } from '../types/abilities'
import type { PredefinedQuestsData } from '../types/quests'
import type { Item } from '../types/items'
import type { EffectsData } from '../types/effects'
import { racesDataSchema } from '../types/races'
import { mobsDataSchema } from '../types/mobs'
import { zonesDataSchema } from '../types/zones'
import { knightNamesSchema } from '../types/knight'
import { abilitiesDataSchema } from '../types/abilities'
import { predefinedQuestsDataSchema } from '../types/quests'
import { initializeEffects } from '../services/effectService'
import { initializeAbilities } from '../services/abilityService'
import { initializeConfig } from '../config'

async function fetchJSON<T>(path: string, schema?: z.ZodType<T>): Promise<T> {
  try {
    const response = await fetch(path)
    if (!response.ok) {
      throw new Error(`Failed to fetch ${path}: ${response.statusText}`)
    }
    const data = await response.json()

    // Validate data if schema is provided
    if (schema) {
      const result = schema.safeParse(data)
      if (!result.success) {
        throw new Error(
          `Validation failed for ${path}: ${result.error.message}`
        )
      }
      return result.data
    }

    return data
  } catch (error) {
    throw new Error(
      `Error loading ${path}: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

async function fetchAndMergeJSON<T>(paths: string[], schema?: z.ZodType<T[]>): Promise<T[]> {
  try {
    const dataArrays = await Promise.all(
      paths.map(path => fetchJSON<T[]>(path))
    )

    const mergedData = dataArrays.flat()

    // Validate merged data if schema is provided
    if (schema) {
      const result = schema.safeParse(mergedData)
      if (!result.success) {
        throw new Error(
          `Validation failed for merged data: ${result.error.message}`
        )
      }
      return result.data
    }

    return mergedData
  } catch (error) {
    throw new Error(
      `Error loading and merging files: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}

export async function loadStaticData(): Promise<StaticData> {
  try {
    // Load all data files in parallel with validation
    const [knightNames, races, zones, mobs, config, abilities, quests, mobPacks, items, globalLoot, effects] =
      await Promise.all([
        fetchJSON<KnightNames>('/data/knight-names.json', knightNamesSchema),
        fetchJSON<RacesData>('/data/races.json', racesDataSchema),
        fetchJSON<ZonesData>('/data/zones.json', zonesDataSchema),
        fetchJSON<MobsData>('/data/mobs.json', mobsDataSchema),
        fetchJSON<GameConfig>('/data/config.json'),
        fetchJSON<AbilitiesData>('/data/abilities.json', abilitiesDataSchema),
        fetchJSON<PredefinedQuestsData>('/data/quests.json', predefinedQuestsDataSchema),
        fetchJSON<MobPacksData>('/data/mob-packs.json'),
        fetchAndMergeJSON<Item>([
          '/data/items/weapons/swords.json',
          '/data/items/weapons/axes.json',
          '/data/items/weapons/maces.json',
          '/data/items/weapons/bows.json',
          '/data/items/weapons/wands.json',
          '/data/items/weapons/staves.json',
          '/data/items/weapons/daggers.json',
          '/data/items/armor/head.json',
          '/data/items/armor/chest.json',
          '/data/items/armor/belt.json',
          '/data/items/armor/wrist.json',
          '/data/items/armor/feet.json',
          '/data/items/armor/hands.json',
          '/data/items/armor/rings.json',
          '/data/items/armor/trinkets.json',
          '/data/items/consumables.json',
        ]),
        fetchJSON<{items: {itemId: string; dropChance: number}[]}>('/data/global-loot.json'),
        fetchJSON<EffectsData>('/data/effects.json'),
      ])

    // Initialize services with loaded definitions
    initializeConfig(config)
    initializeEffects(effects)
    initializeAbilities(abilities)

    return {
      knightNames,
      races,
      zones,
      mobs,
      config,
      abilities,
      quests,
      mobPacks,
      items,
      globalLoot,
      effects,
    }
  } catch (error) {
    throw new Error(
      `Failed to load static game data: ${error instanceof Error ? error.message : 'Unknown error'}`
    )
  }
}
