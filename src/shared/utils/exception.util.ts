enum ErrorMessage {
  BAD_REQUEST = "Bad Request",
  CONFLICT = "Conflict",
  FORBIDDEN = "Forbidden",
  NOT_FOUND = "Not Found",
  UNAUTHORIZED = "Unauthorized",
}

export type DomainErrorDetails = Record<string, unknown> | { message: string; path: string }[];

export abstract class DomainError extends Error {
  constructor(
    message: string,
    public details?: DomainErrorDetails,
  ) {
    super(message);
    this.name = this.constructor.name;
    Error.captureStackTrace(this, this.constructor);
  }
}

export class ValidationError extends DomainError {
  constructor(details?: DomainErrorDetails) {
    super(ErrorMessage.BAD_REQUEST, details);
  }
}

export class NotFoundError extends DomainError {
  constructor(details?: DomainErrorDetails) {
    super(ErrorMessage.NOT_FOUND, details);
  }
}

export class ConflictError extends DomainError {
  constructor(details?: DomainErrorDetails) {
    super(ErrorMessage.CONFLICT, details);
  }
}

export class UnauthorizedError extends DomainError {
  constructor(details?: DomainErrorDetails) {
    super(ErrorMessage.UNAUTHORIZED, details);
  }
}

export class ForbiddenError extends DomainError {
  constructor(details?: DomainErrorDetails) {
    super(ErrorMessage.FORBIDDEN, details);
  }
}
