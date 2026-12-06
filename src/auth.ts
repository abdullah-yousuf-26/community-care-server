import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { jwt } from "better-auth/plugins";
import { db, mongoClient } from "./db.ts";

function readRequiredEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Set ${name} in the server's .env file.`);
  }

  return value;
}

function isWebUrl(value: unknown): boolean {
  if (typeof value !== "string" || !URL.canParse(value.trim())) {
    return false;
  }

  const url = new URL(value.trim());
  return url.protocol === "http:" || url.protocol === "https:";
}

export const baseURL = readRequiredEnv("BETTER_AUTH_URL");
export const jwtAudience = "communitycare-api";

export const auth = betterAuth({
  appName: "CommunityCare",
  baseURL,
  secret: readRequiredEnv("BETTER_AUTH_SECRET"),
  trustedOrigins: [baseURL],

  database: mongodbAdapter(db, { client: mongoClient }),


    plugins: [
    jwt({
      disableSettingJwtHeader: true,
      jwks: {
        keyPairConfig: { alg: "ES256" },
      },
      jwt: {
        issuer: baseURL,
        audience: jwtAudience,
        expirationTime: "5m",
        definePayload: ({ user }) => ({
          email: user.email,
        }),
      },
    }),
  ],

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
    minPasswordLength: 6,
    autoSignIn: true,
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

      const name: unknown = context.body?.name;
      const image: unknown = context.body?.image;
      const password: unknown = context.body?.password;

      if (typeof name !== "string" || !name.trim()) {
        throw new APIError("BAD_REQUEST", {
          message: "Enter your name.",
        });
      }

      if (!isWebUrl(image)) {
        throw new APIError("BAD_REQUEST", {
          message: "Enter a photo URL that starts with https:// or http://.",
        });
      }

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
