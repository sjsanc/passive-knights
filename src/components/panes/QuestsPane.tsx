import { CircleQuestionMarkIcon, RefreshCwIcon } from 'lucide-react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { motion } from 'framer-motion'
import { useMemo } from 'react'
import { useQuests, useGameData, useSelection } from '../../stores/selectors'
import type { Quest } from '../../types/quests'
import { useShallow } from 'zustand/shallow'
import { useGameStore } from '../../stores/gameStore'

function QuestCard({ quest, partyHasActiveQuest }: { quest: Quest; partyHasActiveQuest: boolean }) {
  const { staticData, selectedQuestId, selectQuest } = useGameStore(
    useShallow((state) => ({
      staticData: state.staticData,
      selectedQuestId: state.selectedQuestId,
      selectQuest: state.selectQuest,
    }))
  )
  const zone = staticData?.zones.find((z) => z.id === quest.zoneId)

  const isSelected = selectedQuestId === quest.id
  const isDisabled = partyHasActiveQuest

  return (
    <div
      onClick={() => !isDisabled && selectQuest(quest.id)}
      className={`border-1 p-2 transition ${
        isDisabled
          ? 'bg-zinc-800 border-zinc-600 cursor-not-allowed opacity-50'
          : `hover:bg-zinc-700 hover:border-zinc-500 cursor-pointer ${isSelected ? 'bg-zinc-700 border-zinc-500' : 'bg-zinc-800 border-zinc-600'}`
      }`}
    >
      <div className='flex flex-col items-start justify-between mb-2'>
        <h3 className='text-white text-2xl title'>{quest.name}</h3>
        <p className='text-zinc-300 text-sm mb-2'>
          {quest.description}
        </p>
        <div className='flex gap-1'>
          <span
            className='text-xs px-2 py-0.5 rounded border whitespace-nowrap font-medium'
            style={{
              color: zone?.accentColor,
              borderColor: zone?.accentColor,
              backgroundColor: `${zone?.accentColor}15`
            }}
          >
            {zone?.name || quest.zoneId}
          </span>
          <span className={`text-xs px-2 py-0.5 rounded border bg-zinc-900 text-zinc-300 border-zinc-700 whitespace-nowrap`}>
            Difficulty: {quest.difficulty}
          </span>
          <span className='text-xs bg-zinc-700 text-zinc-300 px-2 py-0.5 rounded border border-zinc-600 whitespace-nowrap'>
            Length: {quest.type}
          </span>
        </div>
      </div>
    </div>
  )
}

export function QuestsPane() {
  const { quests, generateNewQuests } = useQuests()
  const { isDataLoaded } = useGameData()
  const { selectedPartyId } = useSelection()

  const availableQuests = useMemo(
    () => Array.from(quests.values()).filter((q) => q.status === 'available'),
    [quests]
  )

  const partyHasActiveQuest = useMemo(
    () => selectedPartyId ? Array.from(quests.values()).some((q) => q.status === 'active' && q.assignedPartyId === selectedPartyId) : false,
    [quests, selectedPartyId]
  )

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
        id="quests"
      >
        <span>Quests</span>
        <div className='flex items-center gap-2'>
          <button
            type="button"
            onClick={() => generateNewQuests(3)}
            disabled={!isDataLoaded}
            className='text-zinc-400 hover:text-white transition disabled:opacity-50 disabled:cursor-not-allowed'
            title='Refresh quests'
          >
            <RefreshCwIcon size={16} />
          </button>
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
                  Quests are missions you can assign to your parties. Complete quests to earn gold, experience, and rare items. Higher difficulty quests offer greater rewards.
                  <Tooltip.Arrow className="fill-zinc-700" width={16} height={8} />
                  <Tooltip.Arrow className="fill-zinc-800" width={12} height={6} />
                </motion.div>
              </Tooltip.Content>
            </Tooltip.Portal>
          </Tooltip.Root>
        </div>
      </div>

      <div className='bg-zinc-900 border-1 border-zinc-600 p-1 flex-1 overflow-y-auto flex flex-col gap-2'>
        {!isDataLoaded && (
          <div className='text-zinc-400 text-center p-4'>
            Loading quests...
          </div>
        )}
        {isDataLoaded && availableQuests.length === 0 && (
          <div className='text-zinc-400 text-center p-4'>
            No quests available. Click the refresh button to generate new quests.
          </div>
        )}
        {availableQuests.map((quest) => (
          <QuestCard key={quest.id} quest={quest} partyHasActiveQuest={partyHasActiveQuest} />
        ))}
      </div>
    </div>
  )
}
