// src/utils/distance.ts
// Utilitários de cálculo de distância no grid do Gather

export interface Position {
  x: number;
  y: number;
}

/**
 * Distância de Chebyshev (movimento em grid com diagonais)
 * É o que o Gather.town usa internamente para "proximidade"
 */
export function chebyshevDistance(a: Position, b: Position): number {
  return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
}

/**
 * Distância euclidiana simples
 */
export function euclideanDistance(a: Position, b: Position): number {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
}

/**
 * Verifica se duas posições estão dentro do raio especificado
 */
export function isWithinRadius(
  playerPos: Position,
  agentPos: Position,
  radius: number
): boolean {
  return chebyshevDistance(playerPos, agentPos) <= radius;
}
