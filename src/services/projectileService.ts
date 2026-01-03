import type { CombatEntity, Vector2, DamageNumber } from '../types/combat';
import type { Projectile, ProjectileVisualType } from '../types/projectiles';
import { distanceBetween, normalizeVector, scaleVector, addVectors } from './combatService';
import { CONFIG } from '../config';

/**
 * Spawn a projectile from attacker toward target
 */
export function spawnProjectile(
  attacker: CombatEntity,
  target: CombatEntity,
  damage: number,
  isCritical: boolean
): Projectile {
  // Determine visual type based on weapon
  let visualType: ProjectileVisualType = 'arrow';
  let speed = CONFIG.PROJECTILE_ARROW_SPEED;

  if (attacker.rangedWeapon) {
    // Could distinguish based on weapon type when we have more detail
    visualType = 'arrow';
    speed = CONFIG.PROJECTILE_ARROW_SPEED;
  }

  // Calculate direction from attacker to target
  const direction: Vector2 = {
    x: target.position.x - attacker.position.x,
    y: target.position.y - attacker.position.y,
  };
  const normalizedDirection = normalizeVector(direction);
  const velocity = scaleVector(normalizedDirection, speed);

  return {
    id: `projectile-${attacker.id}-${Date.now()}-${Math.random()}`,
    position: { ...attacker.position }, // Start at attacker center
    velocity,
    sourceFighterId: attacker.id,
    targetFighterId: target.id,
    damage,
    isCritical,
    speed,
    lifetime: CONFIG.PROJECTILE_LIFETIME,
    createdAt: Date.now(),
    collisionRadius: CONFIG.PROJECTILE_COLLISION_RADIUS,
    visualType,
  };
}

/**
 * Update projectile position based on velocity and deltaMs
 */
export function updateProjectile(projectile: Projectile, deltaMs: number): Projectile {
  const deltaSeconds = deltaMs / 1000;
  const movement = scaleVector(projectile.velocity, deltaSeconds);
  const newPosition = addVectors(projectile.position, movement);

  return {
    ...projectile,
    position: newPosition,
  };
}

/**
 * Check if projectile has hit its target
 */
export function checkProjectileHit(
  projectile: Projectile,
  target: CombatEntity
): boolean {
  const distance = distanceBetween(projectile.position, target.position);
  const collisionDistance = projectile.collisionRadius + target.collisionRadius;
  return distance <= collisionDistance;
}

/**
 * Check if projectile has expired based on lifetime
 */
export function isProjectileExpired(projectile: Projectile, currentTime: number): boolean {
  return currentTime - projectile.createdAt > projectile.lifetime;
}

/**
 * Apply projectile impact to target and create damage number
 */
export function applyProjectileImpact(
  projectile: Projectile,
  target: CombatEntity
): { updatedTarget: CombatEntity; damageNumber: DamageNumber } {
  // Apply damage to target
  const newHp = Math.max(0, target.currentHp - projectile.damage);
  const updatedTarget: CombatEntity = {
    ...target,
    currentHp: newHp,
    state: newHp <= 0 ? 'dead' : target.state,
  };

  // Create damage number for display
  const damageNumber: DamageNumber = {
    id: `dmg-${projectile.id}-${Date.now()}`,
    damage: projectile.damage,
    x: projectile.position.x,
    y: projectile.position.y,
    isCritical: projectile.isCritical,
    createdAt: Date.now(),
  };

  return { updatedTarget, damageNumber };
}
