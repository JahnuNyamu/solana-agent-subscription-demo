import assert from "node:assert/strict";

import {
  buildDemoManifest,
  buildInstructionDataPreview,
  demoPlan,
  deriveSubscriptionAddresses,
  priceUsage,
  usageEvents
} from "./model.js";

async function run() {
  const capped = priceUsage(demoPlan, [
    {
      id: "heavy-run",
      occurredAtUnix: Number(demoPlan.createdAtUnix) + 60,
      units: 10_000,
      memo: "deliberately exceeds the daily cap"
    }
  ]);
  assert.equal(capped.charges[0].chargedAtomic, demoPlan.amountAtomicPerPeriod);
  assert.equal(capped.periods[0].remainingAtomic, 0n);
  assert.ok(capped.charges[0].rejectedAtomic > 0n);

  const addresses = await deriveSubscriptionAddresses(demoPlan);
  assert.match(addresses.program, /^De1eg/);
  assert.equal(addresses.planPda.address.length, 44);
  assert.equal(addresses.subscriptionAuthority.address.length, 44);
  assert.equal(addresses.subscriptionDelegation.address.length, 44);
  assert.equal(addresses.eventAuthority.address.length, 44);
  assert.ok(addresses.planPda.bump >= 0);

  const preview = await buildInstructionDataPreview(demoPlan, 450_000n);
  assert.ok(preview.createPlan.byteLength > 64);
  assert.ok(preview.subscribe.byteLength > 32);
  assert.ok(preview.transferSubscription.byteLength > 32);
  assert.notEqual(preview.createPlan.hex, preview.subscribe.hex);

  const manifest = await buildDemoManifest(demoPlan, usageEvents);
  assert.equal(manifest.charges.length, usageEvents.length);
  assert.ok(manifest.periods.length > 1);
  assert.ok(
    manifest.transactionSequence.includes(
      "The whitelisted billing operator periodically pulls exactly the metered usage amount through transferSubscription."
    )
  );

  console.log("All demo assertions passed.");
}

run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
