import { useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useParties } from '../../stores/selectors'

interface CreatePartyModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreatePartyModal({ open, onOpenChange }: CreatePartyModalProps) {
  const [partyName, setPartyName] = useState('')
  const { createParty } = useParties()

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (partyName.trim()) {
      createParty(partyName.trim())
      setPartyName('')
      onOpenChange(false)
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-zinc-800 border border-zinc-600 p-6 rounded-lg w-96 max-w-[90vw]">
          <Dialog.Title className="text-xl text-white font-bold mb-4">
            Create New Party
          </Dialog.Title>

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="party-name" className="block text-sm text-zinc-300 mb-2">
                Party Name
              </label>
              <input
                id="party-name"
                type="text"
                value={partyName}
                onChange={(e) => setPartyName(e.target.value)}
                className="w-full px-3 py-2 bg-zinc-900 border border-zinc-600 text-white rounded focus:outline-none focus:border-zinc-400"
                placeholder="Enter party name..."
                autoFocus
              />
            </div>

            <div className="flex justify-end gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="px-4 py-2 bg-zinc-700 text-white rounded hover:bg-zinc-600"
                >
                  Cancel
                </button>
              </Dialog.Close>
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-500 disabled:bg-zinc-700 disabled:text-zinc-500"
                disabled={!partyName.trim()}
              >
                Create
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
