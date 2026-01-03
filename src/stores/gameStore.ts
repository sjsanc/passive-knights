import { create } from 'zustand'
import {
  createSelectionSlice,
  createResourceSlice,
  createEntitySlice,
  createQuestSlice,
  createDataSlice,
  type SelectionSlice,
  type ResourceSlice,
  type EntitySlice,
  type QuestSlice,
  type DataSlice,
} from './slices'

// Re-export types that external code might need
export type { Party, QuestRewardsResult } from './slices'

// Combined game state type
export type GameState = SelectionSlice & ResourceSlice & EntitySlice & QuestSlice & DataSlice

// Create the store by composing all slices
export const useGameStore = create<GameState>()((...args) => ({
  ...createSelectionSlice(...args),
  ...createResourceSlice(...args),
  ...createEntitySlice(...args),
  ...createQuestSlice(...args),
  ...createDataSlice(...args),
}))
