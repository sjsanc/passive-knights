import type { StateCreator } from 'zustand'
import type { GameState } from '../gameStore'

export interface QuestRewardsResult {
  gold: number
  items: Map<string, number>
}

export interface ResourceSlice {
  gold: number
  inventory: Map<string, number>
  lastQuestRewards: QuestRewardsResult | null
  awardItems: (items: Map<string, number>) => void
  clearLastQuestRewards: () => void
}

export const createResourceSlice: StateCreator<GameState, [], [], ResourceSlice> = (set) => ({
  gold: 0, // Set by newGame() after config is loaded
  inventory: new Map(),
  lastQuestRewards: null,

  awardItems: (items: Map<string, number>) => {
    set((state) => {
      const newInventory = new Map(state.inventory)
      items.forEach((quantity, itemId) => {
        const current = newInventory.get(itemId) || 0
        newInventory.set(itemId, current + quantity)
      })
      return { inventory: newInventory }
    })
  },

  clearLastQuestRewards: () => {
    set({ lastQuestRewards: null })
  },
})
