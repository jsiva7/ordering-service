import pino from "pino";

import { env } from "@shared/config";

const pinoLogger = pino({
  level: env.LOG_LEVEL,
  enabled: env.NODE_ENV !== "test",
  ...(env.NODE_ENV === "development"
    ? {
        transport: {
          target: "pino-pretty",
          options: { colorize: true, translateTime: "SYS:HH:MM:ss.l" },
        },
      }
    : {}),
});

export const logger = {
  trace: (message: string, data: Record<string, unknown> = {}): void => pinoLogger.trace(data, message),
  debug: (message: string, data: Record<string, unknown> = {}): void => pinoLogger.debug(data, message),
  info: (message: string, data: Record<string, unknown> = {}): void => pinoLogger.info(data, message),
  warn: (message: string, data: Record<string, unknown> = {}): void => pinoLogger.warn(data, message),
  error: (message: string, data: Record<string, unknown> = {}): void => pinoLogger.error(data, message),
};
