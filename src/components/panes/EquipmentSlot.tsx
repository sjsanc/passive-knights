import type { EquipmentSlot } from '../../types/items'

interface EquipmentSlotProps {
  slotKey: EquipmentSlot
  displayName: string
  isSlotFilled: (slot: EquipmentSlot) => boolean
  getItemInitials: (slot: EquipmentSlot) => string
  getItemRarityColor: (slot: EquipmentSlot) => string
  getEquippedItemName: (slot: EquipmentSlot) => string
}

export function EquipmentSlotCard({
  slotKey,
  displayName,
  isSlotFilled,
  getItemInitials,
  getItemRarityColor,
  getEquippedItemName
}: EquipmentSlotProps) {
  const filled = isSlotFilled(slotKey)

  if (filled) {
    return (
      <div className={`border-1 flex items-center gap-2 text-xs ${
        filled
          ? 'bg-zinc-700 border-zinc-600 text-zinc-300'
          : 'bg-zinc-800 border-zinc-700 text-zinc-500'
      }`}>
        <div className={`h-full aspect-square border-r flex-shrink-0 flex items-center justify-center text-[10px] font-bold ${
          filled
            ? 'bg-zinc-800 border-zinc-600 text-zinc-400'
            : 'bg-zinc-900 border-zinc-700 text-zinc-700'
        }`}>
          {getItemInitials(slotKey)}
        </div>
        <div className='flex flex-col'>
          <span>{displayName}</span>
          <span className={getItemRarityColor(slotKey)}>{getEquippedItemName(slotKey)}</span>
        </div>
      </div>
    )
  }

  return (
    <div className='bg-zinc-800 border-1 border-zinc-700 flex items-center gap-2 text-zinc-500 text-xs'>
      <div className='h-full aspect-square bg-zinc-900 border-r border-zinc-700 flex-shrink-0'></div>
      <div className='flex flex-col'>
        <span>{displayName}</span>
        <span className='text-zinc-600'>empty</span>
      </div>
    </div>
  )
}
