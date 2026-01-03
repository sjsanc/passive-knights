import { useShallow } from 'zustand/shallow'
import { useGameStore } from '../../stores/gameStore'
import { useCombatStore } from '../../stores/combatStore'

export function RewardsBox() {
  const { selectedQuestId, quests, staticData, selectedPartyId, parties } = useGameStore(
    useShallow((state) => ({
      selectedQuestId: state.selectedQuestId,
      quests: state.quests,
      staticData: state.staticData,
      selectedPartyId: state.selectedPartyId,
      parties: state.parties,
    }))
  )
  const zones = staticData?.zones
  const items = staticData?.items

  const { startCombat, isCombatActive, currentWaveIndex } = useCombatStore(
    useShallow((state) => ({
      startCombat: state.startCombat,
      isCombatActive: state.isActive,
      currentWaveIndex: state.currentWaveIndex,
    }))
  )

  const selectedQuest = selectedQuestId ? quests.get(selectedQuestId) : null
  const selectedParty = selectedPartyId ? parties.find((p) => p.id === selectedPartyId) : null
  const hasPartyMembers = selectedParty && selectedParty.knightIds.length > 0
  const questZone = selectedQuest ? zones?.find((z) => z.id === selectedQuest.zoneId) : null

  const handleEmbark = () => {
    if (!selectedQuest || !selectedPartyId) return
    startCombat(selectedQuest.id, selectedPartyId)
  }

  if (!selectedQuest) {
    return (
      <div className='p-4 border border-zinc-600 flex items-center justify-center h-20'>
        <span className='text-zinc-500'>Select a quest</span>
      </div>
    )
  }

  const totalWaves = selectedQuest.waves.length

  // Get guaranteed quest rewards to preview (100% drops only)
  const rewardPreviews = selectedQuest.questRewards
    ?.filter((r) => r.dropChance === 1.0) // Only show guaranteed rewards
    .slice(0, 3) // Top 3
    .map((reward) => items?.find((item) => item.id === reward.itemId))
    .filter((item): item is NonNullable<typeof item> => item !== undefined) || []

  return (
    <div className='border border-amber-600 flex items-center gap-4 shadow-[0_0_15px_rgba(234,88,12,0.6)] h-20'>
      <div className='flex flex-col justify-between h-full p-3 w-[20%]'>
        <span className='text-white font-semibold title text-2xl truncate'>{selectedQuest.name}</span>
        {questZone && (
          <span className="uppercase font-mono font-semibold text-sm" style={{ color: questZone.accentColor }}>{questZone.name}</span>
        )}
      </div>

      <div className='flex flex-col justify-between h-full p-3 w-[10%]'>
        <span className='text-xs text-zinc-500 font-semibold'>Progress</span>
        <span className='text-white font-semibold'>
          {selectedQuest.status === 'active' ? currentWaveIndex + 1 : 0}/{totalWaves}
        </span>
      </div>

      <div className='flex flex-col justify-between h-full p-3 w-[5%]'>
        <span className='text-xs text-zinc-500 font-semibold'>Difficulty</span>
        <span className='text-white font-semibold'>{selectedQuest.difficulty}</span>
      </div>

      {rewardPreviews.length > 0 && (
        <div className='flex flex-col justify-between h-full p-3 w-[15%]'>
          <span className='text-zinc-500 text-xs font-semibold'>Quest Rewards</span>
          <div className='flex gap-2'>
            {rewardPreviews.map((item) => (
              <div
                key={item.id}
                className='w-8 h-8 bg-zinc-700 rounded border border-zinc-600 flex items-center justify-center'
                title={item.name}
              >
                <span className='text-xs text-zinc-400 font-semibold'>
                  {item.icon.substring(0, 2).toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={handleEmbark}
        className='px-4 h-full ml-auto bg-amber-500  hover:bg-orange-500 text-white font-semibold border-l border-amber-600 hover:border-orange-500 transition disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_15px_rgba(234,88,12,0.6)] flex items-center justify-center text-orange-400 title text-2xl cursor-pointer'
        disabled={selectedQuest.status !== 'available' || isCombatActive || !hasPartyMembers}
      >
        {isCombatActive ? 'In Combat...' : 'Embark'}
      </button>
    </div>
  )
}
