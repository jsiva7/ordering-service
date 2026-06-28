import { ConflictError, NotFoundError, ValidationError } from "@shared/utils";
import { describe, expect, it } from "vitest";
import { ZodError } from "zod";

import { runErrorHandler } from "./fixtures/error-handler.fixture";

describe("errorHandler", () => {
  it("maps NotFoundError to 404", () => {
    // Arrange
    const error = new NotFoundError({ orderId: "x" });

    // Act
    const response = runErrorHandler(error);

    // Assert
    expect(response.statusCode).toBe(404);
    expect(response.payload?.error.code).toBe("NOT_FOUND");
  });

  it("maps ConflictError to 409", () => {
    // Arrange
    const error = new ConflictError({ from: "preparing", to: "completed" });

    // Act
    const response = runErrorHandler(error);

    // Assert
    expect(response.statusCode).toBe(409);
    expect(response.payload?.error.code).toBe("CONFLICT");
  });

  it("maps ValidationError to 400", () => {
    // Arrange
    const error = new ValidationError();

    // Act
    const response = runErrorHandler(error);

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.payload?.error.code).toBe("VALIDATION_ERROR");
  });

  it("maps a ZodError to 400", () => {
    // Arrange
    const error = new ZodError([]);

    // Act
    const response = runErrorHandler(error);

    // Assert
    expect(response.statusCode).toBe(400);
    expect(response.payload?.error.code).toBe("VALIDATION_ERROR");
  });

  it("maps an unknown error to 500", () => {
    // Arrange
    const error = new Error("boom");

    // Act
    const response = runErrorHandler(error);

    // Assert
    expect(response.statusCode).toBe(500);
    expect(response.payload?.error.code).toBe("INTERNAL_ERROR");
  });
});
