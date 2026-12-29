// src/core/domain/map.ts
export const TOTAL_WORLD_TILES = 78_500;
export const DEFAULT_MAP_WIDTH = 314;
export const DEFAULT_MAP_HEIGHT = 250; // 314 * 250 = 78.500

export interface WorldConfig {
  readonly width: number;
  readonly height: number;
  readonly chunkSize: 32 | 64;
}

export interface TileCoord {
  readonly x: number;
  readonly y: number;
}

export interface EntityPosition {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

export function assertValidWorldConfig(config: WorldConfig): void {
  if (config.width <= 0 || config.height <= 0) {
    throw new Error("Dimensões do mapa devem ser positivas.");
  }
  if (config.width * config.height !== TOTAL_WORLD_TILES) {
    throw new Error(
      `Configuração inválida: ${config.width}x${config.height} = ${config.width * config.height}, esperado ${TOTAL_WORLD_TILES}.`
    );
  }
}

export function toTileId(x: number, y: number, width: number): number {
  return y * width + x;
}

export function toChunkCoord(coord: TileCoord, chunkSize: number): { cx: number; cy: number; key: string } {
  const cx = Math.floor(coord.x / chunkSize);
  const cy = Math.floor(coord.y / chunkSize);
  return { cx, cy, key: `${cx}_${cy}` };
}

export function isInsideMap(coord: TileCoord, config: WorldConfig): boolean {
  return coord.x >= 0 && coord.x < config.width && coord.y >= 0 && coord.y < config.height;
}

/**
 * Validação pura de movimento (1 passo ortogonal ou diagonal).
 * Não muta estado; retorna o motivo da rejeição quando inválido.
 */
export function validateMoveStep(
  entityId: string,
  from: TileCoord,
  to: TileCoord,
  config: WorldConfig,
  occupiedTiles: Set<number>,
  impassableTiles: Set<number>
): { ok: true } | { ok: false; reason: string } {
  if (!isInsideMap(to, config)) {
    return { ok: false, reason: "OUT_OF_BOUNDS" };
  }
  const dx = Math.abs(to.x - from.x);
  const dy = Math.abs(to.y - from.y);
  if (dx === 0 && dy === 0) {
    return { ok: false, reason: "NO_MOVEMENT" };
  }
  if (dx > 1 || dy > 1) {
    return { ok: false, reason: "STEP_TOO_LARGE" };
  }
  const targetId = toTileId(to.x, to.y, config.width);
  if (impassableTiles.has(targetId)) {
    return { ok: false, reason: "IMPASSABLE_TERRAIN" };
  }
  if (occupiedTiles.has(targetId)) {
    return { ok: false, reason: `TILE_OCCUPIED_BY_OTHER_ENTITY:${entityId}` };
  }
  return { ok: true };
}
