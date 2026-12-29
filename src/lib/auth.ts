import { betterAuth } from "better-auth";
import { isPasswordCompromised } from "better-auth/plugins/haveibeenpwned";
import { checkNewPassword, minimumPasswordLength, passwordBreachHeader } from "@/lib/auth/password-policy";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { after } from "next/server";

import { UserRole } from "@/generated/prisma/enums";
import { sendEmailVerificationMessage } from "@/lib/email/email-verification";
import { sendPasswordResetMessage } from "@/lib/email/password-reset";
import { prisma } from "@/lib/prisma";
import { accountPoliciesForRole, confirmedSignUpPolicyVersion, policyConfirmations } from "@/lib/account/policy-confirmations";

const authPrisma = prisma.$extends({
  query: {
    user: {
      create({ args, query }) {
        const { role, signupPolicyVersion, signupPolicyConfirmedAt } = args.data;
        if (role && signupPolicyVersion && signupPolicyConfirmedAt) {
          // The primary confirmation lives on User. Write the others atomically.
          args.data.policyConfirmations = {
            create: accountPoliciesForRole(role)
              .filter((policy) => policyConfirmations[policy].version !== signupPolicyVersion)
              .map((policy) => ({
                policy,
                version: policyConfirmations[policy].version,
                confirmedAt: signupPolicyConfirmedAt,
              })),
          };
        }
        return query(args);
      },
    },
  },
});

function submittedPassword(path: string, body: { password?: unknown; newPassword?: unknown } | undefined) {
  const value = path === "/sign-up/email" ? body?.password
    : path === "/change-password" || path === "/reset-password" ? body?.newPassword : undefined;
  return typeof value === "string" && value.length <= 128 ? value : undefined;
}

export const auth = betterAuth({
  // Better Auth logs duplicate email addresses at info level.
  logger: { level: "warn" },
  database: prismaAdapter(authPrisma, {
    provider: "postgresql",
  }),

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const password = submittedPassword(ctx.path, ctx.body);
      if (password === undefined) return;
      const problem = checkNewPassword(password);
      if (problem) throw new APIError("BAD_REQUEST", problem);
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (isAPIError(ctx.context.returned)) return;
      const password = submittedPassword(ctx.path, ctx.body);
      if (!password) return;
      // The write already succeeded. Limit how long we wait for optional advice.
      let timeout: ReturnType<typeof setTimeout> | undefined;
      try {
        const found = await Promise.race([
          isPasswordCompromised(password),
          new Promise<false>((resolve) => { timeout = setTimeout(() => resolve(false), 2500); }),
        ]);
        if (found) ctx.setHeader(passwordBreachHeader, "1");
      } catch {
        // A provider outage must not turn a successful password write into an error.
      } finally {
        clearTimeout(timeout);
      }
    }),
  },

  // nginx overwrites this header and the application port is bound to loopback.
  advanced: { ipAddress: { ipAddressHeaders: ["x-real-ip"] } },

  rateLimit: {
    enabled: true,
    customRules: {
      "/send-verification-email": {
        window: 10 * 60,
        max: 3,
      },
      "/request-password-reset": {
        window: 10 * 60,
        max: 3,
      },
      "/reset-password": {
        window: 60,
        max: 10,
      },
      "/change-password": {
        window: 10 * 60,
        max: 5,
      },
      "/verify-password": {
        window: 10 * 60,
        max: 5,
      },
      "/change-email": {
        window: 10 * 60,
        max: 3,
      },
    },
  },

  user: {
    changeEmail: {
      enabled: true,
      updateEmailWithoutVerification: false,
    },
    additionalFields: {
      signupPolicyVersion: { type: "string", required: false, input: false, returned: false },
      signupPolicyConfirmedAt: { type: "date", required: false, input: false, returned: false },
      role: {
        type: ["PATIENT", "STUDENT", "ADMIN"],
        required: true,
        defaultValue: "PATIENT",
        input: false,
      },
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user, context) => {
          const accountType =
            context?.path === "/sign-up/email"
              ? context.headers?.get(
                "x-universident-account-type",
              )
              : null;

          const role = accountType === "student" ? UserRole.STUDENT : UserRole.PATIENT;
          if (context?.path !== "/sign-up/email") return { data: { ...user, role } };

          const version = confirmedSignUpPolicyVersion(role, context.headers);
          if (!version) {
            throw new APIError("BAD_REQUEST", {
              code: "POLICY_CONFIRMATION_REQUIRED",
              message: "Bifează confirmarea pentru versiunea curentă a textului.",
            });
          }

          return { data: { ...user, role, signupPolicyVersion: version, signupPolicyConfirmedAt: new Date() } };
        },
      },
    },
  },

  emailVerification: {
  sendVerificationEmail: async ({ user, url }) => {
    console.log("Email verification callback triggered");

    after(async () => {
      try {
        await sendEmailVerificationMessage({
          email: user.email,
          name: user.name,
          verificationUrl: url,
        });

        console.log("Email verification delivery succeeded");
      } catch (error) {
        console.error("Email verification delivery failed:", error);
      }
    });
  },
  sendOnSignUp: true,
  sendOnSignIn: false,
  autoSignInAfterVerification: false,
  expiresIn: 60 * 60,
},

  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    minPasswordLength: minimumPasswordLength,

    sendResetPassword: async ({ user, url }) => {
      after(async () => {
        try {
          await sendPasswordResetMessage({
            email: user.email,
            name: user.name,
            resetUrl: url,
          });
        } catch {
          // Livrarea rulează după răspuns și nu expune datele
          // destinatarului sau detaliile providerului.
        }
      });
    },

    resetPasswordTokenExpiresIn: 60 * 60,
    revokeSessionsOnPasswordReset: true,
  },
});
