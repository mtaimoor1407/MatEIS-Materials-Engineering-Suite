/** Errors raised on purpose by the science code, so the UI can show friendly messages. */
export class MatEISError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
export class ValidationError extends MatEISError {}
export class DuplicateError extends MatEISError {}
export class NotFoundError extends MatEISError {}

export const isMatEISError = (e: unknown): e is MatEISError => e instanceof MatEISError;
export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));
