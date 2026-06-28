import { errorHandler } from "@infra/http/error-handler";
import type { FastifyReply, FastifyRequest } from "fastify";

export interface CapturedResponse {
  statusCode?: number;
  payload?: { error: { code: string } };
}

export const runErrorHandler = (error: unknown): CapturedResponse => {
  const captured: CapturedResponse = {};
  const reply = {
    status(code: number) {
      captured.statusCode = code;
      return reply;
    },
    send(payload: { error: { code: string } }) {
      captured.payload = payload;
      return reply;
    },
  };
  errorHandler(error, {} as FastifyRequest, reply as unknown as FastifyReply);
  return captured;
};
