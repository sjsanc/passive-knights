import type { StateCreator } from 'zustand'
import type { ZoneId } from '../../types/zones'
import type { GameState } from '../gameStore'

export interface SelectionSlice {
  selectedKnightId: string | null
  selectedPartyId: string | null
  selectedZoneId: ZoneId | null
  selectedQuestId: string | null
  selectKnight: (knightId: string) => void
  selectParty: (partyId: string) => void
  selectZone: (zoneId: ZoneId) => void
  selectQuest: (questId: string) => void
}

export const createSelectionSlice: StateCreator<GameState, [], [], SelectionSlice> = (set) => ({
  selectedKnightId: null,
  selectedPartyId: null,
  selectedZoneId: null,
  selectedQuestId: null,

  selectKnight: (knightId: string) => {
    set({ selectedKnightId: knightId })
  },

  selectParty: (partyId: string) => {
    set({ selectedPartyId: partyId })
  },

  selectZone: (zoneId: ZoneId) => {
    set({ selectedZoneId: zoneId })
  },

  selectQuest: (questId: string) => {
    set({ selectedQuestId: questId })
  },
})
