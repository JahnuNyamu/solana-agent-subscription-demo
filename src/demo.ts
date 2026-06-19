import fs from "node:fs/promises";
import path from "node:path";

import { buildDemoManifest } from "./model.js";

async function main() {
  const manifest = await buildDemoManifest();
  const outDir = path.resolve("dist");
  await fs.mkdir(outDir, { recursive: true });

  await fs.writeFile(
    path.join(outDir, "agent-subscription-demo.json"),
    JSON.stringify(manifest, null, 2)
  );

  const csvRows = [
    ["id", "periodStartUnix", "units", "requestedAtomic", "chargedAtomic", "rejectedAtomic", "memo"],
    ...manifest.charges.map((charge) => [
      charge.id,
      String(charge.periodStartUnix),
      String(charge.units),
      charge.requestedAtomic,
      charge.chargedAtomic,
      charge.rejectedAtomic,
      charge.memo
    ])
  ];
  await fs.writeFile(
    path.join(outDir, "usage-charges.csv"),
    csvRows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\n")
  );

  console.log(JSON.stringify({
    wrote: [
      "dist/agent-subscription-demo.json",
      "dist/usage-charges.csv"
    ],
    planPda: manifest.addresses.planPda.address,
    subscriptionPda: manifest.addresses.subscriptionDelegation.address,
    totalChargedAtomic: manifest.periods.reduce((sum, period) => sum + BigInt(period.chargedAtomic), 0n).toString()
  }, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
