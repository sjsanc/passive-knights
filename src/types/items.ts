import type { EffectTrigger } from './effects'
import type { ActionSequence, ResourceType } from './actions'

// Item Type Definitions

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary'

export type ItemCategory = 'consumable' | 'equipment' | 'resource' | 'tome'

// Equipment slots - Full MMO slot system
export type EquipmentSlot =
  // Armor slots
  | 'head' // Helm, Hat, Hood
  | 'shoulders' // Pauldrons, Spaulders
  | 'chest' // Chestplate, Robe, Vest
  | 'back' // Cloak, Cape
  | 'wrist' // Bracers, Vambraces
  | 'hands' // Gloves, Gauntlets
  | 'belt' // Belt, Sash
  | 'legs' // Leggings, Greaves
  | 'feet' // Boots, Sabatons
  // Weapons
  | 'mainHand' // Primary weapon
  | 'offHand' // Shield, Offhand weapon, Focus
  // Accessories
  | 'neck' // Amulet, Necklace
  | 'ring1' // First ring slot
  | 'ring2' // Second ring slot
  | 'trinket1' // First trinket slot
  | 'trinket2' // Second trinket slot

// Weapon types
export type WeaponType =
  | 'sword'
  | 'axe'
  | 'mace'
  | 'dagger'
  | 'polearm' // extended melee range
  | 'bow' // longest range
  | 'crossbow' // bonus vs heavy armor (future)
  | 'gun' // bonus vs medium armor (future)
  | 'wand' // ranged magic autoattack
  | 'staff' // ranged magic

// Armor material types
export type ArmorType = 'cloth' | 'leather' | 'mail' | 'plate'

// Component interfaces
export interface WeaponComponent {
  type: WeaponType
  minDamage: number
  maxDamage: number
  attackSpeed: number // seconds between attacks (WoW-style)
  twoHanded?: boolean
  range?: number // custom attack range in pixels (omit for default based on type)
  onHit?: EffectTrigger[] // effects to apply when this weapon hits
}

export interface ArmorComponent {
  type: ArmorType
  armor: number // flat armor value
}

export interface EquippableComponent {
  slot: EquipmentSlot
  requirements?: {
    level?: number
    strength?: number
    agility?: number
    intellect?: number
  }
}

// Consumable trigger conditions
export type ConsumableTrigger =
  | 'quest_start' // Used at beginning of quest
  | 'hp_below' // When HP drops below threshold
  | 'mana_below' // When mana drops below threshold
  | 'on_death' // When entity dies (before death resolves)

// Consumable component for items that can be used
export interface ConsumableComponent {
  trigger: ConsumableTrigger
  triggerThreshold?: number // % threshold for hp_below/mana_below (e.g., 30 = 30%)
  charges?: number // how many uses, default 1

  // Actions to execute when triggered
  actions: ActionSequence
}

// Resource grant component for items that provide resource pools
export interface ResourceGrantComponent {
  resourceType: ResourceType
  amount: number // max resource granted
  regenPerSecond?: number // optional regen boost
}

export interface ItemComponents {
  weapon?: WeaponComponent
  armor?: ArmorComponent
  equippable?: EquippableComponent
  consumable?: ConsumableComponent
  resourceGrant?: ResourceGrantComponent
}

export interface Item {
  id: string
  name: string
  description: string
  rarity: ItemRarity
  category: ItemCategory
  icon: string // Reference to icon/sprite (e.g., 'potion-health')
  components?: ItemComponents
}
