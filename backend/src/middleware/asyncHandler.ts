import { NextFunction, Request, Response } from "express";

type Handler<P = Record<string, string>> = (
  req: Request<P>,
  res: Response,
  next: NextFunction
) => Promise<void>;

/** Wraps an async route handler so rejected promises reach the error middleware. */
export function asyncHandler<P = Record<string, string>>(handler: Handler<P>) {
  return (req: Request<P>, res: Response, next: NextFunction): void => {
    handler(req, res, next).catch(next);
  };
}
