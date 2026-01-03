import { z } from 'zod'

// Type Definitions
export interface RaceAttributes {
  strength: number
  agility: number
  intellect: number
  spirit: number
}

export type Race = 'human' | 'orc' | 'elf' | 'dwarf'

export type RacesData = Record<Race, RaceAttributes>

// Validation Schemas
export const raceAttributesSchema = z.object({
  strength: z.number().min(0),
  agility: z.number().min(0),
  intellect: z.number().min(0),
  spirit: z.number().min(0),
})

export const raceSchema = z.enum(['human', 'orc', 'elf', 'dwarf'])

export const racesDataSchema = z.record(raceSchema, raceAttributesSchema)
