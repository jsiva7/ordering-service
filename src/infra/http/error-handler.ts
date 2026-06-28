import type { FastifyReply, FastifyRequest } from "fastify";
import {
  hasZodFastifySchemaValidationErrors,
  isResponseSerializationError,
} from "fastify-type-provider-zod";
import { ZodError } from "zod";

import {
  ConflictError,
  DomainError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
  logger,
} from "@shared/utils";

const statusFor = (error: DomainError): number => {
  if (error instanceof NotFoundError) return 404;
  if (error instanceof ConflictError) return 409;
  if (error instanceof UnauthorizedError) return 401;
  if (error instanceof ForbiddenError) return 403;
  if (error instanceof ValidationError) return 400;
  return 400;
};

const codeFor = (error: DomainError): string => {
  if (error instanceof NotFoundError) return "NOT_FOUND";
  if (error instanceof ConflictError) return "CONFLICT";
  if (error instanceof UnauthorizedError) return "UNAUTHORIZED";
  if (error instanceof ForbiddenError) return "FORBIDDEN";
  return "VALIDATION_ERROR";
};

export const errorHandler = (
  error: unknown,
  _request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply => {
  if (hasZodFastifySchemaValidationErrors(error)) {
    return reply.status(400).send({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.validation.map((item) => ({
          path: item.instancePath.replace(/^\//, "").replaceAll("/", "."),
          message: item.message,
        })),
      },
    });
  }

  if (isResponseSerializationError(error)) {
    logger.error("response serialization failed", { error: error.message });
    return reply.status(500).send({
      error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
    });
  }

  if (error instanceof ZodError) {
    return reply.status(400).send({
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details: error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
        })),
      },
    });
  }

  if (error instanceof DomainError) {
    return reply.status(statusFor(error)).send({
      error: { code: codeFor(error), message: error.message, details: error.details },
    });
  }

  logger.error("unhandled error", {
    error: error instanceof Error ? error.message : String(error),
  });

  return reply.status(500).send({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong" },
  });
};
