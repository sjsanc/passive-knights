import { CircleQuestionMarkIcon } from 'lucide-react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { motion } from 'framer-motion'
import { useResources, useGameData } from '../../stores/selectors'
import { getItem } from '../../services/equipmentService'

export function InventoryPane() {
  const { gold, inventory } = useResources()
  const { staticData } = useGameData()
  return (
    <div className='bg-zinc-900 p-1 flex flex-col gap-1 flex-1'>
      <div
        className='title text-white bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px),
            repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)
          `,
          backgroundColor: 'rgb(24 24 27)'
        }}
        id="inventory"
      >
        <span>Inventory</span>
        <Tooltip.Root>
          <Tooltip.Trigger asChild>
            <button type="button">
              <CircleQuestionMarkIcon size={18} className='text-zinc-500 hover:text-white transition' />
            </button>
          </Tooltip.Trigger>
          <Tooltip.Portal>
            <Tooltip.Content asChild side="right" sideOffset={8}>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="bg-zinc-800 text-zinc-200 text-sm px-3 py-2 rounded border-2 border-zinc-700 max-w-xs shadow-xl z-50"
              >
                Your inventory stores all the gold, items, and equipment you've collected. Manage your resources wisely to equip your heroes for battle.
                <Tooltip.Arrow className="fill-zinc-700" width={16} height={8} />
                <Tooltip.Arrow className="fill-zinc-800" width={12} height={6} />
              </motion.div>
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </div>

      <div className='bg-zinc-800 border-1 border-zinc-600 flex flex-col flex-1 overflow-hidden'>
        {/* Currency Section */}
        <div className='bg-zinc-900/50 border-b-1 border-zinc-600 p-2'>
          <div className='flex items-center gap-2'>
            <div className='w-10 h-10 rounded border-2 border-yellow-600/50 bg-yellow-900/20 flex items-center justify-center'>
              <span className='text-yellow-500 text-sm font-bold'>G</span>
            </div>
            <div>
              <div className='text-xs text-zinc-400 uppercase tracking-wider'>
                Gold
              </div>
              <div className='text-lg text-yellow-500 font-semibold'>
                {gold}
              </div>
            </div>
          </div>
        </div>

        {/* Items Grid */}
        <div className='bg-zinc-900 flex-1 overflow-y-auto p-2'>
          {inventory.size === 0 ? (
            <div className='flex items-center justify-center h-full'>
              <p className='text-xs text-zinc-600 italic'>
                No items
              </p>
            </div>
          ) : (
            <div className='flex flex-wrap gap-2'>
              {Array.from(inventory.entries()).map(([itemId, quantity]) => {
                const item = staticData ? getItem(itemId, staticData) : null
                if (!item) return null

                return (
                  <div
                    key={itemId}
                    className='w-10 h-10 bg-zinc-700 rounded border border-zinc-600 flex flex-col items-center justify-center relative'
                    title={`${item.name} ×${quantity}`}
                  >
                    <span className='text-xs font-semibold text-zinc-300'>
                      {item.icon?.substring(0, 2).toUpperCase() || '?'}
                    </span>
                    {quantity > 1 && (
                      <span className='absolute -bottom-1 -right-1 w-5 h-5 bg-zinc-900 border border-zinc-600 rounded-full flex items-center justify-center text-xs text-zinc-300'>
                        {quantity > 9 ? '9+' : quantity}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
