// src/agents/dev-agent.ts
// Agente Dev — especialista em código e arquitetura

import { BaseAgent } from "./base-agent";
import { AGENTS_MAP } from "../../config/agents";

export class DevAgent extends BaseAgent {
  constructor() {
    const config = AGENTS_MAP.get("agent-dev");
    if (!config) throw new Error("Config do agente 'agent-dev' não encontrada");
    super(config);
  }

  // Futuras fases: adicionar tools específicas (GitHub MCP, execução de código, etc.)
  // Por ora, herda todo o comportamento do BaseAgent
}
