// Combat Loop Hook
// Manages the requestAnimationFrame loop for combat tick updates
// IMPORTANT: This loop runs independently of React's render cycle

import { useEffect, useRef } from 'react'
import { useCombatStore } from '../stores/combatStore'

export function useCombatLoop() {
  const animationRef = useRef<number>(0)
  const lastTickRef = useRef<number>(0)
  const isRunningRef = useRef<boolean>(false)

  // Subscribe only to the specific values needed for control flow
  // Using selectors prevents unnecessary re-renders from entity updates
  const isActive = useCombatStore((state) => state.isActive)
  const phase = useCombatStore((state) => state.phase)

  // Start/stop animation loop based on combat state
  useEffect(() => {
    const shouldRun = isActive && phase !== 'victory' && phase !== 'defeat'

    if (shouldRun && !isRunningRef.current) {
      isRunningRef.current = true
      lastTickRef.current = 0

      const loop = (timestamp: number) => {
        // Check if we should still be running
        const state = useCombatStore.getState()
        if (!state.isActive || state.phase === 'victory' || state.phase === 'defeat') {
          isRunningRef.current = false
          return
        }

        if (lastTickRef.current === 0) {
          lastTickRef.current = timestamp
        }

        const delta = timestamp - lastTickRef.current
        lastTickRef.current = timestamp

        // Call tick directly from store to avoid stale closures
        state.tick(delta)

        animationRef.current = requestAnimationFrame(loop)
      }

      animationRef.current = requestAnimationFrame(loop)
    } else if (!shouldRun && isRunningRef.current) {
      isRunningRef.current = false
      cancelAnimationFrame(animationRef.current)
    }

    return () => {
      if (isRunningRef.current) {
        isRunningRef.current = false
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [isActive, phase])

  // Auto-end combat when victory/defeat after delay
  useEffect(() => {
    if (phase === 'victory') {
      const timeout = setTimeout(() => useCombatStore.getState().endCombat(true), 2000)
      return () => clearTimeout(timeout)
    }
    if (phase === 'defeat') {
      const timeout = setTimeout(() => useCombatStore.getState().endCombat(false), 2000)
      return () => clearTimeout(timeout)
    }
  }, [phase])
}
