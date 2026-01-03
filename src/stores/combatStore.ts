// Combat Store - Zustand store for managing active combat state

import { create } from 'zustand'
import type { CombatState, CombatEntity, Vector2, DamageNumber } from '../types/combat'
import {
  CONFIG,
  getBorderSize,
  getPathableMinX,
  getPathableMaxX,
  getPathableMinY,
  getPathableMaxY,
} from '../config'
import { useGameStore } from './gameStore'
import {
  calculateKnightHp,
  getKnightCombatStats,
  buildEnemyEntities,
  normalizeVector,
  addVectors,
  scaleVector,
  findNearestEnemy,
  isInRange,
} from '../services/combatService'
import { applyArmorReduction, calculateAttackCooldown, getEquippedWeapon } from '../services/equipmentService'
import { processEffects, processOnHitTriggers } from '../services/effectService'
import { calculateKnightResources, calculateKnightSpellPower } from '../services/combatService'
import {
  tickAbilityCooldowns,
  regenResources,
  processCasting,
  beginAbility,
  executeAbility,
  generateRage,
} from '../services/abilityService'
import { checkConsumableTriggers } from '../services/consumableService'
import { selectAbility, initializeAbilityCooldowns } from '../services/combatAI'
import type { EquippedConsumable } from '../types/combat'
import type { Projectile } from '../types/projectiles'
import {
  spawnProjectile,
  updateProjectile,
  checkProjectileHit,
  isProjectileExpired,
  applyProjectileImpact,
} from '../services/projectileService'

interface CombatActions {
  startCombat: (questId: string, partyId: string) => void
  tick: (deltaMs: number) => void
  endCombat: (victory: boolean) => void
  advanceWave: () => void
  addDamageNumber: (x: number, y: number, damage: number) => void
}

const initialState: CombatState = {
  isActive: false,
  questId: null,
  partyId: null,
  phase: 'idle',
  currentWaveIndex: 0,
  totalWaves: 0,
  waveEnemiesTotal: 0,
  waveEnemiesDefeated: 0,
  elapsedTime: 0,
  knightEntities: [],
  enemyEntities: [],
  knightStartPositions: new Map(),
  damageNumbers: [],
  activeProjectiles: [],
  countdownValue: 0,
  countdownTimer: 0,
}

/**
 * Clamp position to pathable area bounds
 */
function clampToPathableArea(position: Vector2): Vector2 {
  return {
    x: Math.max(getPathableMinX(), Math.min(getPathableMaxX(), position.x)),
    y: Math.max(getPathableMinY(), Math.min(getPathableMaxY(), position.y)),
  }
}

export const useCombatStore = create<CombatState & CombatActions>((set, get) => ({
  ...initialState,

  startCombat: (questId, partyId) => {
    const gameState = useGameStore.getState()
    const quest = gameState.quests.get(questId)
    const party = gameState.parties.find((p) => p.id === partyId)

    if (!quest || !party) {
      console.error('Cannot start combat: quest or party not found')
      return
    }

    // Clear any previous quest rewards
    gameState.clearLastQuestRewards()

    // Call gameStore.startQuest to update quest status
    gameState.startQuest(questId, partyId)

    // Build knight entities from party with positions
    const knightEntities: CombatEntity[] = party.knightIds
      .map((id) => gameState.knights.get(id))
      .filter((k): k is NonNullable<typeof k> => k !== undefined)
      .map((knight, index) => {
        const hp = calculateKnightHp(knight)
        const combatStats = getKnightCombatStats(knight, gameState.staticData!)
        const avgDamage = Math.floor((combatStats.minDamage + combatStats.maxDamage) / 2)

        // Build melee weapon config (used by all knights, even ranged ones for fallback)
        const meleeWeapon = {
          minDamage: combatStats.minDamage,
          maxDamage: combatStats.maxDamage,
          attackSpeed: combatStats.attackSpeed,
          range: CONFIG.COMBAT_MELEE_ATTACK_RANGE,
        }

        // Build ranged weapon config (only if knight has ranged weapon)
        const rangedWeapon = combatStats.isRanged
          ? {
              minDamage: combatStats.minDamage,
              maxDamage: combatStats.maxDamage,
              attackSpeed: combatStats.attackSpeed,
              range: combatStats.preferredRange,
            }
          : undefined

        // Calculate resources from equipment
        const resources = calculateKnightResources(knight, gameState.staticData!)
        const spellPower = calculateKnightSpellPower(knight)

        // Build equipped consumables from knight's consumable slots
        const equippedConsumables: EquippedConsumable[] = knight.consumableSlots
          .filter((slot): slot is string => slot !== null)
          .map((itemId) => {
            const item = gameState.staticData!.items.find((i) => i.id === itemId)
            const charges = item?.components?.consumable?.charges ?? 1
            return { itemId, remainingCharges: charges }
          })

        const entity: CombatEntity = {
          id: `knight-${knight.id}`,
          name: knight.name,
          currentHp: hp,
          maxHp: hp,
          isKnight: true,
          sourceId: knight.id,
          // Position on left side of pathable area (world coordinates with border offset)
          position: { x: getBorderSize() + CONFIG.COMBAT_KNIGHT_SPAWN_X_OFFSET, y: getBorderSize() + CONFIG.COMBAT_KNIGHT_SPAWN_Y_BASE + index * CONFIG.COMBAT_KNIGHT_SPAWN_Y_SPACING },
          velocity: { x: 0, y: 0 },
          collisionRadius: CONFIG.COMBAT_DEFAULT_COLLISION_RADIUS,
          state: 'idle' as const,
          targetId: null,
          attackCooldown: 0,
          movementSpeed: CONFIG.COMBAT_DEFAULT_MOVEMENT_SPEED,
          preferredRange: combatStats.preferredRange,
          orientation: 0, // Facing right (toward enemies)
          // Combat stats from equipment
          attackPower: avgDamage,
          attackSpeed: combatStats.attackSpeed,
          armor: combatStats.armor,
          minDamage: combatStats.minDamage,
          maxDamage: combatStats.maxDamage,
          // Weapon configs
          isRanged: combatStats.isRanged,
          rangedWeapon,
          meleeWeapon,
          // Active effects (empty at spawn)
          activeEffects: [],
          // Resources (from equipment)
          currentMana: resources.maxMana, // Start full
          maxMana: resources.maxMana,
          currentRage: 0, // Rage starts at 0
          maxRage: resources.maxRage,
          currentEnergy: resources.maxEnergy, // Start full
          maxEnergy: resources.maxEnergy,
          // Scaling stats
          spellPower,
          spirit: knight.spirit,
          intellect: knight.intellect,
          // Ability system
          abilityCooldowns: [], // Will be initialized below
          casting: null,
          // Consumables
          equippedConsumables,
        }

        // Initialize ability cooldowns from learned abilities
        initializeAbilityCooldowns(entity, knight.learnedAbilities)

        return entity
      })

    // Store start positions for returning phase
    const knightStartPositions = new Map<string, Vector2>()
    for (const knight of knightEntities) {
      knightStartPositions.set(knight.id, { ...knight.position })
    }

    // Build enemy entities from first wave
    const firstWave = quest.waves[0]
    const enemyEntities = buildEnemyEntities(
      firstWave,
      gameState.staticData,
      quest.difficulty
    )

    set({
      isActive: true,
      questId,
      partyId,
      phase: 'countdown',
      countdownValue: CONFIG.COMBAT_COUNTDOWN_VALUE,
      countdownTimer: CONFIG.COMBAT_COUNTDOWN_TIMER,
      currentWaveIndex: 0,
      totalWaves: quest.waves.length,
      waveEnemiesTotal: enemyEntities.length,
      waveEnemiesDefeated: 0,
      elapsedTime: 0,
      knightEntities,
      enemyEntities,
      knightStartPositions,
      damageNumbers: [],
      activeProjectiles: [],
    })
  },

  tick: (deltaMs) => {
    const state = get()
    if (!state.isActive || state.phase === 'victory' || state.phase === 'defeat') {
      return
    }

    // Update elapsed time
    const newElapsed = state.elapsedTime + deltaMs

    // Delegate to phase-specific logic with deltaMs for real-time movement
    switch (state.phase) {
      case 'fighting':
        processFightingPhase(set, get, deltaMs)
        break
      case 'countdown':
        processCountdownPhase(set, get, deltaMs)
        break
      case 'spawning':
        processSpawningPhase(set, get)
        break
    }

    set({ elapsedTime: newElapsed })
  },

  advanceWave: () => {
    const state = get()
    const gameState = useGameStore.getState()
    const quest = gameState.quests.get(state.questId!)

    if (!quest) return

    const nextWaveIndex = state.currentWaveIndex + 1

    if (nextWaveIndex >= state.totalWaves) {
      // Victory!
      set({ phase: 'victory' })
    } else {
      // Spawn next wave
      const nextWave = quest.waves[nextWaveIndex]
      const enemyEntities = buildEnemyEntities(
        nextWave,
        gameState.staticData,
        quest.difficulty
      )

      // Reset knight states for next wave
      const resetKnights = state.knightEntities.map((k) => ({
        ...k,
        state: 'idle' as const,
        targetId: null,
        attackCooldown: 0,
      }))

      set({
        currentWaveIndex: nextWaveIndex,
        waveEnemiesTotal: enemyEntities.length,
        waveEnemiesDefeated: 0,
        enemyEntities,
        knightEntities: resetKnights,
        phase: 'fighting',
      })
    }
  },

  endCombat: (victory) => {
    const state = get()
    const gameState = useGameStore.getState()

    if (victory) {
      gameState.completeQuest(state.questId!)
    } else {
      gameState.failQuest(state.questId!)
    }

    set({
      ...initialState,
      knightStartPositions: new Map(),
      damageNumbers: [],
      activeProjectiles: [],
    })
  },

  addDamageNumber: (x, y, damage) => {
    const id = `dmg-${Date.now()}-${Math.random()}`
    set((state) => ({
      damageNumbers: [...state.damageNumbers, { id, x, y, damage, createdAt: Date.now() }],
    }))
  },
}))

// Type aliases for Zustand store functions
type SetFn = (partial: Partial<CombatState> | ((state: CombatState) => Partial<CombatState>)) => void
type GetFn = () => CombatState & CombatActions

/**
 * Phase 1: Process DoT/HoT effects on all entities
 */
function processEffectsPhase(
  entities: CombatEntity[],
  deltaMs: number,
  now: number
): DamageNumber[] {
  const damageNumbers: DamageNumber[] = []

  for (const entity of entities) {
    if (entity.state === 'dead') continue

    const { damage, healing } = processEffects(entity, deltaMs)

    // Apply DoT damage
    if (damage > 0) {
      entity.currentHp = Math.max(0, entity.currentHp - damage)

      // Create damage number for DoT
      damageNumbers.push({
        id: `dot-${now}-${Math.random()}`,
        x: entity.position.x + (Math.random() - 0.5) * 20,
        y: entity.position.y - entity.collisionRadius - 10,
        damage: damage,
        createdAt: now,
      })

      // Check for death from DoT
      if (entity.currentHp <= 0) {
        entity.state = 'dead'
      }
    }

    // Apply HoT healing (cap at max HP)
    if (healing > 0) {
      entity.currentHp = Math.min(entity.maxHp, entity.currentHp + healing)
    }
  }

  return damageNumbers
}

/**
 * Phase 2: Check and trigger consumables for knights
 */
function processConsumablesPhase(
  knights: CombatEntity[],
  allEntities: CombatEntity[],
  staticData: any
): void {
  for (const entity of knights) {
    if (entity.state === 'dead' || !entity.isKnight) continue

    // Check HP-based consumable triggers
    const hpPercent = (entity.currentHp / entity.maxHp) * 100
    if (hpPercent <= CONFIG.COMBAT_HP_CONSUMABLE_THRESHOLD) {
      checkConsumableTriggers(entity, 'hp_below', staticData, allEntities)
    }

    // Check mana-based consumable triggers
    if (entity.maxMana > 0) {
      const manaPercent = (entity.currentMana / entity.maxMana) * 100
      if (manaPercent <= CONFIG.COMBAT_MANA_CONSUMABLE_THRESHOLD) {
        checkConsumableTriggers(entity, 'mana_below', staticData, allEntities)
      }
    }
  }
}

/**
 * Phase 3: Process abilities, resources, and casting
 */
function processAbilitiesPhase(
  knights: CombatEntity[],
  enemies: CombatEntity[],
  deltaMs: number,
  now: number
): DamageNumber[] {
  const damageNumbers: DamageNumber[] = []
  const allEntities = [...knights, ...enemies]

  for (const entity of allEntities) {
    if (entity.state === 'dead') continue

    // Tick ability cooldowns
    tickAbilityCooldowns(entity, deltaMs)

    // Regenerate resources (mana, energy)
    regenResources(entity, deltaMs)

    // Process casting (if currently casting)
    if (entity.casting) {
      const castResult = processCasting(entity, deltaMs, knights, enemies)
      if (castResult) {
        // Handle damage from ability
        for (const [targetId, damage] of castResult.damageDealt) {
          const target = allEntities.find((e) => e.id === targetId)
          if (target) {
            damageNumbers.push({
              id: `ability-${now}-${Math.random()}`,
              x: target.position.x + (Math.random() - 0.5) * 20,
              y: target.position.y - target.collisionRadius - 10,
              damage,
              createdAt: now,
            })
          }
        }
      }
    }

    // AI ability selection for knights (only if not casting and not currently attacking)
    if (entity.isKnight && !entity.casting && entity.attackCooldown <= 0) {
      const selection = selectAbility(entity, knights, enemies)
      if (selection) {
        // Begin the ability (consumes resource, sets cooldown)
        const castingState = beginAbility(entity, selection.abilityId, selection.targets)

        // If instant (no cast time), execute immediately
        if (!castingState) {
          const result = executeAbility(entity, selection.abilityId, selection.targets, allEntities)

          // Handle damage numbers
          for (const [targetId, damage] of result.damageDealt) {
            const target = allEntities.find((e) => e.id === targetId)
            if (target) {
              damageNumbers.push({
                id: `ability-${now}-${Math.random()}`,
                x: target.position.x + (Math.random() - 0.5) * 20,
                y: target.position.y - target.collisionRadius - 10,
                damage,
                createdAt: now,
              })
            }
          }
        }
      }
    }
  }

  return damageNumbers
}

/**
 * Normalize angle to [-PI, PI] range
 */
function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= Math.PI * 2
  while (angle < -Math.PI) angle += Math.PI * 2
  return angle
}

/**
 * Smoothly interpolate orientation toward target angle
 */
function updateOrientation(entity: CombatEntity, targetAngle: number, deltaMs: number): void {
  const turnSpeed = CONFIG.COMBAT_TURN_SPEED // radians per second
  const maxTurn = turnSpeed * (deltaMs / 1000)

  let angleDiff = normalizeAngle(targetAngle - entity.orientation)

  if (Math.abs(angleDiff) <= maxTurn) {
    entity.orientation = targetAngle
  } else {
    entity.orientation += Math.sign(angleDiff) * maxTurn
  }

  entity.orientation = normalizeAngle(entity.orientation)
}

/**
 * Phase 4: Process combat (targeting, movement, and attacks)
 */
function processCombatPhase(
  knights: CombatEntity[],
  enemies: CombatEntity[],
  deltaMs: number,
  now: number,
  gameState: any
): { damageNumbers: DamageNumber[]; newProjectiles: Projectile[] } {
  const damageNumbers: DamageNumber[] = []
  const newProjectiles: Projectile[] = []
  const aliveKnights = knights.filter((k) => k.state !== 'dead')
  const aliveEnemies = enemies.filter((e) => e.state !== 'dead')
  const combatEntities = [...knights, ...enemies]

  for (const entity of combatEntities) {
    if (entity.state === 'dead') continue

    // Find opponents
    const opponents = entity.isKnight ? aliveEnemies : aliveKnights
    if (opponents.length === 0) continue

    // Find nearest target
    const target = findNearestEnemy(entity, opponents)
    if (!target) continue

    // Update orientation to face target
    const targetAngle = Math.atan2(
      target.position.y - entity.position.y,
      target.position.x - entity.position.x
    )
    updateOrientation(entity, targetAngle, deltaMs)

    // Determine which weapon to use for ranged entities
    const inMeleeRange = isInRange(entity, target, CONFIG.COMBAT_MELEE_ATTACK_RANGE)
    let activeWeapon = entity.meleeWeapon

    if (entity.isRanged && entity.rangedWeapon) {
      activeWeapon = inMeleeRange ? entity.meleeWeapon : entity.rangedWeapon
    }

    // Update entity's current weapon stats
    entity.minDamage = activeWeapon.minDamage
    entity.maxDamage = activeWeapon.maxDamage
    entity.attackSpeed = activeWeapon.attackSpeed

    // Check if in attack range with current weapon
    const inRange = isInRange(entity, target, activeWeapon.range)

    if (inRange) {
      // Attack if cooldown ready
      if (entity.attackCooldown <= 0) {
        // Roll damage between min and max
        let rawDamage = entity.minDamage + Math.floor(Math.random() * (entity.maxDamage - entity.minDamage + 1))

        // All entities have base critical strike chance
        const isCritical = Math.random() < CONFIG.COMBAT_CRIT_CHANCE
        if (isCritical) {
          rawDamage = Math.floor(rawDamage * CONFIG.COMBAT_CRIT_MULTIPLIER)
        }

        // Apply target's armor reduction
        const finalDamage = applyArmorReduction(rawDamage, target.armor)

        // Check if this is a ranged attack
        const isRangedAttack = !inMeleeRange && entity.isRanged && entity.rangedWeapon

        if (isRangedAttack) {
          // Spawn projectile instead of instant damage
          const projectile = spawnProjectile(entity, target, finalDamage, isCritical)
          newProjectiles.push(projectile)
        } else {
          // Melee attack - instant damage
          target.currentHp = Math.max(0, target.currentHp - finalDamage)

          // Create damage number
          damageNumbers.push({
            id: `dmg-${now}-${Math.random()}`,
            x: target.position.x + (Math.random() - 0.5) * 20,
            y: target.position.y - target.collisionRadius - 10,
            damage: finalDamage,
            createdAt: now,
            isCritical,
          })

          // Generate rage from dealing/taking damage
          generateRage(entity, finalDamage, 0)
          generateRage(target, 0, finalDamage)

          if (target.currentHp <= 0) {
            target.state = 'dead'
          }
        }

        // Process on-hit effect triggers (only for knights with weapons)
        if (entity.isKnight) {
          const knight = gameState.knights.get(entity.sourceId)
          if (knight && gameState.staticData) {
            const weapon = getEquippedWeapon(knight.equipment, gameState.staticData)
            if (weapon?.onHit) {
              processOnHitTriggers(weapon.onHit, entity, target, weapon.type)
            }
          }
        }

        entity.state = 'attacking'
        entity.targetId = target.id
        entity.attackCooldown = calculateAttackCooldown(entity.attackSpeed)
      } else {
        entity.attackCooldown = Math.max(0, entity.attackCooldown - deltaMs)
      }
    } else {
      // Move toward target
      const direction = normalizeVector({
        x: target.position.x - entity.position.x,
        y: target.position.y - entity.position.y,
      })
      const movement = scaleVector(direction, entity.movementSpeed * (deltaMs / 1000))
      entity.position = clampToPathableArea(addVectors(entity.position, movement))
      entity.state = 'moving'
      entity.targetId = target.id
      entity.attackCooldown = Math.max(0, entity.attackCooldown - deltaMs)
    }
  }

  return { damageNumbers, newProjectiles }
}

/**
 * Process projectile updates and collisions
 */
function processProjectilesPhase(
  projectiles: Projectile[],
  knights: CombatEntity[],
  enemies: CombatEntity[],
  deltaMs: number,
  now: number
): { updatedProjectiles: Projectile[]; damageNumbers: DamageNumber[] } {
  const damageNumbers: DamageNumber[] = []
  const updatedProjectiles: Projectile[] = []
  const allEntities = [...knights, ...enemies]

  for (const projectile of projectiles) {
    // Check if projectile expired
    if (isProjectileExpired(projectile, now)) {
      continue // Don't add to updatedProjectiles (remove it)
    }

    // Update projectile position
    const movedProjectile = updateProjectile(projectile, deltaMs)

    // Find target entity
    const target = allEntities.find((e) => e.id === movedProjectile.targetFighterId)

    // Check collision with target
    if (target && target.state !== 'dead' && checkProjectileHit(movedProjectile, target)) {
      // Apply damage
      const { updatedTarget, damageNumber } = applyProjectileImpact(movedProjectile, target)

      // Update target in the entities array
      const targetIndex = allEntities.findIndex((e) => e.id === target.id)
      if (targetIndex !== -1) {
        allEntities[targetIndex] = updatedTarget
      }

      damageNumbers.push(damageNumber)
      // Don't add to updatedProjectiles (projectile is consumed on hit)
    } else {
      // Projectile continues flying
      updatedProjectiles.push(movedProjectile)
    }
  }

  return { updatedProjectiles, damageNumbers }
}

/**
 * Phase 5: Check combat outcomes (victory, defeat, wave completion)
 */
function checkCombatOutcomes(
  set: SetFn,
  state: CombatState,
  knights: CombatEntity[],
  enemies: CombatEntity[],
  activeDamageNumbers: DamageNumber[],
  gameState: any
): boolean {
  const aliveKnights = knights.filter((k) => k.state !== 'dead')
  const aliveEnemies = enemies.filter((e) => e.state !== 'dead')

  // Check for defeat
  if (aliveKnights.length === 0) {
    set({
      phase: 'defeat',
      knightEntities: knights,
      enemyEntities: enemies,
      damageNumbers: activeDamageNumbers,
    })
    return true // Combat ended
  }

  // Check for wave cleared
  if (aliveEnemies.length === 0) {
    // Update quest progress
    const quest = gameState.quests.get(state.questId!)
    if (quest) {
      const currentWave = quest.waves[state.currentWaveIndex]
      gameState.updateQuestProgress(state.questId!, {
        currentWave: state.currentWaveIndex + 1,
        enemiesDefeated: (quest.progress?.enemiesDefeated || 0) + currentWave.mobPack.mobs.length,
      })
    }

    // Check if this was the last wave
    const isLastWave = state.currentWaveIndex >= state.totalWaves - 1
    if (isLastWave) {
      set({
        phase: 'victory',
        knightEntities: knights,
        enemyEntities: enemies,
        damageNumbers: activeDamageNumbers,
      })
      return true // Combat ended
    }

    // Teleport knights back to start positions
    for (const knight of knights) {
      if (knight.state === 'dead') continue
      const startPos = state.knightStartPositions.get(knight.id)
      if (startPos) {
        knight.position = { ...startPos }
        knight.state = 'idle'
        knight.targetId = null
      }
    }

    set({
      phase: 'countdown',
      countdownValue: CONFIG.COMBAT_COUNTDOWN_VALUE,
      countdownTimer: CONFIG.COMBAT_COUNTDOWN_TIMER,
      knightEntities: knights,
      enemyEntities: enemies,
      damageNumbers: activeDamageNumbers,
    })
    return true // Combat ended (transitioning to countdown)
  }

  return false // Combat continues
}

/**
 * Process fighting phase - orchestrates all combat phases
 */
function processFightingPhase(
  set: SetFn,
  get: GetFn,
  deltaMs: number
): void {
  const state = get()
  const gameState = useGameStore.getState()
  const now = Date.now()

  // Cleanup expired damage numbers
  const activeDamageNumbers = state.damageNumbers.filter(
    (dn: DamageNumber) => now - dn.createdAt < CONFIG.COMBAT_DAMAGE_NUMBER_EXPIRATION
  )

  // Clone entities for mutation (deep clone arrays)
  const newKnights = state.knightEntities.map((k: CombatEntity) => ({
    ...k,
    activeEffects: [...k.activeEffects],
    abilityCooldowns: k.abilityCooldowns.map((cd) => ({ ...cd })),
    equippedConsumables: k.equippedConsumables.map((c) => ({ ...c })),
    casting: k.casting ? { ...k.casting, targetIds: [...k.casting.targetIds] } : null,
  }))
  const newEnemies = state.enemyEntities.map((e: CombatEntity) => ({
    ...e,
    activeEffects: [...e.activeEffects],
    abilityCooldowns: e.abilityCooldowns.map((cd) => ({ ...cd })),
    equippedConsumables: e.equippedConsumables.map((c) => ({ ...c })),
    casting: e.casting ? { ...e.casting, targetIds: [...e.casting.targetIds] } : null,
  }))

  // Accumulate damage numbers from each phase
  const allDamageNumbers: DamageNumber[] = []
  const allEntities = [...newKnights, ...newEnemies]

  // Phase 1: Process DoT/HoT effects
  const effectDamageNumbers = processEffectsPhase(allEntities, deltaMs, now)
  allDamageNumbers.push(...effectDamageNumbers)

  // Phase 2: Check and trigger consumables (knights only)
  if (gameState.staticData) {
    processConsumablesPhase(newKnights, allEntities, gameState.staticData)
  }

  // Phase 3: Process abilities, resources, and casting
  const abilityDamageNumbers = processAbilitiesPhase(newKnights, newEnemies, deltaMs, now)
  allDamageNumbers.push(...abilityDamageNumbers)

  // Phase 4: Process projectiles (movement and collisions)
  const projectileResult = processProjectilesPhase(
    state.activeProjectiles,
    newKnights,
    newEnemies,
    deltaMs,
    now
  )
  allDamageNumbers.push(...projectileResult.damageNumbers)

  // Phase 5: Check combat outcomes (victory/defeat/wave completion)
  // This phase may end combat early, so check before processing combat
  const combatEnded = checkCombatOutcomes(
    set,
    state,
    newKnights,
    newEnemies,
    activeDamageNumbers,
    gameState
  )
  if (combatEnded) {
    return
  }

  // Phase 6: Process combat (targeting, movement, attacks)
  const combatResult = processCombatPhase(
    newKnights,
    newEnemies,
    deltaMs,
    now,
    gameState
  )
  allDamageNumbers.push(...combatResult.damageNumbers)

  // Combine existing projectiles with newly spawned ones
  const allProjectiles = [...projectileResult.updatedProjectiles, ...combatResult.newProjectiles]

  // Update state with all changes
  set({
    knightEntities: newKnights,
    enemyEntities: newEnemies,
    damageNumbers: [...activeDamageNumbers, ...allDamageNumbers],
    activeProjectiles: allProjectiles,
    waveEnemiesDefeated: newEnemies.filter((e: CombatEntity) => e.state === 'dead').length,
  })
}

/**
 * Process countdown phase - show 3..2..1 countdown between waves
 */
function processCountdownPhase(set: Function, get: Function, deltaMs: number): void {
  const state = get()
  const newTimer = state.countdownTimer - deltaMs

  if (newTimer <= 0) {
    // Timer expired, advance countdown
    const newValue = state.countdownValue - 1
    if (newValue <= 0) {
      // Countdown finished
      // Check if this is the initial countdown (enemies alive and ready to fight)
      const hasAliveEnemies = state.enemyEntities.some((e: CombatEntity) => e.state !== 'dead')
      if (hasAliveEnemies) {
        // Enemies ready: just start fighting
        set({ phase: 'fighting', countdownValue: 0, countdownTimer: 0 })
      } else {
        // No alive enemies: spawn next wave
        set({ phase: 'spawning', countdownValue: 0, countdownTimer: 0 })
      }
    } else {
      // Continue countdown
      set({ countdownValue: newValue, countdownTimer: CONFIG.COMBAT_COUNTDOWN_TIMER })
    }
  } else {
    set({ countdownTimer: newTimer })
  }
}

/**
 * Process spawning phase - advance to next wave
 */
function processSpawningPhase(_set: Function, get: Function): void {
  get().advanceWave()
}
