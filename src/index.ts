import { HealthCheckError, createTerminus } from "@godaddy/terminus";
import "dotenv-defaults/config";
import http, { Server } from "http";
import mongoose from "mongoose";
import app from "./app";

const connectToDatabase = async (
  url: string,
  options: mongoose.ConnectOptions | undefined
): Promise<void> => {
  console.log(`Connecting to database "${url}"`);
  try {
    await mongoose.connect(url, {
      // Use the new MongoDB driver implementation for parsing connection strings.
      // See: https://mongoosejs.com/docs/deprecations.html#the-usenewurlparser-option
      // @ts-expect-error
      useNewUrlParser: true,
      // Allow the MongoDB driver to periodically check for changes in a MongoDB shared cluster.
      // See: https://mongoosejs.com/docs/deprecations.html#useunifiedtopology
      useUnifiedTopology: true,

      ...options,
    });
    console.log(`Connected to database "${url}"`);
  } catch (error) {
    console.log(`Failed to connect to database "${url}"`);
    throw error;
  }
};

const startHTTPServer = async (
  server: Server,
  options: { host?: string; port: number }
): Promise<void> => {
  const address = `http://${options.host}:${options.port}`;
  console.log(`Starting HTTP server on "${address}"`);
  return new Promise((resolve, reject) => {
    server
      .listen(options, () => {
        console.log(`HTTP serverr started on "${address}"`);
        return resolve();
      })
      .on("error", (error) => {
        console.log(`Failed to start HTTP server on "${address}"`);
        return reject(error);
      });
  });
};

const server = http.createServer(app);

createTerminus(server, {
  onSignal: async () => {
    await mongoose.connection.close();
  },
  healthChecks: {
    "/healthcheck": async () => {
      return mongoose.connection.readyState === 1
        ? Promise.resolve()
        : // @ts-expect-error
          Promise.reject(new HealthCheckError("Database not connected"));
    },
  },
});

const mongoUrl = process.env.MONGO_URL;

if (!mongoUrl) {
  throw new Error("Missing MongoDB connection string");
}

connectToDatabase(mongoUrl, {
  user: process.env.MONGO_USER,
  pass: process.env.MONGO_PASSWORD,
});
// Retrieve HTTP server host and port from environment variables,
// create HTTP server and listen to connections.
startHTTPServer(server, {
  host: process.env.HOST,
  port: Number(process.env.PORT) || 8080,
});

export default app;
