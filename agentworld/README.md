# 🌐 AgentWorld — Fase 1: Foundation

> Escritório virtual com agentes de IA no Gather.town × Claude API

---

## O que está rodando aqui

Quando você entra no mapa e caminha até um avatar de agente:
1. O sistema detecta sua proximidade via WebSocket
2. O agente te cumprimenta com uma mensagem privada
3. Você digita no chat do Gather → o agente responde via Claude API
4. A conversa tem contexto (lembra o que você falou antes)
5. Quando você sai do raio, o contexto é limpo

---

## Pré-requisitos

- Node.js v18+
- Conta no [Gather.town](https://gather.town) (gratuita)
- API Key da [Anthropic](https://console.anthropic.com)

---

## Setup em 5 passos

### 1. Instalar dependências

```bash
npm install
```

### 2. Configurar variáveis de ambiente

```bash
cp .env.example .env
```

Edite o `.env` com seus dados:

```env
ANTHROPIC_API_KEY=sk-ant-...     # console.anthropic.com
GATHER_API_KEY=...                # gather.town → Settings → API Keys
GATHER_SPACE_ID=xxxxxx/meu-space  # da URL do seu espaço
GATHER_MAP_ID=custom-entrance     # nome do mapa (geralmente este)
```

### 3. Criar seu espaço no Gather.town

1. Acesse [gather.town](https://gather.town) → **Create Space**
2. Escolha um template (recomendado: **Office**)
3. Copie o ID da URL: `gather.town/app/`**`SEU_SPACE_ID`**
4. Vá em **Settings → API** e gere sua API Key

### 4. Posicionar os agentes no mapa

Os agentes ficam nas posições definidas em `config/agents.ts`:
- **Dev** → tile (5, 4) — área de desenvolvimento
- **PM** → tile (12, 4) — área de produto

💡 Para ver as coordenadas no Gather: **Mapmaker → clicar no tile** mostra x/y

Ajuste as posições no `config/agents.ts` conforme seu mapa.

### 5. Rodar

```bash
# Desenvolvimento (hot reload)
npm run dev

# Produção
npm run build && npm start
```

---

## Estrutura do projeto

```
agentworld/
├── config/
│   └── agents.ts          # Definição de todos os agentes (posição, prompt, etc.)
├── src/
│   ├── index.ts           # Ponto de entrada e orquestrador
│   ├── gather/
│   │   └── client.ts      # Conexão WebSocket com Gather.town
│   ├── agents/
│   │   ├── base-agent.ts  # Classe base: Claude API + histórico + cooldown
│   │   ├── dev-agent.ts   # Agente Dev
│   │   └── pm-agent.ts    # Agente PM
│   └── utils/
│       ├── logger.ts      # Logger colorido
│       └── distance.ts    # Cálculo de proximidade no grid
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Adicionar um novo agente

1. Adicione o config em `config/agents.ts`:

```typescript
{
  id: "agent-qa",
  name: "QA",
  role: "Engenheira de Qualidade",
  emoji: "🟡",
  position: { x: 8, y: 8 },
  proximityRadius: 3,
  systemPrompt: `Você é QA, especialista em testes e qualidade...`,
  greeting: "Oi! Sou a QA. Testando tudo por aqui — qual feature precisa de atenção?",
}
```

2. Crie `src/agents/qa-agent.ts`:

```typescript
import { BaseAgent } from "./base-agent";
import { AGENTS_MAP } from "../../config/agents";

export class QaAgent extends BaseAgent {
  constructor() {
    const config = AGENTS_MAP.get("agent-qa");
    if (!config) throw new Error("Config não encontrada");
    super(config);
  }
}
```

3. Registre em `src/index.ts`:

```typescript
import { QaAgent } from "./agents/qa-agent";
// ...
const agents = new Map([
  ["agent-dev", new DevAgent()],
  ["agent-pm", new PmAgent()],
  ["agent-qa", new QaAgent()], // ← adicione aqui
]);
```

---

## Próximas fases

- **Fase 2** — Agentes conversam entre si (BullMQ + Redis)
- **Fase 3** — Memória longa (PostgreSQL) + RAG da codebase
- **Fase 4** — Deploy em cloud (Railway) + dashboard de monitoramento

---

## Custo estimado

| Item | Custo |
|------|-------|
| Gather.town (até 25 pessoas) | Gratuito |
| Claude API (claude-sonnet-4) | ~$0.003/mensagem |
| 1000 mensagens/mês | ~$3 |
| Infra local (Fase 1) | $0 |
