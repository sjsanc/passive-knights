import { useState, useEffect } from 'react'
import { ChevronRight, ChevronDown } from 'lucide-react'
import { motion } from 'framer-motion'
import type { TreeNode } from './DataViewerTypes'

interface DataViewerTreeProps {
  nodes: TreeNode[]
  onNodeSelect: (node: TreeNode) => void
  expandToPath?: string | null
  highlightPath?: string | null
}

export function DataViewerTree({
  nodes,
  onNodeSelect,
  expandToPath,
  highlightPath
}: DataViewerTreeProps) {
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (expandToPath) {
      const segments = expandToPath.split('.')
      const pathsToExpand = segments.reduce<string[]>((acc, _, idx) => {
        const path = segments.slice(0, idx + 1).join('.')
        return [...acc, path]
      }, [])

      setExpandedPaths(prev => new Set([...prev, ...pathsToExpand]))

      setTimeout(() => {
        const element = document.getElementById(`node-${expandToPath}`)
        element?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      }, 300)
    }
  }, [expandToPath])

  const toggleExpand = (path: string) => {
    setExpandedPaths(prev => {
      const newSet = new Set(prev)
      if (newSet.has(path)) {
        newSet.delete(path)
      } else {
        newSet.add(path)
      }
      return newSet
    })
  }

  return (
    <div className="space-y-1">
      {nodes.map(node => (
        <TreeNodeComponent
          key={node.path}
          node={node}
          level={0}
          isExpanded={expandedPaths.has(node.path)}
          isHighlighted={highlightPath === node.path}
          onToggle={toggleExpand}
          onSelect={onNodeSelect}
          expandedPaths={expandedPaths}
          highlightPath={highlightPath}
        />
      ))}
    </div>
  )
}

interface TreeNodeComponentProps {
  node: TreeNode
  level: number
  isExpanded: boolean
  isHighlighted: boolean
  onToggle: (path: string) => void
  onSelect: (node: TreeNode) => void
  expandedPaths: Set<string>
  highlightPath?: string | null
}

function TreeNodeComponent({
  node,
  level,
  isExpanded,
  isHighlighted,
  onToggle,
  onSelect,
  expandedPaths,
  highlightPath,
}: TreeNodeComponentProps) {
  const hasChildren = node.children && node.children.length > 0
  const Icon = isExpanded ? ChevronDown : ChevronRight

  const handleClick = () => {
    if (!node.isLeaf) {
      onToggle(node.path)
    }
    onSelect(node)
  }

  const getItemCount = (): string | null => {
    if (Array.isArray(node.value)) {
      return `${node.value.length}`
    }
    if (typeof node.value === 'object' && node.value !== null) {
      return `${Object.keys(node.value).length}`
    }
    return null
  }

  const itemCount = getItemCount()

  return (
    <div>
      <motion.div
        id={`node-${node.path}`}
        className={`flex items-center gap-1 py-1 px-2 rounded cursor-pointer transition-colors ${
          isHighlighted
            ? 'bg-blue-600/20 border border-blue-500'
            : 'hover:bg-zinc-700 border border-transparent'
        }`}
        onClick={handleClick}
        style={{ paddingLeft: `${level * 16 + 8}px` }}
        animate={
          isHighlighted
            ? {
                borderColor: ['#3b82f6', '#60a5fa', '#3b82f6'],
              }
            : {}
        }
        transition={{ duration: 1.5, repeat: isHighlighted ? 1 : 0 }}
      >
        {hasChildren ? (
          <Icon size={16} className="text-zinc-400 flex-shrink-0" />
        ) : (
          <div className="w-4 flex-shrink-0" />
        )}
        <span className={`${level === 0 ? 'font-bold text-zinc-300' : 'text-white'} flex-shrink-0`}>
          {node.key}
        </span>
        {itemCount && (
          <span className="text-xs text-zinc-500 ml-1 flex-shrink-0">
            ({itemCount} {Array.isArray(node.value) ? 'items' : 'props'})
          </span>
        )}
      </motion.div>

      {isExpanded && hasChildren && (
        <div className="mt-0.5">
          {node.children!.map(child => (
            <TreeNodeComponent
              key={child.path}
              node={child}
              level={level + 1}
              isExpanded={expandedPaths.has(child.path)}
              isHighlighted={highlightPath === child.path}
              onToggle={onToggle}
              onSelect={onSelect}
              expandedPaths={expandedPaths}
              highlightPath={highlightPath}
            />
          ))}
        </div>
      )}
    </div>
  )
}
