import { useRef, useEffect, useState, useMemo } from 'react'
import { useCombatStore } from '../../stores/combatStore'
import { useGameStore } from '../../stores/gameStore'
import {
  CONFIG,
  getBorderSize,
  getWorldWidth,
  getWorldHeight,
} from '../../config'
import { getIconImage } from '../../utils/iconCache'

const CONTAINER_HEIGHT = 450
const FADE_DURATION = 400 // ms for fade-in animations

export function CombatCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Track phase transitions for fade-in animations
  const phaseStartTimeRef = useRef<number>(0)
  const lastPhaseRef = useRef<string>('idle')
  const countdownStartTimeRef = useRef<number>(0)
  const lastCountdownValueRef = useRef<number>(0)

  // Canvas dimensions - height is fixed, width adapts to container
  const [width, setWidth] = useState(() => CONFIG.COMBAT_CANVAS_WIDTH)
  const height = CONTAINER_HEIGHT

  // Cached weapon icons for canvas rendering
  const [iconImages, setIconImages] = useState<{
    melee: HTMLImageElement | null
    ranged: HTMLImageElement | null
  }>({ melee: null, ranged: null })

  // Track container width with ResizeObserver
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: containerWidth } = entry.contentRect
        if (containerWidth > 0) {
          setWidth(Math.floor(containerWidth))
        }
      }
    })

    resizeObserver.observe(container)

    // Initial size
    const rect = container.getBoundingClientRect()
    if (rect.width > 0) {
      setWidth(Math.floor(rect.width))
    }

    return () => resizeObserver.disconnect()
  }, [])

  // Load weapon icons for canvas rendering
  useEffect(() => {
    const loadIcons = async () => {
      try {
        const [melee, ranged] = await Promise.all([
          getIconImage('melee'),
          getIconImage('ranged'),
        ])
        setIconImages({ melee, ranged })
      } catch (error) {
        console.error('Failed to load weapon icons:', error)
      }
    }
    loadIcons()
  }, [])

  // Camera is centered on the playable area (inner board)
  // Memoize to prevent unnecessary effect reruns
  const boardCenterX = getBorderSize() + CONFIG.COMBAT_CANVAS_WIDTH / 2
  const boardCenterY = getBorderSize() + CONFIG.COMBAT_CANVAS_HEIGHT / 2
  const camera = useMemo(() => ({
    x: boardCenterX - width / 2,
    y: boardCenterY - height / 2,
  }), [boardCenterX, boardCenterY, width, height])

  // Render loop - runs independently of React's render cycle
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animationId: number

    const render = () => {
      // Read state directly from store for latest values
      const {
        isActive,
        phase,
        knightEntities,
        enemyEntities,
        damageNumbers,
        activeProjectiles,
        currentWaveIndex,
        totalWaves,
        countdownValue,
      } = useCombatStore.getState()

      // Clear canvas with border color (fills any area outside world bounds)
      ctx.fillStyle = '#0d0d0d'
      ctx.fillRect(0, 0, width, height)

      // Save context for camera transform
      ctx.save()
      ctx.translate(-camera.x, -camera.y)

      // Draw pathable area background
      ctx.fillStyle = '#222'
      ctx.fillRect(getBorderSize(), getBorderSize(), CONFIG.COMBAT_CANVAS_WIDTH, CONFIG.COMBAT_CANVAS_HEIGHT)

      // Draw grid over entire world
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)'
      ctx.lineWidth = 1
      for (let x = 0; x <= getWorldWidth(); x += CONFIG.COMBAT_GRID_SIZE) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, getWorldHeight())
        ctx.stroke()
      }
      for (let y = 0; y <= getWorldHeight(); y += CONFIG.COMBAT_GRID_SIZE) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(getWorldWidth(), y)
        ctx.stroke()
      }

      // Draw brighter grid for pathable area
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)'
      for (let x = getBorderSize(); x <= getBorderSize() + CONFIG.COMBAT_CANVAS_WIDTH; x += CONFIG.COMBAT_GRID_SIZE) {
        ctx.beginPath()
        ctx.moveTo(x, getBorderSize())
        ctx.lineTo(x, getBorderSize() + CONFIG.COMBAT_CANVAS_HEIGHT)
        ctx.stroke()
      }
      for (let y = getBorderSize(); y <= getBorderSize() + CONFIG.COMBAT_CANVAS_HEIGHT; y += CONFIG.COMBAT_GRID_SIZE) {
        ctx.beginPath()
        ctx.moveTo(getBorderSize(), y)
        ctx.lineTo(getBorderSize() + CONFIG.COMBAT_CANVAS_WIDTH, y)
        ctx.stroke()
      }

      // Draw pathable area border
      ctx.strokeStyle = 'rgba(100, 200, 150, 0.3)'
      ctx.lineWidth = 2
      ctx.strokeRect(getBorderSize(), getBorderSize(), CONFIG.COMBAT_CANVAS_WIDTH, CONFIG.COMBAT_CANVAS_HEIGHT)

      // If no active combat, just continue the render loop without showing entities
      if (!isActive) {
        ctx.restore()
        animationId = requestAnimationFrame(render)
        return
      }

      // Draw all entities
      const allEntities = [...knightEntities, ...enemyEntities]
      for (const entity of allEntities) {
        const isDead = entity.state === 'dead'
        const isKnight = entity.isKnight

        // Draw entity circle
        ctx.fillStyle = isDead ? '#444' : isKnight ? '#4a9' : '#a44'
        ctx.beginPath()
        ctx.arc(entity.position.x, entity.position.y, entity.collisionRadius, 0, Math.PI * 2)
        ctx.fill()

        // Draw weapon icon (centered on entity)
        if (!isDead && iconImages.melee && iconImages.ranged) {
          const icon = entity.isRanged ? iconImages.ranged : iconImages.melee
          if (icon.complete) {
            const iconSize = 18
            ctx.save()
            ctx.globalAlpha = 0.9
            ctx.drawImage(
              icon,
              entity.position.x - iconSize / 2,
              entity.position.y - iconSize / 2,
              iconSize,
              iconSize
            )
            ctx.restore()
          }
        }

        // Draw directional triangle on edge (if alive)
        if (!isDead) {
          const triangleSize = 6
          const edgeX = entity.position.x + Math.cos(entity.orientation) * entity.collisionRadius
          const edgeY = entity.position.y + Math.sin(entity.orientation) * entity.collisionRadius

          // Triangle points: tip at edge, base behind
          const tipX = edgeX + Math.cos(entity.orientation) * triangleSize
          const tipY = edgeY + Math.sin(entity.orientation) * triangleSize
          const baseAngle1 = entity.orientation + Math.PI * 0.7
          const baseAngle2 = entity.orientation - Math.PI * 0.7
          const base1X = edgeX + Math.cos(baseAngle1) * triangleSize * 0.6
          const base1Y = edgeY + Math.sin(baseAngle1) * triangleSize * 0.6
          const base2X = edgeX + Math.cos(baseAngle2) * triangleSize * 0.6
          const base2Y = edgeY + Math.sin(baseAngle2) * triangleSize * 0.6

          ctx.fillStyle = '#fff'
          ctx.beginPath()
          ctx.moveTo(tipX, tipY)
          ctx.lineTo(base1X, base1Y)
          ctx.lineTo(base2X, base2Y)
          ctx.closePath()
          ctx.fill()
        }

        // Draw health bar (if alive)
        if (!isDead) {
          const healthPercent = entity.currentHp / entity.maxHp
          const barWidth = 40
          const barHeight = 6
          const barX = entity.position.x - barWidth / 2
          const barY = entity.position.y - entity.collisionRadius - 12

          // Background
          ctx.fillStyle = '#333'
          ctx.fillRect(barX, barY, barWidth, barHeight)

          // Health fill with color based on percentage
          ctx.fillStyle = healthPercent > 0.5 ? '#4a4' : healthPercent > 0.25 ? '#aa4' : '#a44'
          ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight)
        }

        // Draw name
        ctx.fillStyle = isDead ? '#666' : '#fff'
        ctx.font = '12px sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(entity.name, entity.position.x, entity.position.y + entity.collisionRadius + 16)
      }

      // Draw projectiles
      for (const projectile of activeProjectiles) {
        const angle = Math.atan2(projectile.velocity.y, projectile.velocity.x)

        ctx.save()
        ctx.translate(projectile.position.x, projectile.position.y)
        ctx.rotate(angle)

        // Draw arrow/projectile based on visual type
        if (projectile.visualType === 'arrow' || projectile.visualType === 'bolt') {
          // Arrow shaft
          ctx.fillStyle = '#888'
          ctx.fillRect(-8, -1.5, 12, 3)

          // Arrow head
          ctx.fillStyle = '#aaa'
          ctx.beginPath()
          ctx.moveTo(4, 0)
          ctx.lineTo(-2, -4)
          ctx.lineTo(-2, 4)
          ctx.closePath()
          ctx.fill()

          // Arrow fletching
          ctx.fillStyle = '#666'
          ctx.beginPath()
          ctx.moveTo(-8, 0)
          ctx.lineTo(-12, -3)
          ctx.lineTo(-12, 3)
          ctx.closePath()
          ctx.fill()
        } else if (projectile.visualType === 'magic') {
          // Magic projectile - glowing orb
          ctx.fillStyle = '#66f'
          ctx.shadowColor = '#66f'
          ctx.shadowBlur = 8
          ctx.beginPath()
          ctx.arc(0, 0, 4, 0, Math.PI * 2)
          ctx.fill()
          ctx.shadowBlur = 0
        }

        ctx.restore()
      }

      // Draw damage numbers
      const now = Date.now()
      for (const dn of damageNumbers) {
        const age = now - dn.createdAt
        const progress = age / 1000
        const alpha = 1 - progress
        const yOffset = progress * 30

        if (dn.isCritical) {
          // Critical strikes: larger, orange text
          ctx.fillStyle = `rgba(255, 140, 50, ${alpha})`
          ctx.font = 'bold 22px sans-serif'
        } else {
          // Normal damage: red text
          ctx.fillStyle = `rgba(255, 60, 60, ${alpha})`
          ctx.font = 'bold 16px sans-serif'
        }
        ctx.textAlign = 'center'
        ctx.fillText(`-${dn.damage}`, dn.x, dn.y - yOffset)
      }

      // Restore context (remove camera transform for UI elements)
      ctx.restore()

      // Track phase changes for fade-in animations
      if (phase !== lastPhaseRef.current) {
        phaseStartTimeRef.current = now
        lastPhaseRef.current = phase
      }

      // Track countdown value changes for number fade-in
      if (countdownValue !== lastCountdownValueRef.current) {
        countdownStartTimeRef.current = now
        lastCountdownValueRef.current = countdownValue
      }

      // Calculate fade-in progress for current phase
      const phaseFadeProgress = Math.min(1, (now - phaseStartTimeRef.current) / FADE_DURATION)
      const countdownFadeProgress = Math.min(1, (now - countdownStartTimeRef.current) / FADE_DURATION)

      // Draw wave info (fixed position on screen) - themed styling
      if (phase === 'fighting' || phase === 'countdown') {
        const waveAlpha = phase === 'fighting' ? phaseFadeProgress : 1
        ctx.save()
        ctx.globalAlpha = waveAlpha
        ctx.fillStyle = '#d4af37' // Gold color
        ctx.font = 'bold 20px "Pirata One", serif'
        ctx.textAlign = 'left'
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'
        ctx.shadowBlur = 4
        ctx.shadowOffsetX = 2
        ctx.shadowOffsetY = 2
        ctx.fillText(`Wave ${currentWaveIndex + 1} / ${totalWaves}`, 12, 32)
        ctx.restore()
      }

      // Draw countdown indicator - themed styling with fade-in
      if (phase === 'countdown' && countdownValue > 0) {
        const isFirstWave = currentWaveIndex === 0 &&
          useCombatStore.getState().enemyEntities.some(e => e.state !== 'dead')

        ctx.save()
        ctx.globalAlpha = countdownFadeProgress

        // Countdown number with golden glow
        ctx.fillStyle = '#fbbf24' // Amber/gold
        ctx.font = 'bold 96px "Pirata One", serif'
        ctx.textAlign = 'center'
        ctx.shadowColor = 'rgba(251, 191, 36, 0.6)'
        ctx.shadowBlur = 20
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = 0
        ctx.fillText(`${countdownValue}`, width / 2, height / 2 + 30)

        // Subtitle with softer shadow
        ctx.fillStyle = '#e5e5e5'
        ctx.font = '28px "Pirata One", serif'
        ctx.shadowColor = 'rgba(0, 0, 0, 0.8)'
        ctx.shadowBlur = 6
        ctx.fillText(isFirstWave ? 'Battle Begins' : 'Next Wave', width / 2, height / 2 - 55)

        ctx.restore()
      }

      // Draw victory/defeat overlay with fade-in
      if (phase === 'victory' || phase === 'defeat') {
        ctx.save()
        ctx.globalAlpha = phaseFadeProgress

        // Semi-transparent backdrop with vignette effect
        const gradient = ctx.createRadialGradient(
          width / 2, height / 2, 0,
          width / 2, height / 2, Math.max(width, height) * 0.7
        )
        gradient.addColorStop(0, 'rgba(0, 0, 0, 0.75)')
        gradient.addColorStop(1, 'rgba(0, 0, 0, 0.92)')
        ctx.fillStyle = gradient
        ctx.fillRect(0, 0, width, height)

        // Victory/Defeat text - themed styling
        const textColor = phase === 'victory' ? '#d4af37' : '#dc2626' // Gold or red
        const glowColor = phase === 'victory' ? 'rgba(212, 175, 55, 0.5)' : 'rgba(220, 38, 38, 0.5)'
        ctx.fillStyle = textColor
        ctx.font = 'bold 64px "Pirata One", serif'
        ctx.textAlign = 'center'
        ctx.shadowColor = glowColor
        ctx.shadowBlur = 25
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = 0
        ctx.fillText(phase === 'victory' ? 'Victory!' : 'Defeat', width / 2, 90)

        // Show rewards on victory
        if (phase === 'victory') {
          const { lastQuestRewards, staticData } = useGameStore.getState()

          if (lastQuestRewards) {
            let yOffset = 155

            // Gold reward with golden glow
            ctx.fillStyle = '#fbbf24'
            ctx.font = 'bold 28px "Pirata One", serif'
            ctx.shadowColor = 'rgba(251, 191, 36, 0.4)'
            ctx.shadowBlur = 10
            ctx.fillText(`+${lastQuestRewards.gold} Gold`, width / 2, yOffset)
            yOffset += 55

            // Item rewards
            if (lastQuestRewards.items.size > 0) {
              ctx.fillStyle = '#9ca3af'
              ctx.font = '18px "Pirata One", serif'
              ctx.shadowColor = 'rgba(0, 0, 0, 0.6)'
              ctx.shadowBlur = 4
              ctx.fillText('Items Received:', width / 2, yOffset)
              yOffset += 35

              ctx.fillStyle = '#e5e5e5'
              ctx.font = '20px "Pirata One", serif'
              lastQuestRewards.items.forEach((qty, itemId) => {
                const item = staticData?.items.find(i => i.id === itemId)
                const itemName = item?.name || itemId
                ctx.fillText(`${itemName} x${qty}`, width / 2, yOffset)
                yOffset += 32
              })
            }
          }
        }

        ctx.restore()
      }

      animationId = requestAnimationFrame(render)
    }

    animationId = requestAnimationFrame(render)

    return () => cancelAnimationFrame(animationId)
  }, [width, height, camera])

  return (
    <div ref={containerRef} className="w-full h-[500px] flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        className="block"
      />
    </div>
  )
}
