import { useState } from 'react'
import { useParties, useGameData } from '../../stores/selectors'
import { CreatePartyModal } from '../modals/CreatePartyModal'

export function PartiesPane() {
  const [isModalOpen, setIsModalOpen] = useState(false)
  const { parties, selectedPartyId, totalAllowedParties, selectParty } = useParties()
  const { staticData } = useGameData()

  const maxPartySlots = staticData?.config.party.maxParties ?? 3
  const availableEmptySlots = totalAllowedParties - parties.length
  const disabledEmptySlots = maxPartySlots - parties.length - availableEmptySlots

  return (
    <div className='bg-zinc-900 p-1 flex flex-col gap-1'>
      <div
        className='title text-white bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'
        style={{
          backgroundImage: `
            repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px),
            repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)
          `,
          backgroundColor: 'rgb(24 24 27)'
        }}
        id="parties"
      >
        <span>Parties</span>
      </div>

      <div className='grid grid-cols-3 gap-1 h-18'>
        {parties.map((party) => (
          <button
            key={party.id}
            onClick={() => selectParty(party.id)}
            className={`h-full border-1 px-2 py-1 text-white flex flex-col items-center justify-center transition-colors ${
              selectedPartyId === party.id
                ? 'bg-zinc-700 border-zinc-500'
                : 'bg-zinc-800 border-zinc-600 hover:bg-zinc-750'
            }`}
          >
            <span>{party.name}</span>
            <span className='text-xs text-zinc-400'>{party.knightIds?.length ?? 0}/5</span>
          </button>
        ))}

        {Array.from({ length: availableEmptySlots }).map((_, index) => (
          <button
            key={`empty-available-${index}`}
            onClick={() => setIsModalOpen(true)}
            className='h-full bg-zinc-900 border-1 border-zinc-600 px-2 py-1 text-zinc-600 flex items-center justify-center hover:bg-zinc-800 hover:text-zinc-500'
          >
            Empty Party
          </button>
        ))}

        {Array.from({ length: disabledEmptySlots }).map((_, index) => (
          <div
            key={`empty-disabled-${index}`}
            className='h-full bg-zinc-900 border-1 border-zinc-600 px-2 py-1 text-zinc-600 flex items-center justify-center'
          >
            Empty Party
          </div>
        ))}
      </div>

      <CreatePartyModal open={isModalOpen} onOpenChange={setIsModalOpen} />
    </div>
  )
}
