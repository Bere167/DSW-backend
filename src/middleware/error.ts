import { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import {
  ForeignKeyConstraintViolationException,
  UniqueConstraintViolationException,
  ValidationError,
} from '@mikro-orm/core';
import { HttpError } from '../shared/httpErrors.js';

export const errorMiddleware: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: 'Datos inválidos',
      errors: error.issues.map(issue => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  if (error instanceof UniqueConstraintViolationException) {
    res.status(409).json({ message: 'Ya existe un registro con esos datos' });
    return;
  }

  if (error instanceof ValidationError) {
    res.status(400).json({ message: error.message });
    return;
  }

  if (error instanceof ForeignKeyConstraintViolationException) {
    res.status(409).json({ message: 'El registro está relacionado con otros datos' });
    return;
  }

  if (error instanceof HttpError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  console.error(error);
  res.status(500).json({ message: 'Error interno del servidor' });
};
