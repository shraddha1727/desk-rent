import { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

type Handler = (req: Request, res: Response, next: NextFunction) => Promise<unknown>;

export const ah = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => {
  fn(req, res, next).catch(next);
};

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ZodError) {
    return res
      .status(400)
      .json({ error: err.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ") });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  // body-parser errors (malformed JSON, payload too large, ...) are client errors.
  const e = err as { type?: string; status?: number; statusCode?: number } | null;
  const status = e?.status ?? e?.statusCode;
  if (e?.type === "entity.parse.failed") return res.status(400).json({ error: "Malformed JSON body" });
  if (typeof status === "number" && status >= 400 && status < 500) {
    return res.status(status).json({ error: e?.type === "entity.too.large" ? "Request body too large" : "Bad request" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
}
