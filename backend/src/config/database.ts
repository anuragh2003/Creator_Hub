import mongoose from "mongoose";
import { env } from "./env.js";
import { isDatabaseConnectionError } from "../utils/databaseErrors.js";

const INITIAL_RETRY_DELAY_MS = 1_000;
const MAX_RETRY_DELAY_MS = 30_000;
const SERVER_SELECTION_TIMEOUT_MS = 10_000;
const CONNECTION_OPTIONS = {
  serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
  connectTimeoutMS: SERVER_SELECTION_TIMEOUT_MS,
  maxPoolSize: 10,
  minPoolSize: 0,
  maxIdleTimeMS: 120_000,
  waitQueueTimeoutMS: 10_000,
};

let connectionPromise: Promise<void> | null = null;
let monitoringConfigured = false;
let shuttingDown = false;
let retryWakeup: (() => void) | null = null;
let hasConnectedOnce = false;

function getErrorDetails(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/mongodb(?:\+srv)?:\/\/[^@\s]+@/gi, "mongodb://[redacted]@");
}

function configureConnectionMonitoring(): void {
  if (monitoringConfigured) return;
  monitoringConfigured = true;

  const connection = mongoose.connection;
  connection.on("connected", () => {
    if (!hasConnectedOnce) {
      console.info("MongoDB connected successfully.");
    }
    hasConnectedOnce = true;
  });
  connection.on("reconnected", () => {
    hasConnectedOnce = true;
    console.info("MongoDB connection recovered.");
  });
  connection.on("disconnected", () => {
    if (!shuttingDown) {
      console.warn(
        "MongoDB disconnected. Database-dependent requests will receive 503 responses until connectivity is restored."
      );
    }
  });
  connection.on("error", (error: Error) => {
    console.error(`MongoDB connection error (${error.name}): ${getErrorDetails(error)}`);
  });
}

function wait(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      retryWakeup = null;
      resolve();
    }, milliseconds);
    retryWakeup = () => {
      clearTimeout(timer);
      retryWakeup = null;
      resolve();
    };
  });
}

async function connectWithRetry(): Promise<void> {
  let attempt = 0;

  while (!shuttingDown && mongoose.connection.readyState !== 1) {
    attempt += 1;
    try {
      await mongoose.connect(env.MONGODB_URI, CONNECTION_OPTIONS);
      return;
    } catch (error) {
      if (shuttingDown) return;
      if (!isDatabaseConnectionError(error)) {
        console.error(
          `MongoDB connection stopped after a non-retryable error (${error instanceof Error ? error.name : "UnknownError"}): ${getErrorDetails(error)}`
        );
        throw error;
      }

      const exponentialDelay = Math.min(
        INITIAL_RETRY_DELAY_MS * 2 ** Math.min(attempt - 1, 10),
        MAX_RETRY_DELAY_MS
      );
      const retryDelay = Math.min(
        MAX_RETRY_DELAY_MS,
        Math.round(exponentialDelay * (0.8 + Math.random() * 0.4))
      );

      console.error(
        `MongoDB initial connection attempt ${attempt} failed (${error instanceof Error ? error.name : "UnknownError"}): ${getErrorDetails(error)}. Retrying in ${retryDelay}ms.`
      );
      await wait(retryDelay);
    }
  }
}

export function connectDatabase(): Promise<void> {
  mongoose.set("strictQuery", true);
  configureConnectionMonitoring();

  if (shuttingDown) return Promise.resolve();
  if (!connectionPromise) {
    connectionPromise =
      mongoose.connection.readyState === 1 ? Promise.resolve() : connectWithRetry();
  }
  return connectionPromise;
}

export async function disconnectDatabase(): Promise<void> {
  shuttingDown = true;
  retryWakeup?.();
  await mongoose.disconnect();
}
