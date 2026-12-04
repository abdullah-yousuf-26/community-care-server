import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";

import { db, mongoClient } from "./db.ts";

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Set ${name} in the server's .env file.`);
  }

  return value;
}

const baseURL = readRequiredEnv("BETTER_AUTH_URL");

export const auth = betterAuth({
  appName: "CommunityCare",
  baseURL,
  secret: readRequiredEnv("BETTER_AUTH_SECRET"),
  trustedOrigins: [baseURL],

  database: mongodbAdapter(db, { client: mongoClient }),

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 6,
  },

  socialProviders: {
    google: {
      clientId: readRequiredEnv("GOOGLE_CLIENT_ID"),
      clientSecret: readRequiredEnv("GOOGLE_CLIENT_SECRET"),
    },
  },

  hooks: {
    before: createAuthMiddleware(async (context) => {
      if (context.path !== "/sign-up/email") {
        return;
      }

      const password: unknown = context.body?.password;

      if (
        typeof password !== "string" ||
        password.length < 6 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password)
      ) {
        throw new APIError("BAD_REQUEST", {
          message:
            "Use at least 6 characters, including an uppercase and a lowercase letter.",
        });
      }
    }),
  },
});
