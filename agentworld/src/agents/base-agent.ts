// src/agents/base-agent.ts
// Classe base que todo agente herda.
// Gerencia: contexto de conversa, chamada à Claude API, cooldown

import Anthropic from "@anthropic-ai/sdk";
import { logger } from "../utils/logger";
import type { AgentConfig } from "../../config/agents";

interface Message {
  role: "user" | "assistant";
  content: string;
}

// Histórico por sessão (playerId → array de mensagens)
type ConversationHistory = Map<string, Message[]>;

const MAX_HISTORY = 10; // últimas N mensagens por conversa

export class BaseAgent {
  protected config: AgentConfig;
  protected client: Anthropic;
  private conversations: ConversationHistory = new Map();
  // Cooldown para evitar spam: playerId → timestamp da última resposta
  private cooldowns: Map<string, number> = new Map();
  private COOLDOWN_MS = 2000; // 2 segundos entre mensagens

  constructor(config: AgentConfig) {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new Error("ANTHROPIC_API_KEY é obrigatório no .env");
    }

    this.config = config;
    this.client = new Anthropic({ apiKey });
  }

  /**
   * Processa uma mensagem de um jogador e retorna a resposta do agente
   */
  async respond(playerId: string, playerName: string, userMessage: string): Promise<string> {
    // Verifica cooldown
    const lastResponse = this.cooldowns.get(playerId) || 0;
    const now = Date.now();
    if (now - lastResponse < this.COOLDOWN_MS) {
      return ""; // silencioso durante cooldown
    }
    this.cooldowns.set(playerId, now);

    // Recupera ou inicializa histórico desta conversa
    if (!this.conversations.has(playerId)) {
      this.conversations.set(playerId, []);
    }
    const history = this.conversations.get(playerId)!;

    // Adiciona mensagem do usuário ao histórico
    history.push({ role: "user", content: userMessage });

    logger.info(
      this.config.name,
      `💬 ${playerName}: "${userMessage.slice(0, 60)}${userMessage.length > 60 ? "..." : ""}"`
    );

    try {
      const response = await this.client.messages.create({
        model: "claude-sonnet-4-20250514",
        max_tokens: 500,
        system: this.config.systemPrompt,
        messages: history.slice(-MAX_HISTORY), // últimas N mensagens
      });

      const replyContent = response.content[0];
      if (replyContent.type !== "text") {
        return "Hmm, não consegui processar isso agora.";
      }

      const reply = replyContent.text;

      // Adiciona resposta do agente ao histórico
      history.push({ role: "assistant", content: reply });

      // Mantém histórico enxuto
      if (history.length > MAX_HISTORY * 2) {
        history.splice(0, 2); // remove par mais antigo (user + assistant)
      }

      logger.info(
        this.config.name,
        `🤖 Resposta: "${reply.slice(0, 80)}${reply.length > 80 ? "..." : ""}"`
      );

      return reply;
    } catch (err) {
      logger.error(this.config.name, "Erro na Claude API:", err);
      return "Desculpe, tive um problema técnico. Tenta de novo em instantes.";
    }
  }

  /**
   * Mensagem de boas-vindas quando jogador entra no raio
   */
  getGreeting(playerName: string): string {
    return `${this.config.emoji} **${this.config.name}:** ${this.config.greeting.replace("{name}", playerName)}`;
  }

  /**
   * Limpa o histórico de conversa de um jogador (quando sai do raio)
   */
  clearHistory(playerId: string): void {
    this.conversations.delete(playerId);
    this.cooldowns.delete(playerId);
    logger.debug(
      this.config.name,
      `🗑️ Histórico limpo para jogador ${playerId.slice(0, 8)}`
    );
  }

  get name(): string {
    return this.config.name;
  }

  get id(): string {
    return this.config.id;
  }
}
