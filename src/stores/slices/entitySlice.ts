import type { StateCreator } from 'zustand'
import type { Knight } from '../../types/knight'
import type { EquipmentSlot } from '../../types/items'
import { getItem, getItemSlot, canEquipItem, isEquippedWeaponTwoHanded } from '../../services/equipmentService'
import type { GameState } from '../gameStore'

export interface Party {
  id: string
  name: string
  knightIds: string[]
}

export interface EntitySlice {
  knights: Map<string, Knight>
  parties: Party[]
  totalAllowedParties: number
  hireKnight: (knightId: string) => void
  createParty: (name: string) => void
  addKnightToParty: (partyId: string, knightId: string) => void
  removeKnightFromParty: (partyId: string, knightId: string) => void
  equipItem: (knightId: string, itemId: string) => { success: boolean; error?: string }
  unequipItem: (knightId: string, slot: EquipmentSlot) => boolean
}

export const createEntitySlice: StateCreator<GameState, [], [], EntitySlice> = (set, get) => ({
  knights: new Map(),
  parties: [],
  totalAllowedParties: 0, // Set by newGame() after config is loaded

  hireKnight: (knightId: string) => {
    set((state) => {
      const knight = state.knights.get(knightId)

      if (knight && !knight.isHired && state.gold >= knight.goldCost) {
        const updatedKnight = { ...knight, isHired: true }
        const newKnights = new Map(state.knights)
        newKnights.set(knightId, updatedKnight)

        return {
          knights: newKnights,
          gold: state.gold - knight.goldCost,
        }
      }

      return state
    })
  },

  createParty: (name: string) => {
    set((state) => {
      if (state.parties.length >= state.totalAllowedParties) {
        return state
      }

      const newParty: Party = {
        id: `party-${Date.now()}`,
        name,
        knightIds: [],
      }

      return {
        parties: [...state.parties, newParty],
        selectedPartyId: newParty.id,
      }
    })
  },

  addKnightToParty: (partyId: string, knightId: string) => {
    set((state) => {
      const party = state.parties.find((p) => p.id === partyId)
      if (!party) return state

      if (party.knightIds.length >= 5) return state
      if (party.knightIds.includes(knightId)) return state

      const knight = state.knights.get(knightId)
      if (!knight || !knight.isHired) return state

      const updatedParties = state.parties.map((p) =>
        p.id === partyId ? { ...p, knightIds: [...p.knightIds, knightId] } : p
      )

      return { parties: updatedParties }
    })
  },

  removeKnightFromParty: (partyId: string, knightId: string) => {
    set((state) => {
      const party = state.parties.find((p) => p.id === partyId)
      if (!party) return state
      if (!party.knightIds.includes(knightId)) return state

      const updatedParties = state.parties.map((p) =>
        p.id === partyId ? { ...p, knightIds: p.knightIds.filter((id) => id !== knightId) } : p
      )

      return { parties: updatedParties }
    })
  },

  equipItem: (knightId: string, itemId: string) => {
    const state = get()

    if (!state.staticData) {
      return { success: false, error: 'Game data not loaded' }
    }

    const knight = state.knights.get(knightId)
    if (!knight) {
      return { success: false, error: 'Knight not found' }
    }
    if (!knight.isHired) {
      return { success: false, error: 'Knight must be hired first' }
    }

    const inventoryCount = state.inventory.get(itemId) || 0
    if (inventoryCount <= 0) {
      return { success: false, error: 'Item not in inventory' }
    }

    const item = getItem(itemId, state.staticData)
    if (!item) {
      return { success: false, error: 'Item not found in game data' }
    }

    const slot = getItemSlot(item)
    if (!slot) {
      return { success: false, error: 'Item is not equippable' }
    }

    const { canEquip, reason } = canEquipItem(knight, item)
    if (!canEquip) {
      return { success: false, error: reason }
    }

    if (slot === 'offHand' && isEquippedWeaponTwoHanded(knight.equipment, state.staticData)) {
      return { success: false, error: 'Cannot equip off-hand with two-handed weapon' }
    }

    const newInventory = new Map(state.inventory)
    const newEquipment = { ...knight.equipment }

    const existingItemId = knight.equipment[slot]
    if (existingItemId) {
      newInventory.set(existingItemId, (newInventory.get(existingItemId) || 0) + 1)
    }

    if (slot === 'mainHand' && item.components?.weapon?.twoHanded) {
      const offHandItemId = knight.equipment.offHand
      if (offHandItemId) {
        newInventory.set(offHandItemId, (newInventory.get(offHandItemId) || 0) + 1)
        delete newEquipment.offHand
      }
    }

    const newCount = inventoryCount - 1
    if (newCount <= 0) {
      newInventory.delete(itemId)
    } else {
      newInventory.set(itemId, newCount)
    }
    newEquipment[slot] = itemId

    const newKnights = new Map(state.knights)
    newKnights.set(knightId, { ...knight, equipment: newEquipment })

    set({ knights: newKnights, inventory: newInventory })
    return { success: true }
  },

  unequipItem: (knightId: string, slot: EquipmentSlot) => {
    const state = get()

    const knight = state.knights.get(knightId)
    if (!knight) {
      return false
    }

    const itemId = knight.equipment[slot]
    if (!itemId) {
      return false
    }

    const newEquipment = { ...knight.equipment }
    delete newEquipment[slot]

    const newInventory = new Map(state.inventory)
    newInventory.set(itemId, (newInventory.get(itemId) || 0) + 1)

    const newKnights = new Map(state.knights)
    newKnights.set(knightId, { ...knight, equipment: newEquipment })

    set({ knights: newKnights, inventory: newInventory })
    return true
  },
})
