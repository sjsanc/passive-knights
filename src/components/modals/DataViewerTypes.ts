import type { StaticData } from '../../types/staticData'

export interface ReferenceTarget {
  section: keyof StaticData
  id: string
}

export interface TreeNode {
  key: string
  path: string
  value: unknown
  isLeaf: boolean
  isReference: boolean
  referenceTarget?: ReferenceTarget
  children?: TreeNode[]
}

export interface NavigationState {
  expandedPaths: Set<string>
  highlightedPath: string | null
  scrollToPath: string | null
}

const REFERENCE_PATTERNS: Record<string, keyof StaticData> = {
  zoneId: 'zones',
  mobId: 'mobs',
  itemId: 'items',
  abilityId: 'abilities',
  questId: 'quests',
  enemyIds: 'mobs',
  nextZones: 'zones',
}

export function detectReferenceType(key: string): keyof StaticData | null {
  return REFERENCE_PATTERNS[key] || null
}

export function isReferenceField(key: string, value: unknown): boolean {
  const refType = detectReferenceType(key)
  if (!refType) return false

  if (typeof value === 'string') return true
  if (Array.isArray(value) && value.every(v => typeof v === 'string')) return true

  return false
}

export function parseReference(key: string, value: unknown): ReferenceTarget[] {
  const section = detectReferenceType(key)
  if (!section) return []

  if (typeof value === 'string') {
    return [{ section, id: value }]
  }

  if (Array.isArray(value)) {
    return value.map(id => ({ section, id: String(id) }))
  }

  return []
}

export function isPrimitive(value: unknown): boolean {
  return (
    value === null ||
    value === undefined ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  )
}

export function buildTreeNodes(data: StaticData): TreeNode[] {
  const rootNodes: TreeNode[] = []

  for (const [key, value] of Object.entries(data)) {
    const node = buildTreeNode(key, value, key, 0)
    rootNodes.push(node)
  }

  return rootNodes
}

function buildTreeNode(key: string, value: unknown, path: string, depth: number): TreeNode {
  const isRef = isReferenceField(key, value)

  if (isRef) {
    const targets = parseReference(key, value)
    return {
      key,
      path,
      value,
      isLeaf: true,
      isReference: true,
      referenceTarget: targets[0],
    }
  }

  if (isPrimitive(value)) {
    return {
      key,
      path,
      value,
      isLeaf: true,
      isReference: false,
    }
  }

  // Stop building children at depth 1 (tree shows 2 levels: root + children)
  const maxDepth = 1
  if (depth >= maxDepth) {
    return {
      key,
      path,
      value,
      isLeaf: true,
      isReference: false,
    }
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      return {
        key,
        path,
        value,
        isLeaf: true,
        isReference: false,
      }
    }

    const children = value.map((item, idx) => {
      const childKey = typeof item === 'object' && item !== null && 'id' in item
        ? String(item.id)
        : String(idx)
      const childPath = `${path}.${childKey}`
      return buildTreeNode(childKey, item, childPath, depth + 1)
    })

    return {
      key,
      path,
      value,
      isLeaf: false,
      isReference: false,
      children,
    }
  }

  if (typeof value === 'object' && value !== null) {
    const children = Object.entries(value).map(([childKey, childValue]) => {
      const childPath = `${path}.${childKey}`
      return buildTreeNode(childKey, childValue, childPath, depth + 1)
    })

    return {
      key,
      path,
      value,
      isLeaf: false,
      isReference: false,
      children,
    }
  }

  return {
    key,
    path,
    value,
    isLeaf: true,
    isReference: false,
  }
}
