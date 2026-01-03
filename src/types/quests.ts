// Quest Type Definitions

import { z } from 'zod'
import { CONFIG } from '../config'
import type { MobPack } from './mobs'
import type { WaveLootEntry } from './zones'

export type QuestType = 'errand' | 'sortie' | 'sojourn' | 'voyage'

export interface QuestWave {
  waveNumber: number
  mobPack: MobPack
}

export interface WaveLootTable {
  items: WaveLootEntry[]
}

export interface QuestReward {
  gold: { min: number; max: number }
  experience: number
  loot: {
    itemType: 'weapon' | 'armor' | 'tome' | 'resource' | 'gold'
    itemId?: string
    dropChance: number
  }[]
  soulFragments?: number
}

export type QuestStatus = 'available' | 'active' | 'completed' | 'failed'

export interface Quest {
  id: string
  name: string
  description: string
  type: QuestType
  difficulty: number
  zoneId: string
  waves: QuestWave[]
  rewards: QuestReward // Gold/XP/soul fragments
  questRewards?: QuestRewardEntry[] // Per-quest completion item rewards
  waveLootTable?: WaveLootTable // Per-wave random drops
  status: QuestStatus
  assignedPartyId?: string
  progress?: {
    currentWave: number
    enemiesDefeated: number
  }
  accumulatedRewards?: {
    // Track rewards earned during quest
    items: Map<string, number> // itemId -> quantity
    gold: number
  }
  completedAt?: number
}

export interface QuestRewardEntry {
  itemId: string
  minAmount: number
  maxAmount: number
  dropChance: number // 1.0 = guaranteed
}

export interface PredefinedQuest {
  id: string
  name: string
  description: string
  type: QuestType
  difficulty: number
  zoneId: string
  mobPackIds: string[]
  isBossQuest: boolean
  questRewards?: QuestRewardEntry[] // Per-quest completion rewards
}

export type PredefinedQuestsData = Record<string, PredefinedQuest[]>

// Validation Schemas
export const predefinedQuestSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  type: z.enum(['errand', 'sortie', 'sojourn', 'voyage']),
  difficulty: z.number().min(1),
  zoneId: z.string(),
  mobPackIds: z.array(z.string()).min(1),
  isBossQuest: z.boolean(),
})

export const predefinedQuestsDataSchema = z.record(
  z.string(),
  z.array(predefinedQuestSchema)
)

// Quest Type Configuration
// Lazy evaluation to ensure CONFIG is initialized before access
export function getQuestTypeConfig() {
  return {
    errand: {
      waves: CONFIG.QUEST_ERRAND_WAVES,
      baseRewardMultiplier: CONFIG.QUEST_ERRAND_REWARD_MULTIPLIER,
      xpMultiplier: CONFIG.QUEST_ERRAND_XP_MULTIPLIER,
    },
    sortie: {
      waves: CONFIG.QUEST_SORTIE_WAVES,
      baseRewardMultiplier: CONFIG.QUEST_SORTIE_REWARD_MULTIPLIER,
      xpMultiplier: CONFIG.QUEST_SORTIE_XP_MULTIPLIER,
    },
    sojourn: {
      waves: CONFIG.QUEST_SOJOURN_WAVES,
      baseRewardMultiplier: CONFIG.QUEST_SOJOURN_REWARD_MULTIPLIER,
      xpMultiplier: CONFIG.QUEST_SOJOURN_XP_MULTIPLIER,
    },
    voyage: {
      waves: CONFIG.QUEST_VOYAGE_WAVES,
      baseRewardMultiplier: CONFIG.QUEST_VOYAGE_REWARD_MULTIPLIER,
      xpMultiplier: CONFIG.QUEST_VOYAGE_XP_MULTIPLIER,
    },
  } as const
}
