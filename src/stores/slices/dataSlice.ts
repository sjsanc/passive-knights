import type { StateCreator } from 'zustand'
import type { StaticData } from '../../types/staticData'
import type { Knight, Race } from '../../types/knight'
import { spawnKnight } from '../../types/knight'
import type { ZoneId } from '../../types/zones'
import { ZONE_IDS } from '../../types/zones'
import type { Quest } from '../../types/quests'
import { loadStaticData } from '../../utils/dataLoader'
import { selectQuestsFromZones } from '../../services/questSelector'
import { CONFIG } from '../../config'
import type { GameState } from '../gameStore'
import type { Party } from './entitySlice'

export interface DataSlice {
  staticData: StaticData | null
  isDataLoaded: boolean
  dataLoadError: string | null
  loadData: () => Promise<void>
  newGame: () => void
}

export const createDataSlice: StateCreator<GameState, [], [], DataSlice> = (set) => ({
  staticData: null,
  isDataLoaded: false,
  dataLoadError: null,

  loadData: async () => {
    try {
      const data = await loadStaticData()
      set({ staticData: data, isDataLoaded: true, dataLoadError: null })
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error loading data'
      set({ dataLoadError: errorMessage, isDataLoaded: false })
      console.error('Failed to load static data:', error)
    }
  },

  newGame: () => {
    set((state) => {
      if (!state.staticData) {
        console.error('Cannot start new game: static data not loaded')
        return state
      }

      const races: Race[] = ['human', 'orc', 'elf', 'dwarf']
      const knightsMap = new Map<string, Knight>()

      for (let i = 0; i < CONFIG.GAME_NEW_KNIGHTS_COUNT; i++) {
        const level = Math.floor(Math.random() * 3) + 1
        const race = races[Math.floor(Math.random() * races.length)]
        const raceAttributes = state.staticData.races[race]
        const knight = spawnKnight(
          level,
          race,
          raceAttributes,
          state.staticData.knightNames,
          {
            base: state.staticData.config.knight.baseHireCost,
            increase: state.staticData.config.knight.baseHireIncrease,
          },
          `knight-${Date.now()}-${i}`
        )
        knightsMap.set(knight.id, knight)
      }

      const starterZones = new Set<ZoneId>([ZONE_IDS.ARCADIAN_MEADOWS])
      const firstZoneId = ZONE_IDS.ARCADIAN_MEADOWS

      const unlockedZoneIds = Array.from(starterZones)
      const initialQuests = selectQuestsFromZones(
        unlockedZoneIds,
        CONFIG.GAME_DEFAULT_QUEST_COUNT,
        new Set(),
        state.staticData
      )
      const questsMap = new Map<string, Quest>()
      for (const quest of initialQuests) {
        questsMap.set(quest.id, quest)
      }

      const fellowshipParty: Party = {
        id: `party-${Date.now()}`,
        name: 'Fellowship',
        knightIds: [],
      }

      const initialInventory = new Map<string, number>()
      initialInventory.set('health-potion', 1)

      return {
        knights: knightsMap,
        gold: CONFIG.GAME_INITIAL_GOLD,
        totalAllowedParties: CONFIG.GAME_INITIAL_ALLOWED_PARTIES,
        parties: [fellowshipParty],
        selectedPartyId: fellowshipParty.id,
        unlockedZones: starterZones,
        selectedZoneId: firstZoneId,
        completedQuestIds: new Set(),
        quests: questsMap,
        inventory: initialInventory,
      }
    })
  },
})
