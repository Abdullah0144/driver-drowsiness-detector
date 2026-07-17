import dotenv from "dotenv";
dotenv.config();

import { createApp } from "./app";
import { initRepository } from "./repository";

const PORT = Number(process.env.PORT) || 4000;

async function main(): Promise<void> {
  await initRepository();
  const app = createApp();

  app.listen(PORT, () => {
    console.log(`[server] Driver Drowsiness Detector API listening on http://localhost:${PORT}`);
  });
}

main().catch((err) => {
  console.error("[server] Fatal error during startup:", err);
  process.exit(1);
});
