// src/utils/logger.ts
// Logger simples com cores e níveis

type Level = "debug" | "info" | "warn" | "error";

const COLORS = {
  debug: "\x1b[36m", // cyan
  info: "\x1b[32m",  // green
  warn: "\x1b[33m",  // yellow
  error: "\x1b[31m", // red
  reset: "\x1b[0m",
  dim: "\x1b[2m",
};

const LEVEL_ORDER: Record<Level, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = (process.env.LOG_LEVEL as Level) || "info";

function log(level: Level, prefix: string, ...args: unknown[]) {
  if (LEVEL_ORDER[level] < LEVEL_ORDER[currentLevel]) return;

  const time = new Date().toLocaleTimeString("pt-BR");
  const color = COLORS[level];
  const levelTag = `[${level.toUpperCase().padEnd(5)}]`;

  console.log(
    `${COLORS.dim}${time}${COLORS.reset} ${color}${levelTag}${COLORS.reset} ${COLORS.dim}${prefix}${COLORS.reset}`,
    ...args
  );
}

export const logger = {
  debug: (prefix: string, ...args: unknown[]) => log("debug", prefix, ...args),
  info: (prefix: string, ...args: unknown[]) => log("info", prefix, ...args),
  warn: (prefix: string, ...args: unknown[]) => log("warn", prefix, ...args),
  error: (prefix: string, ...args: unknown[]) => log("error", prefix, ...args),
};
