// Aggregate type for all static game data loaded from JSON files

import type { KnightNames } from './knight'
import type { RacesData } from './races'
import type { ZonesData, GlobalLootTable } from './zones'
import type { MobsData, MobPacksData } from './mobs'
import type { GameConfig } from './config'
import type { AbilitiesData } from './abilities'
import type { PredefinedQuestsData } from './quests'
import type { Item } from './items'
import type { EffectsData } from './effects'

export interface StaticData {
  knightNames: KnightNames
  races: RacesData
  zones: ZonesData
  mobs: MobsData
  config: GameConfig
  abilities: AbilitiesData
  quests: PredefinedQuestsData
  mobPacks: MobPacksData
  items: Item[]
  globalLoot: GlobalLootTable
  effects: EffectsData
}
