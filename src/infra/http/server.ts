import fastifySwagger from "@fastify/swagger";
import fastifySwaggerUi from "@fastify/swagger-ui";
import Fastify, { type FastifyInstance } from "fastify";
import { jsonSchemaTransform, serializerCompiler, validatorCompiler } from "fastify-type-provider-zod";

import { env } from "@shared/config";

import { errorHandler } from "./error-handler";
import { menuRoutes, orderRoutes } from "./routes";

export const buildServer = (): FastifyInstance => {
  const app = Fastify({
    logger:
      env.NODE_ENV === "development"
        ? { level: env.LOG_LEVEL, transport: { target: "pino-pretty" } }
        : { level: env.LOG_LEVEL },
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  app.setErrorHandler(errorHandler);

  app.register(fastifySwagger, {
    openapi: {
      info: {
        title: "Ordering Service API",
        version: "1.0.0",
        description: "Menu management and order placement for a single F&B merchant.",
      },
      servers: [{ url: `http://localhost:${env.PORT}` }],
    },
    transform: jsonSchemaTransform,
  });
  app.register(fastifySwaggerUi, { routePrefix: "/docs" });

  app.get("/health", async () => ({ status: "ok" }));

  app.register(menuRoutes);
  app.register(orderRoutes);

  return app;
};
