import type {
  Quest,
  PredefinedQuest,
  QuestType,
  QuestWave,
  QuestReward,
} from '../types/quests'
import type { StaticData } from '../types/staticData'
import type { Zone } from '../types/zones'
import { getQuestTypeConfig } from '../types/quests'
import { CONFIG } from '../config'

/**
 * Calculate rewards for a quest
 * Gold is based on waves
 */
function calculateQuestRewards(
  questType: QuestType,
  difficulty: number,
  zone: Zone
): QuestReward {
  const config = getQuestTypeConfig()[questType]
  const baseGold = config.waves * CONFIG.QUEST_GOLD_PER_WAVE
  const baseXP = CONFIG.QUEST_BASE_XP + difficulty * CONFIG.QUEST_XP_PER_DIFFICULTY

  return {
    gold: {
      min: Math.floor(baseGold * CONFIG.QUEST_GOLD_VARIANCE_MIN),
      max: Math.floor(baseGold * CONFIG.QUEST_GOLD_VARIANCE_MAX),
    },
    experience: Math.floor(baseXP * config.xpMultiplier),
    loot: zone.lootTable.zoneSpecific.map((entry) => ({
      itemType: entry.itemType,
      itemId: entry.itemId,
      dropChance: entry.dropChance,
    })),
    soulFragments: Math.max(1, Math.floor(difficulty / 2)),
  }
}

/**
 * Build a runtime Quest from a predefined quest definition
 */
function buildQuestFromDefinition(
  definition: PredefinedQuest,
  staticData: StaticData
): Quest {
  const zone = staticData.zones.find((z) => z.id === definition.zoneId)
  if (!zone) {
    throw new Error(`Zone ${definition.zoneId} not found`)
  }

  const zoneMobPacks = staticData.mobPacks[definition.zoneId] || []

  // Build waves from mob pack IDs
  const waves: QuestWave[] = definition.mobPackIds.map((packId, index) => {
    const mobPack = zoneMobPacks.find((p) => p.id === packId)
    if (!mobPack) {
      throw new Error(
        `Mob pack ${packId} not found for zone ${definition.zoneId}`
      )
    }

    return {
      waveNumber: index + 1,
      mobPack,
    }
  })

  // Calculate rewards
  const rewards = calculateQuestRewards(definition.type, definition.difficulty, zone)

  // Use zone's wave loot table (e.g., health potions in Arcadian Meadows)
  const waveLootTable = zone.lootTable.waveLootTable
    ? {
        items: zone.lootTable.waveLootTable,
      }
    : undefined

  return {
    id: definition.id,
    name: definition.name,
    description: definition.description,
    type: definition.type,
    difficulty: definition.difficulty,
    zoneId: definition.zoneId,
    waves,
    rewards,
    waveLootTable,
    questRewards: definition.questRewards, // Per-quest completion rewards
    status: 'available',
    accumulatedRewards: { items: new Map(), gold: 0 },
  }
}

/**
 * Check if boss quests should be available for a zone
 */
function canShowBossQuests(
  zoneId: string,
  completedQuestIds: Set<string>,
  staticData: StaticData
): boolean {
  const zone = staticData.zones.find((z) => z.id === zoneId)
  if (!zone) return false

  const zoneQuests = staticData.quests[zoneId] || []
  const totalNonBossQuests = zoneQuests.filter((q) => !q.isBossQuest).length

  if (totalNonBossQuests === 0) return true // No threshold if no regular quests

  // Count completed non-boss quests in this zone
  const completedNonBossCount = zoneQuests.filter(
    (q) => !q.isBossQuest && completedQuestIds.has(q.id)
  ).length

  const completionRatio = completedNonBossCount / totalNonBossQuests
  return completionRatio >= zone.bossQuestThreshold
}

/**
 * Select available quests for a zone
 */
export function selectQuests(
  zoneId: string,
  count: number,
  completedQuestIds: Set<string>,
  staticData: StaticData
): Quest[] {
  const zone = staticData.zones.find((z) => z.id === zoneId)
  if (!zone) return []

  const zoneQuests = staticData.quests[zoneId] || []
  if (zoneQuests.length === 0) return []

  // Filter based on boss quest threshold
  const bossQuestsAllowed = canShowBossQuests(
    zoneId,
    completedQuestIds,
    staticData
  )
  const eligibleQuests = bossQuestsAllowed
    ? zoneQuests
    : zoneQuests.filter((q) => !q.isBossQuest)

  if (eligibleQuests.length === 0) return []

  // Separate uncompleted and completed quests
  const uncompleted = eligibleQuests.filter(
    (q) => !completedQuestIds.has(q.id)
  )
  const completed = eligibleQuests.filter((q) => completedQuestIds.has(q.id))

  // Prefer uncompleted quests
  const selectedDefinitions: PredefinedQuest[] = []

  // Fill with uncompleted first
  while (selectedDefinitions.length < count && uncompleted.length > 0) {
    const index = Math.floor(Math.random() * uncompleted.length)
    selectedDefinitions.push(uncompleted.splice(index, 1)[0])
  }

  // Fill remaining slots with completed quests (repeatable)
  while (selectedDefinitions.length < count && completed.length > 0) {
    const index = Math.floor(Math.random() * completed.length)
    selectedDefinitions.push(completed[index])
  }

  // Build runtime Quest objects
  return selectedDefinitions.map((def) =>
    buildQuestFromDefinition(def, staticData)
  )
}

/**
 * Select quests from multiple zones (for initial game setup)
 */
export function selectQuestsFromZones(
  unlockedZoneIds: string[],
  count: number,
  completedQuestIds: Set<string>,
  staticData: StaticData
): Quest[] {
  if (unlockedZoneIds.length === 0) return []

  const quests: Quest[] = []
  const questsPerZone = Math.ceil(count / unlockedZoneIds.length)

  for (const zoneId of unlockedZoneIds) {
    const zoneQuests = selectQuests(
      zoneId,
      questsPerZone,
      completedQuestIds,
      staticData
    )
    quests.push(...zoneQuests)
  }

  // Shuffle and take exactly 'count' quests
  const shuffled = quests.sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}
