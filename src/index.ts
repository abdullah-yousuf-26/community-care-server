import { toNodeHandler } from "better-auth/node";
import express from "express";
import { memberEventsRouter } from "./member-events.ts";
import { auth } from "./auth.ts";
import { db } from "./db.ts";
import { requireJwt } from "./require-jwt.ts";
import { publicEventsRouter } from "./public-events.ts";

const app = express();
const port = Number(process.env.PORT ?? 5000);

app.all("/api/auth/*splat", (_request, response, next) => {
  response.set("Cache-Control", "no-store");
  next();
}, toNodeHandler(auth));

app.get("/", (_request, response) => {
  response.json({ message: "CommunityCare server is running." });
});

app.get("/api/health", async (_request, response) => {
  try {
    await db.command({ ping: 1 }, { timeoutMS: 5000 });

    response.json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    console.error("MongoDB health check failed:", error);

    response.status(503).json({
      status: "unavailable",
      database: "unreachable",
    });
  }
});

app.get("/api/member/me", requireJwt, (_request, response) => {
  response.set("Cache-Control", "no-store");
  response.json({ member: response.locals.member });
});


app.use(
  "/api/member/events",
  requireJwt,
  express.json({ limit: "32kb" }),
  memberEventsRouter,
);

app.use("/api/events", publicEventsRouter);

app.listen(port, (error?: Error) => {
  if (error) {
    console.error("Could not start the CommunityCare server:", error.message);
    process.exit(1);
  }

  console.log(`CommunityCare server listening at http://localhost:${port}`);
});