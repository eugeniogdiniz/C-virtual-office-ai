// src/index.ts
// Ponto de entrada principal do AgentWorld
// Conecta o Gather.town, inicializa os agentes e orquestra tudo

import "dotenv/config";
import { GatherClient, type ProximityCallback } from "./gather/client";
import { DevAgent } from "./agents/dev-agent";
import { PmAgent } from "./agents/pm-agent";
import { BaseAgent } from "./agents/base-agent";
import { logger } from "./utils/logger";
import type { AgentConfig } from "../config/agents";

// ─── Inicializa agentes ───────────────────────────────────────────────────────

const agents = new Map<string, BaseAgent>([
  ["agent-dev", new DevAgent()],
  ["agent-pm", new PmAgent()],
]);

logger.info("Main", `🤖 ${agents.size} agente(s) inicializado(s)`);

// ─── Callback de proximidade ──────────────────────────────────────────────────

const onProximity: ProximityCallback = async (
  playerId,
  playerName,
  agentConfig: AgentConfig,
  entered: boolean
) => {
  const agent = agents.get(agentConfig.id);
  if (!agent) {
    logger.warn("Main", `Agente não encontrado: ${agentConfig.id}`);
    return;
  }

  if (entered) {
    // Jogador entrou no raio → envia boas-vindas
    const greeting = agent.getGreeting(playerName);
    gather.sendPrivateMessage(playerId, greeting);

    logger.info(
      "Main",
      `${agentConfig.emoji} ${agentConfig.name} cumprimentou ${playerName}`
    );
  } else {
    // Jogador saiu do raio → limpa contexto de conversa
    agent.clearHistory(playerId);
  }
};

// ─── Inicializa cliente Gather ────────────────────────────────────────────────

const gather = new GatherClient(onProximity);

// ─── Listener de chat (jogador fala com o agente) ────────────────────────────

// Após conectar, escuta mensagens de chat e roteia para o agente mais próximo
async function setupChatListener() {
  const game = gather.getGame();

  game.subscribeToEvent("playerChats", async (data, context) => {
    const playerId = context.playerId;
    const player = game.players[playerId];

    if (!player || player.isNpc) return;

    const playerName = player.name || `Jogador-${playerId.slice(0, 6)}`;
    const message = data.playerChats?.contents;

    if (!message || message.trim().length === 0) return;

    const playerPos = { x: player.x, y: player.y };

    // Encontra agente mais próximo dentro do raio
    let nearestAgent: BaseAgent | null = null;
    let nearestConfig: AgentConfig | null = null;
    let nearestDist = Infinity;

    for (const [agentId, agent] of agents) {
      const { default: agentsConfig } = await import("../config/agents");
      // Re-importa config para pegar posição
      const { AGENTS } = await import("../config/agents");
      const config = AGENTS.find((a) => a.id === agentId);
      if (!config) continue;

      const dist =
        Math.max(
          Math.abs(playerPos.x - config.position.x),
          Math.abs(playerPos.y - config.position.y)
        );

      if (dist <= config.proximityRadius && dist < nearestDist) {
        nearestDist = dist;
        nearestAgent = agent;
        nearestConfig = config;
      }
    }

    if (!nearestAgent || !nearestConfig) {
      // Jogador não está perto de nenhum agente — ignora ou responde genérico
      return;
    }

    logger.info(
      "Chat",
      `📨 ${playerName} → ${nearestConfig.name}: "${message.slice(0, 50)}"`
    );

    // Gera resposta do agente
    const reply = await nearestAgent.respond(playerId, playerName, message);

    if (reply) {
      // Prefixo com nome do agente para clareza no chat
      gather.sendPrivateMessage(
        playerId,
        `${nearestConfig.emoji} **${nearestConfig.name}:** ${reply}`
      );
    }
  });
}

// ─── Boot ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`
╔══════════════════════════════════════════╗
║         🌐  AGENTWORLD  v1.0             ║
║    Gather.town × Claude API              ║
║    Fase 1 — Foundation                   ║
╚══════════════════════════════════════════╝
  `);

  try {
    await gather.connect();
    await setupChatListener();

    logger.info("Main", "🚀 AgentWorld está online! Ctrl+C para encerrar.");
    logger.info(
      "Main",
      "📌 Entre no seu espaço Gather e caminhe até um agente."
    );

    // Mantém o processo vivo
    process.on("SIGINT", () => {
      logger.info("Main", "👋 Encerrando AgentWorld...");
      process.exit(0);
    });
  } catch (err) {
    logger.error("Main", "Erro fatal ao inicializar:", err);
    process.exit(1);
  }
}

main();
