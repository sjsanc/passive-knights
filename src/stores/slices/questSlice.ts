import type { StateCreator } from 'zustand'
import type { Quest } from '../../types/quests'
import type { ZoneId } from '../../types/zones'
import { selectQuestsFromZones } from '../../services/questSelector'
import { CONFIG } from '../../config'
import type { GameState } from '../gameStore'
import type { QuestRewardsResult } from './resourceSlice'

export interface QuestSlice {
  quests: Map<string, Quest>
  unlockedZones: Set<ZoneId>
  completedQuestIds: Set<string>
  generateNewQuests: (count?: number) => void
  startQuest: (questId: string, partyId: string) => void
  completeQuest: (questId: string) => void
  failQuest: (questId: string) => void
  updateQuestProgress: (
    questId: string,
    progress: Quest['progress'],
    accumulatedRewards?: Quest['accumulatedRewards']
  ) => void
}

export const createQuestSlice: StateCreator<GameState, [], [], QuestSlice> = (set) => ({
  quests: new Map(),
  unlockedZones: new Set(),
  completedQuestIds: new Set(),

  generateNewQuests: (count = CONFIG.GAME_DEFAULT_QUEST_COUNT) => {
    set((state) => {
      if (!state.staticData) {
        console.error('Cannot generate quests: static data not loaded')
        return state
      }

      const newQuests = new Map(state.quests)
      for (const [questId, quest] of newQuests.entries()) {
        if (quest.status === 'available') {
          newQuests.delete(questId)
        }
      }

      const unlockedZoneIds = Array.from(state.unlockedZones)
      const generatedQuests = selectQuestsFromZones(
        unlockedZoneIds,
        count,
        state.completedQuestIds,
        state.staticData
      )

      for (const quest of generatedQuests) {
        newQuests.set(quest.id, quest)
      }

      return { quests: newQuests }
    })
  },

  startQuest: (questId: string, partyId: string) => {
    set((state) => {
      const quest = state.quests.get(questId)
      if (!quest || quest.status !== 'available') {
        return state
      }

      const party = state.parties.find((p) => p.id === partyId)
      if (!party || party.knightIds.length === 0) {
        return state
      }

      const updatedQuest: Quest = {
        ...quest,
        status: 'active',
        assignedPartyId: partyId,
        progress: {
          currentWave: 1,
          enemiesDefeated: 0,
        },
      }

      const newQuests = new Map(state.quests)
      newQuests.set(questId, updatedQuest)

      return { quests: newQuests }
    })
  },

  completeQuest: (questId: string) => {
    set((state) => {
      const quest = state.quests.get(questId)
      if (!quest || quest.status !== 'active') {
        return state
      }

      const updatedQuest: Quest = {
        ...quest,
        status: 'completed',
        completedAt: Date.now(),
      }

      const newQuests = new Map(state.quests)
      newQuests.set(questId, updatedQuest)

      const goldReward =
        quest.rewards.gold.min +
        Math.floor(Math.random() * (quest.rewards.gold.max - quest.rewards.gold.min + 1))

      const itemRewards = new Map<string, number>()

      quest.questRewards?.forEach((reward) => {
        if (Math.random() <= reward.dropChance) {
          const amount =
            reward.minAmount + Math.floor(Math.random() * (reward.maxAmount - reward.minAmount + 1))
          const current = itemRewards.get(reward.itemId) || 0
          itemRewards.set(reward.itemId, current + amount)
        }
      })

      const wavesCompleted = quest.waves.length
      if (quest.waveLootTable) {
        for (let wave = 0; wave < wavesCompleted; wave++) {
          for (const lootEntry of quest.waveLootTable.items) {
            if (Math.random() <= lootEntry.dropChance) {
              const current = itemRewards.get(lootEntry.itemId) || 0
              itemRewards.set(lootEntry.itemId, current + 1)
            }
          }
        }
      }

      const newInventory = new Map(state.inventory)
      itemRewards.forEach((qty, itemId) => {
        newInventory.set(itemId, (newInventory.get(itemId) || 0) + qty)
      })

      const newCompletedIds = new Set(state.completedQuestIds)
      newCompletedIds.add(questId)

      const lastQuestRewards: QuestRewardsResult = {
        gold: goldReward,
        items: itemRewards,
      }

      return {
        quests: newQuests,
        gold: state.gold + goldReward,
        inventory: newInventory,
        completedQuestIds: newCompletedIds,
        lastQuestRewards,
      }
    })
  },

  failQuest: (questId: string) => {
    set((state) => {
      const quest = state.quests.get(questId)
      if (!quest || quest.status !== 'active') {
        return state
      }

      const updatedQuest: Quest = {
        ...quest,
        status: 'failed',
        completedAt: Date.now(),
      }

      const newQuests = new Map(state.quests)
      newQuests.set(questId, updatedQuest)

      return { quests: newQuests }
    })
  },

  updateQuestProgress: (
    questId: string,
    progress: Quest['progress'],
    accumulatedRewards?: Quest['accumulatedRewards']
  ) => {
    set((state) => {
      const quest = state.quests.get(questId)
      if (!quest) {
        return state
      }

      const updatedQuest: Quest = {
        ...quest,
        progress,
        accumulatedRewards: accumulatedRewards ?? quest.accumulatedRewards,
      }

      const newQuests = new Map(state.quests)
      newQuests.set(questId, updatedQuest)

      return { quests: newQuests }
    })
  },
})
