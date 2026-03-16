// src/agents/pm-agent.ts
// Agente PM — especialista em produto e gestão

import { BaseAgent } from "./base-agent";
import { AGENTS_MAP } from "../../config/agents";

export class PmAgent extends BaseAgent {
  constructor() {
    const config = AGENTS_MAP.get("agent-pm");
    if (!config) throw new Error("Config do agente 'agent-pm' não encontrada");
    super(config);
  }

  // Futuras fases: Linear MCP, Notion MCP, geração de roadmaps, etc.
}
