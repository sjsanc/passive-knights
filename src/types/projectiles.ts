import type { Vector2 } from './combat';

export type ProjectileVisualType = 'arrow' | 'bolt' | 'magic';

export interface Projectile {
  id: string;
  position: Vector2;
  velocity: Vector2;
  sourceFighterId: string;
  targetFighterId: string;
  damage: number;
  isCritical: boolean;
  speed: number;
  lifetime: number;
  createdAt: number;
  collisionRadius: number;
  visualType: ProjectileVisualType;
}
