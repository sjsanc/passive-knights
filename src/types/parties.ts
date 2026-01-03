import type { KnightId } from './knight'

export type PartyId = string

export interface Position {
  x: number
  y: number
}

export interface Party {
  id: PartyId
  name: string
  knightIds: KnightId[]
  positions: Map<KnightId, Position>
}

export const MAX_PARTY_SIZE = 5

export function createParty(id: PartyId, name: string): Party {
  return {
    id,
    name,
    knightIds: [],
    positions: new Map(),
  }
}

export function addKnightToParty(party: Party, knightId: KnightId, position?: Position): Party {
  if (party.knightIds.length >= MAX_PARTY_SIZE) {
    throw new Error(`Party is full. Maximum size is ${MAX_PARTY_SIZE} knights.`)
  }

  if (party.knightIds.includes(knightId)) {
    throw new Error('Knight is already in this party.')
  }

  const newKnightIds = [...party.knightIds, knightId]
  const newPositions = new Map(party.positions)

  if (position) {
    newPositions.set(knightId, position)
  } else {
    newPositions.set(knightId, getDefaultPosition(party.knightIds.length))
  }

  return {
    ...party,
    knightIds: newKnightIds,
    positions: newPositions,
  }
}

export function removeKnightFromParty(party: Party, knightId: KnightId): Party {
  if (!party.knightIds.includes(knightId)) {
    throw new Error('Knight is not in this party.')
  }

  const newKnightIds = party.knightIds.filter((id) => id !== knightId)
  const newPositions = new Map(party.positions)
  newPositions.delete(knightId)

  return {
    ...party,
    knightIds: newKnightIds,
    positions: newPositions,
  }
}

export function setKnightPosition(party: Party, knightId: KnightId, position: Position): Party {
  if (!party.knightIds.includes(knightId)) {
    throw new Error('Knight is not in this party.')
  }

  const newPositions = new Map(party.positions)
  newPositions.set(knightId, position)

  return {
    ...party,
    positions: newPositions,
  }
}

export function getKnightPosition(party: Party, knightId: KnightId): Position | undefined {
  return party.positions.get(knightId)
}

export function isPartyFull(party: Party): boolean {
  return party.knightIds.length >= MAX_PARTY_SIZE
}

export function getDefaultPosition(index: number): Position {
  const frontRow = [
    { x: 2, y: 3 },
    { x: 4, y: 3 },
    { x: 6, y: 3 },
  ]

  const backRow = [
    { x: 3, y: 5 },
    { x: 5, y: 5 },
  ]

  if (index < 3) {
    return frontRow[index]
  } else {
    return backRow[index - 3]
  }
}