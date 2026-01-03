import { ExternalLink } from 'lucide-react'
import { isReferenceField, parseReference, isPrimitive, type ReferenceTarget } from './DataViewerTypes'

interface DataViewerTableProps {
  data: Record<string, unknown>
  onReferenceClick: (target: ReferenceTarget) => void
}

export function DataViewerTable({ data, onReferenceClick }: DataViewerTableProps) {
  return (
    <div className="overflow-auto">
      <table className="w-full text-sm border-collapse">
        <tbody>
          {Object.entries(data).map(([key, value], idx) => (
            <tr
              key={key}
              className={idx % 2 === 0 ? 'bg-zinc-900/50' : 'bg-zinc-800/30'}
            >
              <td className="px-3 py-2 text-zinc-400 font-medium align-top whitespace-nowrap">
                {key}
              </td>
              <td className="px-3 py-2 text-white">
                {renderValue(key, value, onReferenceClick)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function renderValue(
  key: string,
  value: unknown,
  onReferenceClick: (target: ReferenceTarget) => void
): React.ReactNode {
  if (value === null || value === undefined) {
    return <span className="text-zinc-500 italic">null</span>
  }

  if (isReferenceField(key, value)) {
    const references = parseReference(key, value)

    if (Array.isArray(value)) {
      return (
        <div className="flex flex-wrap gap-2">
          {references.map((ref, idx) => (
            <button
              key={idx}
              onClick={() => onReferenceClick(ref)}
              className="text-blue-400 hover:text-blue-300 underline flex items-center gap-1"
            >
              {ref.id}
              <ExternalLink size={12} />
            </button>
          ))}
        </div>
      )
    }

    const ref = references[0]
    return (
      <button
        onClick={() => onReferenceClick(ref)}
        className="text-blue-400 hover:text-blue-300 underline flex items-center gap-1"
      >
        {String(value)}
        <ExternalLink size={12} />
      </button>
    )
  }

  if (typeof value === 'boolean') {
    return <span className={value ? 'text-green-400' : 'text-red-400'}>{String(value)}</span>
  }

  if (typeof value === 'number') {
    return <span className="text-purple-400">{value}</span>
  }

  if (typeof value === 'string') {
    return <span>{value}</span>
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <span className="text-zinc-500 italic">[]</span>
    }

    if (value.every(isPrimitive)) {
      return (
        <div className="flex flex-col gap-1">
          {value.map((item, idx) => (
            <span key={idx} className="text-zinc-300">
              {String(item)}
            </span>
          ))}
        </div>
      )
    }

    return <span className="text-zinc-500 italic">[{value.length} items]</span>
  }

  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value)
    if (entries.length === 0) {
      return <span className="text-zinc-500 italic">{'{}'}</span>
    }

    return (
      <div className="border border-zinc-600 rounded p-2 mt-1">
        <table className="w-full text-sm">
          <tbody>
            {entries.map(([nestedKey, nestedValue], idx) => (
              <tr
                key={nestedKey}
                className={idx % 2 === 0 ? 'bg-zinc-900/30' : 'bg-zinc-800/20'}
              >
                <td className="px-2 py-1 text-zinc-400 font-medium align-top whitespace-nowrap">
                  {nestedKey}
                </td>
                <td className="px-2 py-1 text-white">
                  {renderValue(nestedKey, nestedValue, onReferenceClick)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return <span className="text-zinc-500 italic">{String(value)}</span>
}
