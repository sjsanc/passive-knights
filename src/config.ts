// Global configuration loaded from public/data/config.json
// Config must be initialized before use via initializeConfig()

import type { GameConfig } from './types/config'

// Module-level cache for loaded config data
let loadedConfig: GameConfig | null = null

/**
 * Initialize the config cache with loaded data from public/data/config.json
 * Called by dataLoader.ts after fetching config.json
 * Must be called before the React app mounts
 */
export function initializeConfig(config: GameConfig): void {
  loadedConfig = config
}

/**
 * Get the current config
 * Throws if config has not been initialized
 */
export function getConfig(): GameConfig {
  if (!loadedConfig) {
    throw new Error('Config not initialized. Call initializeConfig() before accessing config.')
  }
  return loadedConfig
}

/**
 * CONFIG object for direct property access
 * Requires config to be initialized first
 */
export const CONFIG: GameConfig = new Proxy({} as GameConfig, {
  get(_target, prop: string) {
    const config = getConfig()
    return config[prop as keyof GameConfig]
  },
})

// Derived constants - computed from current config values
export function getBorderSize(): number {
  const config = getConfig()
  return config.COMBAT_BORDER_SQUARES * config.COMBAT_GRID_SIZE
}

export function getWorldWidth(): number {
  const config = getConfig()
  return config.COMBAT_CANVAS_WIDTH + getBorderSize() * 2
}

export function getWorldHeight(): number {
  const config = getConfig()
  return config.COMBAT_CANVAS_HEIGHT + getBorderSize() * 2
}

export function getPathableMinX(): number {
  return getBorderSize()
}

export function getPathableMaxX(): number {
  return getWorldWidth() - getBorderSize()
}

export function getPathableMinY(): number {
  return getBorderSize()
}

export function getPathableMaxY(): number {
  return getWorldHeight() - getBorderSize()
}
