import { ZodError } from "zod";

import type { ErrorRequestHandler, Response } from "express";

export class HttpError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function sendError(response: Response, statusCode: number, message: string) {
  response.status(statusCode).json({ error: message });
}

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    sendError(response, error.statusCode, error.message);
    return;
  }

  if (error instanceof ZodError) {
    sendError(response, 400, error.issues[0]?.message ?? "Validation failed");
    return;
  }

  console.error(error);
  sendError(response, 500, "Something went wrong");
};
