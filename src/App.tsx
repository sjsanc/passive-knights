import { useEffect, useState } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'
import { Database as DatabaseIcon } from 'lucide-react'
import { BuildingsPane } from './components/panes/BuildingsPane'
import { InventoryPane } from './components/panes/InventoryPane'
import { PartiesPane } from './components/panes/PartiesPane'
import { CombatPane } from './components/panes/CombatPane'
import { InspectorPane } from './components/panes/InspectorPane'
import { ZonePane } from './components/panes/ZonePane'
import { QuestsPane } from './components/panes/QuestsPane'
import { useGameStore } from './stores/gameStore'
import { DataViewerModal } from './components/modals/DataViewerModal'

function App() {
  const { loadData, isDataLoaded, dataLoadError, newGame } = useGameStore()
  const [dataViewerOpen, setDataViewerOpen] = useState(false)

  useEffect(() => {
    loadData().then(() => {
      newGame()
    })
  }, [])

  if (dataLoadError) {
    return (
      <div className='h-screen flex items-center justify-center bg-zinc-950'>
        <div className='text-center'>
          <h1 className='text-red-500 text-2xl mb-4'>Error Loading Game Data</h1>
          <p className='text-white'>{dataLoadError}</p>
        </div>
      </div>
    )
  }

  if (!isDataLoaded) {
    return (
      <div className='h-screen flex items-center justify-center bg-zinc-950'>
        <div className='text-center'>
          <h1 className='text-white text-2xl'>Loading...</h1>
        </div>
      </div>
    )
  }

  return (
    <Tooltip.Provider delayDuration={0}>
    <div className='h-screen flex flex-col gap-1 bg-zinc-950 p-2'>
      <main className='h-full flex gap-1'>
        <div id="left" className='w-[450px] flex flex-col gap-1'>
          <div className='bg-zinc-900 p-1'>
            <div id="topbar" className='bg-zinc-800 border-1 border-zinc-600 px-2 py-1 flex items-center justify-between'>
              <h1 className='text-white'>Passive Knights</h1>
              <button
                onClick={() => setDataViewerOpen(true)}
                className="text-zinc-400 hover:text-white transition p-1"
                aria-label="View Static Data"
              >
                <DatabaseIcon size={18} />
              </button>
            </div>
          </div>
          <BuildingsPane />
          <InventoryPane />
        </div>

        <div id="center" className='flex-1 flex flex-col gap-1'>
          <PartiesPane />
          <CombatPane />
          <InspectorPane />
        </div>

        <div id="right" className='w-[450px] flex flex-col gap-1'>
          <ZonePane />
          <QuestsPane />
        </div>
      </main>
    </div>
    <DataViewerModal
      open={dataViewerOpen}
      onOpenChange={setDataViewerOpen}
    />
    </Tooltip.Provider>
  )
}

export default App
