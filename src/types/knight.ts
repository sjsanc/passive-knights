import { z } from 'zod'
import type { RaceAttributes, Race } from './races'
import type { EquipmentSlot } from './items'

export type KnightId = string

// Re-export Race for convenience
export type { Race } from './races'

// Type Definitions
export interface KnightNames {
  firstNamesMale: string[]
  firstNamesFemale: string[]
  surnames: string[]
  titlesMale: string[]
  titlesFemale: string[]
}

// Validation Schemas
export const knightNamesSchema = z.object({
  firstNamesMale: z.array(z.string()),
  firstNamesFemale: z.array(z.string()),
  surnames: z.array(z.string()),
  titlesMale: z.array(z.string()),
  titlesFemale: z.array(z.string()),
})

// Equipment is a partial record: only slots with items are present
export type KnightEquipment = Partial<Record<EquipmentSlot, string>>

export interface Knight {
  id: KnightId
  name: string
  race: Race
  level: number

  strength: number
  agility: number
  intellect: number
  spirit: number

  isHired: boolean
  goldCost: number

  equipment: KnightEquipment

  // Learned abilities (from tomes)
  learnedAbilities: string[] // ability IDs (e.g., ["fireball-i", "heal-ii"])

  // Equipped consumables (2 slots per DESIGN.md)
  consumableSlots: [string | null, string | null] // item IDs
}

function randomElement<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function generateName(knightNames: KnightNames): string {
  const isMale = Math.random() > 0.5
  const firstName = isMale
    ? randomElement(knightNames.firstNamesMale)
    : randomElement(knightNames.firstNamesFemale)

  const useTitle = Math.random() > 0.3
  const useSurname = Math.random() > 0.4

  let name = firstName

  if (useTitle) {
    const title = isMale
      ? randomElement(knightNames.titlesMale)
      : randomElement(knightNames.titlesFemale)
    name = `${title} ${firstName}`
  }

  if (useSurname) {
    name = `${name} ${randomElement(knightNames.surnames)}`
  }

  return name
}

function calculateGoldCost(level: number, baseHireCost: number, baseHireIncrease: number): number {
  return baseHireCost + baseHireIncrease * level
}

export function spawnKnight(
  startingLevel: number,
  race: Race,
  raceAttributes: RaceAttributes,
  knightNames: KnightNames,
  hireCosts: { base: number; increase: number },
  id?: KnightId
): Knight {
  const knightId = id || `knight-${Date.now()}-${Math.random()}`

  return {
    id: knightId,
    name: generateName(knightNames),
    race,
    level: startingLevel,
    strength: raceAttributes.strength,
    agility: raceAttributes.agility,
    intellect: raceAttributes.intellect,
    spirit: raceAttributes.spirit,
    isHired: false,
    goldCost: calculateGoldCost(startingLevel, hireCosts.base, hireCosts.increase),
    equipment: {
      mainHand: 'venomous-stinger',
      chest: 'leather-vest',
    },
    learnedAbilities: [],
    consumableSlots: [null, null],
  }
}
