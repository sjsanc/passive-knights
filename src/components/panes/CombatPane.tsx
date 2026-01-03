import { useState } from 'react'
import { Plus, X, Swords, BowArrow } from 'lucide-react'
import { useCombatGameState } from '../../stores/selectors'
import { RewardsBox } from './RewardsBox'
import { useCombatLoop } from '../../hooks/useCombatLoop'
import { useCombatStore } from '../../stores/combatStore'
import { CombatCanvas } from '../combat/CombatCanvas'
import { calculateKnightHp } from '../../services/combatService'
import { getEquippedWeapon, isRangedWeapon } from '../../services/equipmentService'
import { useShallow } from 'zustand/shallow'

export function CombatPane() {
  const { selectedPartyId, parties, knights, selectedKnightId, addKnightToParty, removeKnightFromParty, staticData } = useCombatGameState()
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null)

  // Helper to get weapon icon for a knight
  const getKnightWeaponIcon = (knightId: string) => {
    const knight = knights.get(knightId)
    if (!knight || !staticData) return null

    const weapon = getEquippedWeapon(knight.equipment, staticData)
    const isRanged = weapon ? isRangedWeapon(weapon.type) : false

    const IconComponent = isRanged ? BowArrow : Swords
    return <IconComponent size={16} className="text-zinc-300" strokeWidth={2.5} />
  }

  // Start combat loop
  useCombatLoop()

  // Get combat state with shallow comparison for real-time updates
  const { enemyEntities, knightEntities, isActive } = useCombatStore(
    useShallow((state) => ({
      enemyEntities: state.enemyEntities,
      knightEntities: state.knightEntities,
      isActive: state.isActive,
    }))
  )

  const selectedParty = parties.find((p) => p.id === selectedPartyId)
  const partyKnights = selectedParty?.knightIds.map((id) => knights.get(id)).filter((k) => k !== undefined) || []

  // Get knight HP for health bar
  const getKnightHp = (knightId: string) => {
    const knight = knights.get(knightId)
    if (!knight) return { current: 0, max: 0 }

    const maxHp = calculateKnightHp(knight)

    // If in combat, get current HP from combat entity
    if (isActive) {
      const combatEntity = knightEntities.find(e => e.sourceId === knightId)
      if (combatEntity) {
        return { current: combatEntity.currentHp, max: combatEntity.maxHp }
      }
    }

    // Not in combat, show full HP
    return { current: maxHp, max: maxHp }
  }

  const handleAddKnight = (_slotIndex: number) => {
    if (!selectedPartyId || !selectedKnightId) return

    // If knight is already in party, remove them first (to move to new slot)
    if (selectedParty?.knightIds.includes(selectedKnightId)) {
      removeKnightFromParty(selectedPartyId, selectedKnightId)
    }

    addKnightToParty(selectedPartyId, selectedKnightId)
  }

  const handleRemoveKnight = (knightId: string) => {
    if (!selectedPartyId) return
    removeKnightFromParty(selectedPartyId, knightId)
  }

  return (
    <div id="combat" className='bg-zinc-900 p-1 flex flex-col flex-1 gap-1'>
      <div
        className='title text-white bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px),
            repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)
          `,
          backgroundColor: 'rgb(24 24 27)'
        }}
      >
        <span>Combat</span>
      </div>

      {!selectedPartyId ? (
        <div className='flex flex-1 items-center justify-center border border-zinc-600'>
          <div className='text-zinc-500 text-lg'>Select a party first</div>
        </div>
      ) : (
        <>
          <div className='flex flex-1 border border-zinc-600 h-[500px]'>
            <div className='flex flex-col h-full gap-1 p-1 w-90'>
              {Array.from({ length: 5 }).map((_, index) => {
                const knight = partyKnights[index]
                const isHovered = hoveredSlot === index
                const canAddKnight = !knight && selectedKnightId
                const canRemoveKnight = knight && selectedKnightId

                return (
                  <div
                    key={index}
                    className={`flex-1 w-full bg-zinc-800 border-1 relative transition-colors ${isHovered && (canAddKnight || canRemoveKnight)
                      ? 'border-zinc-400'
                      : knight
                        ? 'border-zinc-600'
                        : 'border-zinc-600'
                      }`}
                    onMouseEnter={() => setHoveredSlot(index)}
                    onMouseLeave={() => setHoveredSlot(null)}
                  >
                    {knight ? (
                      // Filled slot with knight
                      <div className='flex flex-col h-full'>
                        <div className='flex flex-1'>
                          <div className='aspect-square bg-zinc-700 h-full relative border-r border-zinc-600'>
                            <img />
                            {/* Weapon icon overlay */}
                            {!isHovered && (
                              <div className='absolute bottom-1 right-1 bg-zinc-900/80 rounded-sm p-0.5'>
                                {getKnightWeaponIcon(knight.id)}
                              </div>
                            )}
                            {isHovered && canRemoveKnight && (
                              <button
                                onClick={() => handleRemoveKnight(knight.id)}
                                className='absolute inset-0 bg-zinc-900/90 flex items-center justify-center border-1 border-red-600 hover:bg-zinc-900 transition'
                              >
                                <X className='text-red-500' size={32} />
                              </button>
                            )}
                          </div>
                          {/* Name container with HP overlay */}
                          {(() => {
                            const hp = getKnightHp(knight.id)
                            const hpPercent = hp.max > 0 ? (hp.current / hp.max) * 100 : 0
                            return (
                              <div className='flex flex-col justify-between flex-1 min-w-0 relative overflow-hidden'>
                                {/* Content */}
                                <div className='p-2 flex flex-col'>
                                  <span className='text-white font-medium truncate relative z-10'>{knight.name}</span>
                                  <div className='flex items-center justify-between w-full relative z-10'>
                                    <span className='text-zinc-400 text-xs'>
                                      Lvl {knight.level} {knight.race.charAt(0).toUpperCase() + knight.race.slice(1)}
                                    </span>
                                  </div>
                                </div>
                                {/* HP bar overlay */}
                                <div className='relative h-3 bg-red-900/50'>
                                  <div
                                    className='h-full bg-red-500 transition-all duration-200 flex items-center justify-end pr-1'
                                    style={{ width: `${hpPercent}%` }}
                                  />
                                  <div className='absolute inset-0 flex items-center justify-center text-[9px] font-semibold text-white drop-shadow-lg pointer-events-none'>
                                    {hp.current} / {hp.max}
                                  </div>
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      </div>
                    ) : (
                      // Empty slot
                      <div className='flex h-full gap-2'>
                        <div className='aspect-square bg-zinc-900 h-full relative border-r border-zinc-800'>
                          {isHovered && canAddKnight && (
                            <button
                              onClick={() => handleAddKnight(index)}
                              className='absolute inset-0 bg-zinc-800/90 flex items-center justify-center border-1 border-lime-600 hover:bg-zinc-800 transition'
                            >
                              <Plus className='text-lime-500' size={32} />
                            </button>
                          )}
                        </div>
                        <div className='flex items-center text-zinc-600'>
                          Empty
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>

            <div className='flex-1 flex flex-col border-x border-zinc-600 items-center justify-center'>
              <CombatCanvas />
            </div>

            <div className='flex flex-col h-full gap-1 p-1 overflow-y-auto w-80 pixel-corners'>
              {enemyEntities.length > 0 ? (
                enemyEntities.map((enemy) => (
                  <div
                    key={enemy.id}
                    className={`h-18 w-full bg-zinc-800 border-1 relative transition-colors ${enemy.state === 'dead' ? 'border-zinc-700 opacity-50' : 'border-red-900'}`}
                  >
                    <div className='flex flex-col h-full'>
                      <div className='flex flex-1'>
                        {/* Name container with HP overlay */}
                        {(() => {
                          const hpPercent = enemy.maxHp > 0 ? (enemy.currentHp / enemy.maxHp) * 100 : 0
                          return (
                            <div className='flex flex-col justify-between flex-1 min-w-0 relative overflow-hidden'>
                              {/* Content */}
                              <div className='p-2 flex flex-col'>
                                <div className='flex items-center gap-1.5'>
                                  {/* Weapon icon */}
                                  <span className='text-zinc-500'>
                                    {enemy.isRanged ? <BowArrow size={12} strokeWidth={2} /> : <Swords size={12} strokeWidth={2} />}
                                  </span>
                                  <span className={`text-white font-medium truncate relative z-10 ${enemy.state === 'dead' ? 'line-through text-zinc-500' : ''}`}>
                                    {enemy.name}
                                  </span>
                                </div>
                                <div className='flex items-center justify-between w-full relative z-10'>
                                  <span className='text-zinc-400 text-xs'>
                                    Enemy
                                  </span>
                                </div>
                              </div>
                              {/* HP bar overlay */}
                              <div className='relative h-3 bg-red-900/50'>
                                <div
                                  className='h-full bg-red-500 transition-all duration-200 flex items-center justify-end pr-1'
                                  style={{ width: `${hpPercent}%` }}
                                />
                                <div className='absolute inset-0 flex items-center justify-center text-[9px] font-semibold text-white drop-shadow-lg pointer-events-none'>
                                  {enemy.currentHp} / {enemy.maxHp}
                                </div>
                              </div>
                            </div>
                          )
                        })()}
                        {/* <div className='aspect-square bg-red-900/50 h-full relative border-l border-red-900' /> */}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className='flex items-center justify-center h-full text-zinc-500 text-sm'>
                  No enemies
                </div>
              )}
            </div>
          </div>
          <RewardsBox />
        </>
      )}
    </div>
  )
}
