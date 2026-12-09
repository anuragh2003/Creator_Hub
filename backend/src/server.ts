import http from "http";
import { Server as SocketIOServer } from "socket.io";
import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";
import { initSocketIO } from "./modules/messaging/message.socket.js";

const PORT = Number(env.PORT) || 5000;

const bootstrap = async () => {
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: { origin: env.CLIENT_URL, credentials: true },
  });

  initSocketIO(io);

  await new Promise<void>((resolve, reject) => {
    const handleError = (error: Error) => {
      httpServer.off("listening", handleListening);
      reject(error);
    };
    const handleListening = () => {
      httpServer.off("error", handleError);
      resolve();
    };

    httpServer.once("error", handleError);
    httpServer.once("listening", handleListening);
    httpServer.listen(PORT);
  });

  console.log(`🚀 Creators Hub API running on http://localhost:${PORT}`);
  console.log("📡 Socket.IO server ready");
  console.log(`🌍 Environment: ${env.NODE_ENV}`);

  void connectDatabase().catch((error: unknown) => {
    const errorName = error instanceof Error ? error.name : "UnknownError";
    console.error(
      `MongoDB connection manager stopped (${errorName}). Check the MongoDB URI, Atlas access list, and network configuration.`
    );
  });

  let shutdownStarted = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shutdownStarted) return;
    shutdownStarted = true;
    console.log(`\n${signal} received. Shutting down gracefully...`);

    try {
      await io.close();
      await disconnectDatabase();
      console.log("HTTP, Socket.IO, and MongoDB connections closed");
    } catch (error) {
      console.error("Graceful shutdown failed:", error);
      process.exitCode = 1;
    }
  };

  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
};

void bootstrap().catch((error: unknown) => {
  console.error("❌ Failed to start server:", error);
  process.exitCode = 1;
});
