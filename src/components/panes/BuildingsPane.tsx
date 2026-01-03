import { CircleQuestionMarkIcon } from 'lucide-react'
import { useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { motion } from 'framer-motion'
import { useKnights, useResources } from '../../stores/selectors'

export function BuildingsPane() {
  const [activeTab, setActiveTab] = useState<'noticeboard' | 'main-hall' | 'for-hire'>('for-hire')
  const { knights, hireKnight, selectKnight } = useKnights()
  const { gold } = useResources()
  const hirableKnights = Array.from(knights.values()).filter((knight) => !knight.isHired)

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
        id="buildings"
      >
        <span>Buildings</span>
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
                Buildings are structures you can construct to unlock new features and capabilities. Each building can be upgraded to higher levels for enhanced benefits.
                <Tooltip.Arrow className="fill-zinc-700" width={16} height={8} />
                <Tooltip.Arrow className="fill-zinc-800" width={12} height={6} />
              </motion.div>
            </Tooltip.Content>
          </Tooltip.Portal>
        </Tooltip.Root>
      </div>

      <div className='w-full h-14 grid grid-cols-5 gap-1'>
        <button className='bg-zinc-800 border-1 border-orange-600 px-2 py-1 text-white flex flex-col items-center justify-center hover:bg-zinc-700 hover:border-orange-500 transition shadow-[0_0_15px_rgba(234,88,12,0.6)]'>
          <span>Tavern</span>
        </button>

        <button className='bg-zinc-900 border-1 border-zinc-800 px-2 py-1 text-zinc-700 flex flex-col items-center justify-center hover:bg-zinc-700 hover:border-zinc-500 transition'>
          <span>Empty</span>
        </button>

        <button className='bg-zinc-900 border-1 border-zinc-800 px-2 py-1 text-zinc-700 flex flex-col items-center justify-center hover:bg-zinc-700 hover:border-zinc-500 transition'>
          <span>Empty</span>
        </button>

        <button className='bg-zinc-900 border-1 border-zinc-800 px-2 py-1 text-zinc-700 flex flex-col items-center justify-center hover:bg-zinc-700 hover:border-zinc-500 transition'>
          <span>Empty</span>
        </button>

        <button className='bg-zinc-900 border-1 border-zinc-800 px-2 py-1 text-zinc-700 flex flex-col items-center justify-center hover:bg-zinc-700 hover:border-zinc-500 transition'>
          <span>Empty</span>
        </button>
      </div>

      <div className='bg-zinc-900 flex flex-col gap-1 border border-zinc-700 p-1 h-full'>
        <div className='flex gap-1'>
          <button
            onClick={() => setActiveTab('main-hall')}
            className={`flex-1 px-2 py-1 border-1 transition ${activeTab === 'main-hall'
              ? 'bg-zinc-700 border-zinc-600 text-white'
              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:border-zinc-600 hover:text-white'
              }`}
          >
            Main Hall
          </button>
          <button
            onClick={() => setActiveTab('for-hire')}
            className={`flex-1 px-2 py-1 border-1 transition flex items-center justify-center gap-2 ${activeTab === 'for-hire'
              ? 'bg-zinc-700 border-zinc-600 text-white'
              : 'bg-zinc-800 border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:border-zinc-600 hover:text-white'
              }`}
          >
            For Hire
            {hirableKnights.length > 0 && (
              <span className='bg-orange-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center'>
                {hirableKnights.length}
              </span>
            )}
          </button>
        </div>

        <div className='flex flex-col gap-1 flex-1 overflow-y-auto'>
          {activeTab === 'main-hall' && (
            <>
              {Array.from(knights.values())
                .filter((knight) => knight.isHired)
                .map((knight) => (
                  <div key={knight.id} onClick={() => selectKnight(knight.id)} className='flex h-16 bg-zinc-800 border-1 border-zinc-700 p-1 gap-2 hover:bg-zinc-750 hover:border-zinc-600 transition cursor-pointer'>
                    <div className='aspect-square bg-zinc-700'>
                      <img />
                    </div>
                    <div className='flex flex-col justify-center flex-1'>
                      <span className='text-white'>{knight.name}</span>
                      <div className='flex items-center justify-between w-full'>
                        <span className='text-zinc-400 text-sm'>Level {knight.level} {knight.race.charAt(0).toUpperCase() + knight.race.slice(1)}</span>
                        <div className='flex gap-1 text-sm font-medium'>
                          <span className='text-red-500'>{knight.strength}</span>
                          <span className='text-green-500'>{knight.agility}</span>
                          <span className='text-blue-500'>{knight.intellect}</span>
                          <span className='text-purple-500'>{knight.spirit}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              {Array.from(knights.values()).filter((knight) => knight.isHired).length === 0 && (
                <div className='text-zinc-400 text-center py-8'>No hired knights yet</div>
              )}
            </>
          )}

          {activeTab === 'for-hire' && (
            <div className='flex flex-col gap-1 h-full'>
              <div className='flex-1 overflow-y-auto flex flex-col gap-1'>
                {hirableKnights.map((knight) => (
                  <div key={knight.id} className='flex h-16 bg-zinc-800 border-1 border-zinc-700 p-1 gap-2 hover:bg-zinc-750 hover:border-zinc-600 transition cursor-pointer'>
                    <div className='aspect-square bg-zinc-700'>
                      <img />
                    </div>
                    <div className='flex flex-col justify-center flex-1'>
                      <span className='text-white'>{knight.name}</span>
                      <div className='flex items-center justify-between w-full'>
                        <span className='text-zinc-400 text-sm'>Level {knight.level} {knight.race.charAt(0).toUpperCase() + knight.race.slice(1)}</span>
                        <div className='flex gap-1 text-sm font-medium'>
                          <span className='text-red-500'>{knight.strength}</span>
                          <span className='text-green-500'>{knight.agility}</span>
                          <span className='text-blue-500'>{knight.intellect}</span>
                          <span className='text-purple-500'>{knight.spirit}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => hireKnight(knight.id)}
                      disabled={gold < knight.goldCost}
                      className={`flex flex-col aspect-square h-full text-xs items-center justify-center border-1 transition ${gold >= knight.goldCost
                        ? 'bg-zinc-800 border-zinc-700 hover:bg-zinc-700 hover:border-zinc-600 text-white cursor-pointer'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed'
                        }`}
                    >
                      <span>Hire</span>
                      <span>{knight.goldCost}g</span>
                    </button>
                  </div>
                ))}
              </div>
              <button className='w-full bg-zinc-800 hover:bg-zinc-700 hover:border-orange-600 text-white px-2 py-2 border-1 border-zinc-600 transition font-medium'>
                Upgrade Tavern
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
