import { useShallow } from 'zustand/shallow'
import { useGameStore, type GameState } from '../gameStore'
import type { Knight } from '../../types/knight'

// =============================================================================
// Selector Functions (for use with useGameStore directly or in custom hooks)
// =============================================================================

export const selectSelectedParty = (state: GameState) =>
  state.parties.find((p) => p.id === state.selectedPartyId)

export const selectPartyKnights = (state: GameState) => {
  const party = selectSelectedParty(state)
  if (!party) return []
  return party.knightIds
    .map((id) => state.knights.get(id))
    .filter((k): k is Knight => k !== undefined)
}

export const selectAvailableQuests = (state: GameState) =>
  Array.from(state.quests.values()).filter((q) => q.status === 'available')

export const selectActiveQuests = (state: GameState) =>
  Array.from(state.quests.values()).filter((q) => q.status === 'active')

export const selectPartyHasActiveQuest = (state: GameState) =>
  state.selectedPartyId
    ? Array.from(state.quests.values()).some(
        (q) => q.status === 'active' && q.assignedPartyId === state.selectedPartyId
      )
    : false

export const selectSelectedKnight = (state: GameState) =>
  state.selectedKnightId ? state.knights.get(state.selectedKnightId) : undefined

export const selectHiredKnights = (state: GameState) =>
  Array.from(state.knights.values()).filter((k) => k.isHired)

export const selectUnhiredKnights = (state: GameState) =>
  Array.from(state.knights.values()).filter((k) => !k.isHired)

// =============================================================================
// Custom Hooks with useShallow (optimized re-render behavior)
// =============================================================================

/**
 * Hook for selection-related state and actions
 */
export function useSelection() {
  return useGameStore(
    useShallow((state) => ({
      selectedKnightId: state.selectedKnightId,
      selectedPartyId: state.selectedPartyId,
      selectedZoneId: state.selectedZoneId,
      selectedQuestId: state.selectedQuestId,
      selectKnight: state.selectKnight,
      selectParty: state.selectParty,
      selectZone: state.selectZone,
      selectQuest: state.selectQuest,
    }))
  )
}

/**
 * Hook for party management state and actions
 */
export function useParties() {
  return useGameStore(
    useShallow((state) => ({
      parties: state.parties,
      selectedPartyId: state.selectedPartyId,
      totalAllowedParties: state.totalAllowedParties,
      selectParty: state.selectParty,
      createParty: state.createParty,
      addKnightToParty: state.addKnightToParty,
      removeKnightFromParty: state.removeKnightFromParty,
    }))
  )
}

/**
 * Hook for resource-related state (gold, inventory)
 */
export function useResources() {
  return useGameStore(
    useShallow((state) => ({
      gold: state.gold,
      inventory: state.inventory,
      awardItems: state.awardItems,
    }))
  )
}

/**
 * Hook for knight management state and actions
 */
export function useKnights() {
  return useGameStore(
    useShallow((state) => ({
      knights: state.knights,
      selectedKnightId: state.selectedKnightId,
      selectKnight: state.selectKnight,
      hireKnight: state.hireKnight,
      equipItem: state.equipItem,
      unequipItem: state.unequipItem,
    }))
  )
}

/**
 * Hook for quest management state and actions
 */
export function useQuests() {
  return useGameStore(
    useShallow((state) => ({
      quests: state.quests,
      selectedQuestId: state.selectedQuestId,
      completedQuestIds: state.completedQuestIds,
      selectQuest: state.selectQuest,
      generateNewQuests: state.generateNewQuests,
      startQuest: state.startQuest,
      completeQuest: state.completeQuest,
      failQuest: state.failQuest,
      updateQuestProgress: state.updateQuestProgress,
    }))
  )
}

/**
 * Hook for zone-related state
 */
export function useZones() {
  return useGameStore(
    useShallow((state) => ({
      unlockedZones: state.unlockedZones,
      selectedZoneId: state.selectedZoneId,
      selectZone: state.selectZone,
    }))
  )
}

/**
 * Hook for game data and loading state
 */
export function useGameData() {
  return useGameStore(
    useShallow((state) => ({
      staticData: state.staticData,
      isDataLoaded: state.isDataLoaded,
      dataLoadError: state.dataLoadError,
      loadData: state.loadData,
      newGame: state.newGame,
    }))
  )
}

/**
 * Hook for quest rewards display
 */
export function useQuestRewards() {
  return useGameStore(
    useShallow((state) => ({
      lastQuestRewards: state.lastQuestRewards,
      clearLastQuestRewards: state.clearLastQuestRewards,
    }))
  )
}

/**
 * Hook for combat-related game state (used by CombatPane)
 */
export function useCombatGameState() {
  return useGameStore(
    useShallow((state) => ({
      selectedPartyId: state.selectedPartyId,
      parties: state.parties,
      knights: state.knights,
      selectedKnightId: state.selectedKnightId,
      staticData: state.staticData,
      addKnightToParty: state.addKnightToParty,
      removeKnightFromParty: state.removeKnightFromParty,
    }))
  )
}

/**
 * Hook for inventory management
 */
export function useInventory() {
  return useGameStore(
    useShallow((state) => ({
      inventory: state.inventory,
      staticData: state.staticData,
      selectedKnightId: state.selectedKnightId,
      knights: state.knights,
      equipItem: state.equipItem,
    }))
  )
}
