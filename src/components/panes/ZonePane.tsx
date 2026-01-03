import { CircleQuestionMarkIcon } from 'lucide-react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { motion } from 'framer-motion'
import { useZones, useGameData, useQuests } from '../../stores/selectors'

export function ZonePane() {
  const { unlockedZones, selectedZoneId, selectZone } = useZones()
  const { staticData } = useGameData()
  const { quests } = useQuests()
  const zones = staticData?.zones ?? []

  const selectedZone = zones.find(z => z.id === selectedZoneId)

  // Count completed quests per zone
  const completedQuestsByZone = new Map<string, number>()
  quests.forEach(quest => {
    if (quest.status === 'completed') {
      const count = completedQuestsByZone.get(quest.zoneId) || 0
      completedQuestsByZone.set(quest.zoneId, count + 1)
    }
  })

  return (
    <div className='bg-zinc-900 p-1 flex flex-col gap-1' style={{ height: '300px' }}>
      <div
        className='title text-white bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px),
            repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)
          `,
          backgroundColor: 'rgb(24 24 27)'
        }}
        id="zone"
      >
        <span>Zone</span>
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
                Zones represent different areas in the world where your parties can adventure. Each zone has unique challenges and rewards.
                <Tooltip.Arrow className="fill-zinc-700" width={16} height={8} />
                <Tooltip.Arrow className="fill-zinc-800" width={12} height={6} />
              </motion.div>
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </div>

      <div className='bg-zinc-800 border-1 border-zinc-600 flex-1 flex flex-col overflow-hidden'>
        {/* Horizontal scroll container */}
        <div className='flex gap-1 overflow-x-auto bg-zinc-900 p-1 border-b border-zinc-600'>
          {zones.map(zone => {
            const isLocked = !unlockedZones.has(zone.id)
            const isSelected = selectedZoneId === zone.id

            return (
              <button
                key={zone.id}
                onClick={() => !isLocked && selectZone(zone.id)}
                className={`
                  flex-shrink-0 w-40 p-1 border-1 transition-all focus:outline-none focus-visible:outline-none
                  ${isLocked
                    ? 'bg-zinc-900 border-zinc-700 text-zinc-600'
                    : isSelected
                      ? 'bg-zinc-700 border-zinc-500 text-white'
                      : 'bg-zinc-800 border-zinc-600 text-zinc-300 hover:border-zinc-500 hover:bg-zinc-750'
                  }
                `}
              >
                <div className='text-sm font-semibold truncate'>{zone.name}</div>
                <div className='text-xs mt-1'>
                  Lvl {zone.difficultyRange.min}-{zone.difficultyRange.max}
                </div>
                {isLocked && <div className='text-xs mt-1'>🔒 Locked</div>}
              </button>
            )
          })}
        </div>

        {/* Zone details */}
        {selectedZone && (
          <div className='flex-1 overflow-y-auto bg-green-900 border border-green-500 p-2 m-2 rounded'>
            <h3 className='text-white font-semibold mb-2' style={{ color: selectedZone.accentColor }}>{selectedZone.name}</h3>
            <div className='text-zinc-300 text-sm space-y-1'>
              <div>Level Range: {selectedZone.difficultyRange.min}-{selectedZone.difficultyRange.max}</div>
              <div>Quests Completed: {completedQuestsByZone.get(selectedZone.id) || 0}</div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
