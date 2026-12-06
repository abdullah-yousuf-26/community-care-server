import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";

import { baseURL, jwtAudience } from "./auth.ts";

const jwksUrl = new URL(
  "/api/auth/jwks",
  `http://127.0.0.1:${process.env.PORT ?? "5000"}`,
);
const publicKeys = createRemoteJWKSet(jwksUrl);

export const requireJwt: RequestHandler = async (request, response, next) => {
  const authorization = request.get("authorization") ?? "";
  const token = /^Bearer\s+(\S+)$/i.exec(authorization)?.[1];

  if (!token) {
    response.status(401).json({ message: "A sign-in token is required." });
    return;
  }

  try {
    const { payload } = await jwtVerify(token, publicKeys, {
      algorithms: ["ES256"],
      issuer: baseURL,
      audience: jwtAudience,
      requiredClaims: ["exp", "sub", "email"],
    });

    if (
      typeof payload.sub !== "string" ||
      !payload.sub ||
      typeof payload.email !== "string" ||
      !payload.email
    ) {
      response.status(401).json({ message: "The sign-in token is invalid." });
      return;
    }

    response.locals.member = {
      id: payload.sub,
      email: payload.email,
    };
  } catch {
    response.status(401).json({
      message: "The sign-in token is invalid or expired.",
    });
    return;
  }

  next();
};
