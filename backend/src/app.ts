import express, { Express, Request, Response } from "express";
import cors from "cors";
import morgan from "morgan";
import sessionRoutes from "./routes/sessionRoutes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import { getStoreKind } from "./repository";

export function createApp(): Express {
  const app = express();

  const clientOrigin = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
  app.use(cors({ origin: clientOrigin }));
  app.use(express.json());
  app.use(morgan("dev"));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ status: "ok", store: getStoreKind() });
  });

  app.use("/api/sessions", sessionRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
