import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { accountPoliciesForRole, currentPolicyWhere, policyConfirmations, type AccountPolicy } from "./policy-confirmations";

export async function hasConfirmedPolicy(userId: string, policy: AccountPolicy, db: Prisma.TransactionClient = prisma) {
  return Boolean(await db.user.findFirst({
    where: { id: userId, ...currentPolicyWhere(policy) },
    select: { id: true },
  }));
}

export async function missingAccountPolicy(user: { id: string; role: string }) {
  const policies = accountPoliciesForRole(user.role);
  if (!policies.length) return null;
  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      signupPolicyVersion: true,
      signupPolicyConfirmedAt: true,
      policyConfirmations: { select: { policy: true, version: true } },
    },
  });
  return policies.find((policy) => {
    const version = policyConfirmations[policy].version;
    if (account?.signupPolicyConfirmedAt && account.signupPolicyVersion === version) return false;
    return !account?.policyConfirmations.some((row) => row.policy === policy && row.version === version);
  }) ?? null;
}

export async function recordPolicyConfirmation(userId: string, policy: AccountPolicy) {
  const version = policyConfirmations[policy].version;
  if (await hasConfirmedPolicy(userId, policy)) return;
  await prisma.accountPolicyConfirmation.createMany({
    data: { userId, policy, version },
    skipDuplicates: true,
  });
}
