// Equipment Service Functions
// Pure functions for equipment lookups and calculations

import type { StaticData } from '../types/staticData'
import type { Item, EquipmentSlot, WeaponComponent, WeaponType } from '../types/items'
import type { Knight, KnightEquipment } from '../types/knight'
import { CONFIG } from '../config'

/**
 * Look up an item by ID from static data
 */
export function getItem(itemId: string, staticData: StaticData): Item | undefined {
  return staticData.items.find((item) => item.id === itemId)
}

/**
 * Get the item equipped in a specific slot
 */
export function getEquippedItem(
  equipment: KnightEquipment,
  slot: EquipmentSlot,
  staticData: StaticData
): Item | undefined {
  const itemId = equipment[slot]
  if (!itemId) return undefined
  return getItem(itemId, staticData)
}

/**
 * Get the weapon component from equipped mainHand (if any)
 */
export function getEquippedWeapon(
  equipment: KnightEquipment,
  staticData: StaticData
): WeaponComponent | undefined {
  const mainHandItem = getEquippedItem(equipment, 'mainHand', staticData)
  return mainHandItem?.components?.weapon
}

/**
 * Check if the equipped mainHand weapon is two-handed
 */
export function isEquippedWeaponTwoHanded(
  equipment: KnightEquipment,
  staticData: StaticData
): boolean {
  const weapon = getEquippedWeapon(equipment, staticData)
  return weapon?.twoHanded ?? false
}

/**
 * Calculate total armor value from all equipped armor pieces
 */
export function calculateTotalArmor(
  equipment: KnightEquipment,
  staticData: StaticData
): number {
  let totalArmor = 0

  const armorSlots: EquipmentSlot[] = ['head', 'shoulders', 'chest', 'back', 'wrist', 'hands', 'belt', 'legs', 'feet']

  for (const slot of armorSlots) {
    const item = getEquippedItem(equipment, slot, staticData)
    if (item?.components?.armor) {
      totalArmor += item.components.armor.armor
    }
  }

  return totalArmor
}

/**
 * Calculate weapon damage range
 * Returns { min, max, avgDamage, attackSpeed } or undefined if no weapon equipped
 */
export function getWeaponStats(
  equipment: KnightEquipment,
  staticData: StaticData
): { minDamage: number; maxDamage: number; avgDamage: number; attackSpeed: number } | undefined {
  const weapon = getEquippedWeapon(equipment, staticData)
  if (!weapon) return undefined

  return {
    minDamage: weapon.minDamage,
    maxDamage: weapon.maxDamage,
    avgDamage: (weapon.minDamage + weapon.maxDamage) / 2,
    attackSpeed: weapon.attackSpeed,
  }
}

/**
 * Calculate damage reduction from armor
 * Uses diminishing returns formula: reduction = armor / (armor + BASE)
 * This means 100 armor = 50% reduction, 200 armor = 66% reduction, etc.
 */
export function calculateDamageReduction(armor: number): number {
  if (armor <= 0) return 0
  return armor / (armor + CONFIG.EQUIPMENT_ARMOR_REDUCTION_BASE)
}

/**
 * Apply armor damage reduction to incoming damage
 */
export function applyArmorReduction(rawDamage: number, armor: number): number {
  const reduction = calculateDamageReduction(armor)
  const reducedDamage = rawDamage * (1 - reduction)
  return Math.max(1, Math.floor(reducedDamage)) // Minimum 1 damage
}

/**
 * Check if a knight meets the requirements to equip an item
 */
export function canEquipItem(knight: Knight, item: Item): { canEquip: boolean; reason?: string } {
  const requirements = item.components?.equippable?.requirements
  if (!requirements) return { canEquip: true }

  if (requirements.level && knight.level < requirements.level) {
    return { canEquip: false, reason: `Requires level ${requirements.level}` }
  }
  if (requirements.strength && knight.strength < requirements.strength) {
    return { canEquip: false, reason: `Requires ${requirements.strength} strength` }
  }
  if (requirements.agility && knight.agility < requirements.agility) {
    return { canEquip: false, reason: `Requires ${requirements.agility} agility` }
  }
  if (requirements.intellect && knight.intellect < requirements.intellect) {
    return { canEquip: false, reason: `Requires ${requirements.intellect} intellect` }
  }

  return { canEquip: true }
}

/**
 * Get the equipment slot for an item (if equippable)
 */
export function getItemSlot(item: Item): EquipmentSlot | undefined {
  return item.components?.equippable?.slot
}

/**
 * Calculate attack cooldown in ms from attack speed
 * Attack speed is seconds between attacks (WoW-style), so cooldown = attackSpeed * 1000
 */
export function calculateAttackCooldown(attackSpeed: number): number {
  if (attackSpeed <= 0) return CONFIG.EQUIPMENT_DEFAULT_ATTACK_COOLDOWN
  return Math.floor(attackSpeed * 1000)
}

/**
 * Ranged weapon types that attack from a distance
 */
const RANGED_WEAPON_TYPES: WeaponType[] = ['bow', 'crossbow', 'gun', 'wand', 'staff']

/**
 * Check if a weapon type is ranged
 */
export function isRangedWeapon(type: WeaponType): boolean {
  return RANGED_WEAPON_TYPES.includes(type)
}

/**
 * Get the attack range for a weapon
 * Returns custom range if defined, otherwise default based on weapon type
 */
export function getWeaponRange(weapon: WeaponComponent | undefined): number {
  if (!weapon) return CONFIG.COMBAT_MELEE_ATTACK_RANGE // unarmed

  // Use custom range if defined
  if (weapon.range !== undefined) return weapon.range

  // Default ranges by weapon type
  switch (weapon.type) {
    case 'bow':
      return CONFIG.COMBAT_BOW_ATTACK_RANGE
    case 'crossbow':
    case 'gun':
    case 'wand':
    case 'staff':
      return CONFIG.COMBAT_RANGED_ATTACK_RANGE
    case 'polearm':
      return CONFIG.COMBAT_POLEARM_ATTACK_RANGE
    default:
      return CONFIG.COMBAT_MELEE_ATTACK_RANGE
  }
}
