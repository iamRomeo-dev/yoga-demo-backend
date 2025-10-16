import cors from "cors";
import express from "express";
import "express-async-errors";
import helmet from "helmet";
import { errorHandler } from "./utils/errorHandler";
import { jwtCheck } from "./utils/jwtCheck";
import fileUpload from "express-fileupload";
import ClassTypeRouter from "./classType/classTypeRouter";
import ClassRouter from "./class/classRouter";
import ReservationRouter from "./reservation/reservationRouter";
import ClientRouter from "./client/clientRouter";
import ClassTypeUnauthenticatedRouter from "./classType/classTypeUnauthenticatedRouter";
import ClassUnauthenticatedRouter from "./class/classUnauthenticatedRoute";

const app = express();

// Add CORS headers.
app.use(
  cors({
    exposedHeaders: ["X-Total-Count"],
    maxAge: 600,
  })
);

// Add security headers to every requests.
app.use(helmet());

app.use(
  fileUpload({
    limits: { fileSize: 50 * 1024 * 1024 }, // Image max 50mo
    defCharset: "utf8", // Don't replace special char in filenames
    defParamCharset: "utf8",
  })
);

// Allow express to parse JSON bodies.
app.use(express.json());

// Enable if you're behind a reverse proxy (Heroku, Bluemix, AWS ELB, Nginx, etc)
// see https://expressjs.com/en/guide/behind-proxies.html
app.enable("trust proxy");

// Routes unauthenticated
app.use("/v1/classTypeUnauthenticated", ClassTypeUnauthenticatedRouter);
app.use("/v1/classUnauthenticated", ClassUnauthenticatedRouter);

// JWT Authentication
app.use(jwtCheck);

// Routes authenticated
app.use("/v1/classType", ClassTypeRouter);
app.use("/v1/class", ClassRouter);
app.use("/v1/reservation", ReservationRouter);
app.use("/v1/client", ClientRouter);

app.use(errorHandler);

export default app;
