import { useState, useEffect } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import { useGameData } from '../../stores/selectors'
import { DataViewerTree } from './DataViewerTree'
import { DataViewerTable } from './DataViewerTable'
import { buildTreeNodes, type TreeNode, type ReferenceTarget } from './DataViewerTypes'

interface DataViewerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function DataViewerModal({ open, onOpenChange }: DataViewerModalProps) {
  const { staticData } = useGameData()
  const [selectedNode, setSelectedNode] = useState<TreeNode | null>(null)
  const [expandToPath, _setExpandToPath] = useState<string | null>(null)
  const [highlightPath, _setHighlightPath] = useState<string | null>(null)

  const treeNodes = staticData ? buildTreeNodes(staticData) : []

  useEffect(() => {
    if (open && treeNodes.length > 0 && !selectedNode) {
      setSelectedNode(treeNodes[0])
    }
  }, [open, treeNodes, selectedNode])

  const handleNodeSelect = (node: TreeNode) => {
    setSelectedNode(node)
  }

  const handleReferenceClick = (target: ReferenceTarget) => {
    const targetPath = `${target.section}.${target.id}`

    // Find the node with the target path
    const findNode = (nodes: TreeNode[]): TreeNode | null => {
      for (const node of nodes) {
        if (node.path === targetPath) {
          return node
        }
        if (node.children) {
          const found = findNode(node.children)
          if (found) return found
        }
      }
      return null
    }

    const targetNode = findNode(treeNodes)
    if (targetNode) {
      handleNodeSelect(targetNode)
    }
  }

  if (!staticData) {
    return null
  }

  const renderContent = () => {
    if (!selectedNode) {
      return (
        <div className="flex items-center justify-center h-full text-zinc-400">
          Select a node from the tree to view its data
        </div>
      )
    }

    if (selectedNode.isLeaf) {
      if (typeof selectedNode.value === 'object' && selectedNode.value !== null && !Array.isArray(selectedNode.value)) {
        return (
          <div>
            <h3 className="text-lg font-bold text-white mb-4">{selectedNode.key}</h3>
            <DataViewerTable
              data={selectedNode.value as Record<string, unknown>}
              onReferenceClick={handleReferenceClick}
            />
          </div>
        )
      }

      return (
        <div>
          <h3 className="text-lg font-bold text-white mb-4">{selectedNode.key}</h3>
          <div className="p-4 bg-zinc-900/50 rounded border border-zinc-600">
            <pre className="text-white text-sm overflow-auto">
              {JSON.stringify(selectedNode.value, null, 2)}
            </pre>
          </div>
        </div>
      )
    }

    if (typeof selectedNode.value === 'object' && selectedNode.value !== null && !Array.isArray(selectedNode.value)) {
      const entries = Object.entries(selectedNode.value)
      const flatData: Record<string, unknown> = {}

      for (const [key, value] of entries) {
        if (typeof value !== 'object' || value === null) {
          flatData[key] = value
        }
      }

      if (Object.keys(flatData).length > 0) {
        return (
          <div>
            <h3 className="text-lg font-bold text-white mb-4">{selectedNode.key}</h3>
            <DataViewerTable
              data={flatData}
              onReferenceClick={handleReferenceClick}
            />
          </div>
        )
      }
    }

    return (
      <div className="flex items-center justify-center h-full text-zinc-400">
        Expand the tree to view nested data
      </div>
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/60" />
        <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-zinc-800 border border-zinc-600 rounded-lg w-[90vw] max-w-[1400px] h-[90vh] flex flex-col">
          <div className="flex items-center justify-between p-6 pb-4 border-b border-zinc-600">
            <Dialog.Title className="text-xl text-white font-bold">
              Static Data Viewer
            </Dialog.Title>
            <Dialog.Close className="text-zinc-400 hover:text-white transition">
              <X size={24} />
            </Dialog.Close>
          </div>

          <div className="flex-1 flex overflow-hidden">
            <div className="w-[300px] border-r border-zinc-600 overflow-y-auto p-4">
              <DataViewerTree
                nodes={treeNodes}
                onNodeSelect={handleNodeSelect}
                expandToPath={expandToPath}
                highlightPath={highlightPath}
              />
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              {renderContent()}
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
