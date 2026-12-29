import "dotenv/config";
import { backfillProfileImages } from "../src/lib/profile-images/backfill";

async function main() {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length && !["--dry-run", "--apply"].includes(args[0]))) {
    console.error("Usage: npm run photos:backfill -- [--dry-run | --apply]");
    process.exitCode = 2;
    return;
  }
  const apply = args[0] === "--apply";
  const { prisma } = await import("../src/lib/prisma");
  try {
    const totals = await backfillProfileImages(prisma, apply);
    console.log(apply ? "Apply" : "Dry run", totals);
    if (totals.invalid || totals.changed) {
      console.error("Some images were invalid or changed concurrently. Review before reopening traffic.");
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch(() => {
  console.error("Profile photo backfill failed. Check database connectivity and migration status.");
  process.exitCode = 1;
});
