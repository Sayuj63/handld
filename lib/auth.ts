import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin, organization } from "better-auth/plugins";
import { createAccessControl } from "better-auth/plugins/access";

import { db } from "@/lib/db";
import { passwordResetEmail, sendEmail } from "@/lib/email";

/* Permission vocabulary + per-org roles (PRD §4 RBAC matrix). */
const ac = createAccessControl({
  organization: ["create", "read", "update", "delete"],
  member: ["create", "read", "update", "delete"],
  invitation: ["create", "read", "cancel"],
  team: ["create", "read", "update", "delete"],
  ac: ["create", "read", "update", "delete"],
});

/**
 * Per-org roles:
 *  - owner  → Client Owner (primary contact): manages their org's users
 *  - admin  → Team Member assigned to this org: triage/status/comment only
 *  - member → Client Member: submit + view, cannot manage users
 * Super Admin gets an `owner` membership everywhere it operates and is
 * additionally gated by `globalRole === "super_admin"` in our routes.
 */
const roles = {
  owner: ac.newRole({
    organization: ["read", "update", "delete"],
    member: ["create", "read", "update", "delete"],
    invitation: ["create", "read", "cancel"],
    team: ["read"],
    ac: ["read"],
  }),
  admin: ac.newRole({
    organization: ["read", "update"],
    member: ["read"],
    invitation: ["read"],
    team: ["read"],
    ac: ["read"],
  }),
  member: ac.newRole({
    organization: ["read"],
    member: ["read"],
    invitation: ["read"],
    team: [],
    ac: ["read"],
  }),
};

// Same value can be provided under multiple env names depending on host.
// - Local dev sets BETTER_AUTH_URL + NEXT_PUBLIC_APP_URL to http://localhost:3000
// - Vercel auto-injects VERCEL_URL (no protocol) for the deploy URL
// - Production should set NEXT_PUBLIC_APP_URL to the custom domain
const vercelUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined;
const trustedOrigins = Array.from(
  new Set(
    [
      process.env.BETTER_AUTH_URL,
      process.env.NEXT_PUBLIC_APP_URL,
      vercelUrl,
    ].filter(Boolean) as string[],
  ),
);
const baseURL = process.env.BETTER_AUTH_URL || process.env.NEXT_PUBLIC_APP_URL || vercelUrl;

export const auth = betterAuth({
  baseURL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, { provider: "pg" }),
  trustedOrigins,

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    // Account-level emails (invite, password reset) bypass per-user
    // notification preferences and go straight through Resend.
    sendResetPassword: async ({ user, url, token }) => {
      const mail = passwordResetEmail({ resetUrl: url });
      await sendEmail({
        to: user.email,
        subject: mail.subject,
        html: mail.html,
        idempotencyKey: `pw-reset:${token}`,
      });
    },
  },

  user: {
    additionalFields: {
      /**
       * Global (cross-org) role, distinct from per-org membership roles:
       *  - "super_admin" — platform owner, sees every org
       *  - "team_member" — hired help, scoped to orgs they are a member of
       *  - "user"       — default for everyone else (client staff)
       */
      globalRole: {
        type: "string",
        required: true,
        defaultValue: "user",
        input: false,
      },
    },
  },

  session: {
    cookieCache: { enabled: true, maxAge: 60 },
  },

  // Brute-force protection on auth endpoints (login/reset) — see §8.3 of PRD.
  rateLimit: {
    enabled: true,
    window: 60 * 15, // 15 minutes
    max: 100,
  },

  plugins: [
    organization({
      creatorRole: "owner",
      allowMultipleOrganizations: true,
      ac,
      roles,
    }),
    admin(),
    nextCookies(),
  ],
});

export type Auth = typeof auth;
