// src/gather/client.ts
// Gerenciamento da conexão com o Gather.town e eventos de proximidade

import { Game } from "@gathertown/gather-game-client";
import { logger } from "../utils/logger";
import { isWithinRadius, type Position } from "../utils/distance";
import { AGENTS, type AgentConfig } from "../../config/agents";

// Estado de proximidade por jogador e agente
// Evita disparar o evento múltiplas vezes enquanto o jogador está parado perto
const proximityState = new Map<string, Set<string>>();

export type ProximityCallback = (
  playerId: string,
  playerName: string,
  agent: AgentConfig,
  entered: boolean // true = entrou no raio, false = saiu do raio
) => void;

export class GatherClient {
  private game: Game;
  private spaceId: string;
  private onProximity: ProximityCallback;

  constructor(onProximity: ProximityCallback) {
    const apiKey = process.env.GATHER_API_KEY;
    const spaceId = process.env.GATHER_SPACE_ID;

    if (!apiKey || !spaceId) {
      throw new Error(
        "GATHER_API_KEY e GATHER_SPACE_ID são obrigatórios no .env"
      );
    }

    this.spaceId = spaceId;
    this.onProximity = onProximity;

    // Inicializa o cliente Gather com WebSocket
    this.game = new Game(spaceId, () =>
      Promise.resolve({ apiKey })
    );
  }

  async connect(): Promise<void> {
    logger.info("Gather", "🔌 Conectando ao espaço...", this.spaceId);

    this.game.connect();

    // Aguarda conexão estabelecida
    await new Promise<void>((resolve) => {
      this.game.subscribeToConnection((connected) => {
        if (connected) {
          logger.info("Gather", "✅ Conectado ao Gather.town!");
          resolve();
        }
      });
    });

    // Registra listener de movimentação de jogadores
    this.registerProximityListener();

    logger.info(
      "Gather",
      `👀 Monitorando ${AGENTS.length} agente(s) no mapa`
    );
  }

  private registerProximityListener(): void {
    this.game.subscribeToEvent(
      "playerMoves",
      (data, context) => {
        const playerId = context.playerId;
        const player = this.game.players[playerId];

        if (!player) return;

        // Ignora bots (os próprios agentes não precisam detectar uns aos outros aqui)
        if (player.isNpc) return;

        const playerPos: Position = { x: player.x, y: player.y };
        const playerName = player.name || `Jogador-${playerId.slice(0, 6)}`;

        // Inicializa estado de proximidade para este jogador
        if (!proximityState.has(playerId)) {
          proximityState.set(playerId, new Set());
        }
        const playerProximity = proximityState.get(playerId)!;

        // Verifica distância para cada agente configurado
        for (const agent of AGENTS) {
          const wasNear = playerProximity.has(agent.id);
          const isNear = isWithinRadius(
            playerPos,
            agent.position,
            agent.proximityRadius
          );

          if (isNear && !wasNear) {
            // Jogador ENTROU no raio do agente
            playerProximity.add(agent.id);
            logger.debug(
              "Proximity",
              `📍 ${playerName} entrou no raio de ${agent.name}`
            );
            this.onProximity(playerId, playerName, agent, true);
          } else if (!isNear && wasNear) {
            // Jogador SAIU do raio do agente
            playerProximity.delete(agent.id);
            logger.debug(
              "Proximity",
              `🚶 ${playerName} saiu do raio de ${agent.name}`
            );
            this.onProximity(playerId, playerName, agent, false);
          }
        }
      }
    );
  }

  /**
   * Envia mensagem no chat do mapa para todos verem
   */
  sendChat(message: string): void {
    this.game.chat(
      process.env.GATHER_MAP_ID || "custom-entrance",
      [],         // destinatários (vazio = todos no mapa)
      this.spaceId,
      { contents: message }
    );
  }

  /**
   * Envia mensagem privada para um jogador específico
   */
  sendPrivateMessage(playerId: string, message: string): void {
    this.game.chat(
      process.env.GATHER_MAP_ID || "custom-entrance",
      [playerId],
      this.spaceId,
      { contents: message }
    );
  }

  /**
   * Retorna a instância do Game para uso avançado
   */
  getGame(): Game {
    return this.game;
  }
}
