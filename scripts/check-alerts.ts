/** بررسی توزیع هشدارها پس از seed */
import { prisma } from "../src/lib/db";

async function main() {
  const alerts = await prisma.alert.groupBy({ by: ["type", "status"], _count: true });
  console.log(JSON.stringify(alerts, null, 1));
  const openSafety = await prisma.alert.findMany({
    where: { type: "safety", status: "open" },
    include: { client: { select: { displayName: true } } },
  });
  for (const a of openSafety) {
    console.log("OPEN safety:", a.client.displayName, "|", a.message.slice(0, 60));
  }
}

main().finally(() => prisma.$disconnect());
