import { useKnights, useGameData } from '../../stores/selectors'
import { calculateTotalArmor, getWeaponStats, getEquippedItem } from '../../services/equipmentService'
import { calculateKnightHp } from '../../services/combatService'
import { EquipmentSlotCard } from './EquipmentSlot'
import type { EquipmentSlot, ItemRarity } from '../../types/items'

const RARITY_COLORS: Record<ItemRarity, string> = {
  common: 'text-zinc-300',
  uncommon: 'text-lime-500',
  rare: 'text-sky-500',
  epic: 'text-purple-500',
  legendary: 'text-amber-500'
}

const EQUIPMENT_SLOTS: Array<{ key: EquipmentSlot; displayName: string }> = [
  { key: 'head', displayName: 'Head' },
  { key: 'chest', displayName: 'Chest' },
  { key: 'belt', displayName: 'Waist' },
  { key: 'wrist', displayName: 'Wrist' },
  { key: 'feet', displayName: 'Feet' },
  { key: 'hands', displayName: 'Hands' },
  { key: 'mainHand', displayName: 'Main Hand' },
  { key: 'offHand', displayName: 'Off Hand' }
]

export function InspectorPane() {
  const { selectedKnightId, knights } = useKnights()
  const { staticData } = useGameData()
  const selectedKnight = selectedKnightId ? knights.get(selectedKnightId) : null

  // Calculate stats
  const totalArmor = selectedKnight && staticData
    ? calculateTotalArmor(selectedKnight.equipment, staticData)
    : 0

  const weaponStats = selectedKnight && staticData
    ? getWeaponStats(selectedKnight.equipment, staticData)
    : undefined

  const totalHp = selectedKnight ? calculateKnightHp(selectedKnight) : 0

  // Helper to get equipped item name
  const getEquippedItemName = (slot: EquipmentSlot): string => {
    if (!selectedKnight || !staticData) return 'empty'
    const item = getEquippedItem(selectedKnight.equipment, slot, staticData)
    return item?.name || 'empty'
  }

  // Helper to get item rarity color
  const getItemRarityColor = (slot: EquipmentSlot): string => {
    if (!selectedKnight || !staticData) return 'text-zinc-400'
    const item = getEquippedItem(selectedKnight.equipment, slot, staticData)
    return item ? RARITY_COLORS[item.rarity] : 'text-zinc-600'
  }

  // Helper to get item initials
  const getItemInitials = (slot: EquipmentSlot): string => {
    if (!selectedKnight || !staticData) return ''
    const item = getEquippedItem(selectedKnight.equipment, slot, staticData)
    if (!item) return ''

    return item.name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  // Helper to check if slot is filled
  const isSlotFilled = (slot: EquipmentSlot): boolean => {
    if (!selectedKnight || !staticData) return false
    const item = getEquippedItem(selectedKnight.equipment, slot, staticData)
    return !!item
  }

  return (
    <div className='bg-zinc-900 p-1 flex flex-col gap-1 h-[500px]'>
      <div
        className='title text-white bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px),
            repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)
          `,
          backgroundColor: 'rgb(24 24 27)'
        }}
        id="inspector"
      >
        <span>Inspector</span>
      </div>

      <div className='bg-zinc-900 border-1 border-zinc-600 flex-1'>
        {selectedKnight ? (
          <div className='grid grid-cols-2 h-full'>
            {/* Left Column: Knight Details */}
            <div className='flex-1 flex flex-col p-2 gap-4 border-r border-zinc-600'>
              <div className='flex flex-col'>
                <h2 className='text-white text-xl font-semibold'>{selectedKnight.name}</h2>
                <p className='text-zinc-400'>
                  Level {selectedKnight.level} {selectedKnight.race.charAt(0).toUpperCase() + selectedKnight.race.slice(1)}
                </p>
              </div>

              <table className='w-full text-sm border-collapse'>
                <tbody>
                  <tr className='bg-zinc-800'>
                    <td className='text-zinc-400 py-1 px-2'>Strength</td>
                    <td className='text-red-500 font-semibold py-1 px-2 text-right'>{selectedKnight.strength}</td>
                  </tr>
                  <tr className='bg-zinc-900'>
                    <td className='text-zinc-400 py-1 px-2'>Agility</td>
                    <td className='text-lime-500 font-semibold py-1 px-2 text-right'>{selectedKnight.agility}</td>
                  </tr>
                  <tr className='bg-zinc-800'>
                    <td className='text-zinc-400 py-1 px-2'>Intellect</td>
                    <td className='text-sky-500 font-semibold py-1 px-2 text-right'>{selectedKnight.intellect}</td>
                  </tr>
                  <tr className='bg-zinc-900'>
                    <td className='text-zinc-400 py-1 px-2'>Spirit</td>
                    <td className='text-purple-500 font-semibold py-1 px-2 text-right'>{selectedKnight.spirit}</td>
                  </tr>
                  <tr className='bg-zinc-800'>
                    <td className='text-zinc-400 py-1 px-2'>HP</td>
                    <td className='text-white font-semibold py-1 px-2 text-right'>{totalHp}</td>
                  </tr>
                  <tr className='bg-zinc-900'>
                    <td className='text-zinc-400 py-1 px-2'>Armor</td>
                    <td className='text-white font-semibold py-1 px-2 text-right'>{totalArmor}</td>
                  </tr>
                  <tr className='bg-zinc-800'>
                    <td className='text-zinc-400 py-1 px-2'>Damage</td>
                    <td className='text-white font-semibold py-1 px-2 text-right'>
                      {weaponStats ? `${weaponStats.minDamage} - ${weaponStats.maxDamage}` : '1 - 3'}
                    </td>
                  </tr>
                  <tr className='bg-zinc-900'>
                    <td className='text-zinc-400 py-1 px-2'>Attack Speed</td>
                    <td className='text-white font-semibold py-1 px-2 text-right'>
                      {weaponStats ? weaponStats.attackSpeed.toFixed(1) : '1.0'}
                    </td>
                  </tr>
                  <tr className='bg-zinc-800'>
                    <td className='text-zinc-400 py-1 px-2'>Crit Chance</td>
                    <td className='text-amber-500 font-semibold py-1 px-2 text-right'>2%</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Right Column: Equipment Loadout */}
            <div className='grid grid-cols-2 grid-rows-4 gap-1 p-1 h-full'>
              {EQUIPMENT_SLOTS.map((slot, index) => (
                <EquipmentSlotCard
                  key={index}
                  slotKey={slot.key}
                  displayName={slot.displayName}
                  isSlotFilled={isSlotFilled}
                  getItemInitials={getItemInitials}
                  getItemRarityColor={getItemRarityColor}
                  getEquippedItemName={getEquippedItemName}
                />
              ))}
            </div>
          </div>
        ) : (
          <div className='text-zinc-400 flex items-center justify-center h-full pixel-corners'>No knight selected</div>
        )}
      </div>
    </div>
  )
}
