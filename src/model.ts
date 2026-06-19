import {
  findEventAuthorityPda,
  findPlanPda,
  findSubscriptionAuthorityPda,
  findSubscriptionDelegationPda,
  getCreatePlanInstructionDataEncoder,
  getSubscribeInstructionDataEncoder,
  getTransferSubscriptionInstructionDataEncoder,
  MAX_PLAN_DESTINATIONS,
  MAX_PLAN_PULLERS,
  PlanStatus,
  SUBSCRIPTIONS_PROGRAM_ADDRESS,
  ZERO_ADDRESS
} from "@solana/subscriptions";
import { type Address } from "@solana/kit";

import {
  BILLING_OPERATOR,
  DEMO_USDC_MINT,
  MERCHANT,
  MERCHANT_USDC_ATA,
  SUBSCRIBER,
  SUBSCRIBER_USDC_ATA,
  TOKEN_PROGRAM
} from "./addresses.js";

export type UsageEvent = {
  id: string;
  occurredAtUnix: number;
  units: number;
  memo: string;
};

export type Charge = UsageEvent & {
  periodStartUnix: number;
  requestedAtomic: bigint;
  chargedAtomic: bigint;
  rejectedAtomic: bigint;
};

export type PeriodSummary = {
  periodStartUnix: number;
  capAtomic: bigint;
  chargedAtomic: bigint;
  remainingAtomic: bigint;
  events: number;
};

export type DemoPlan = {
  planId: bigint;
  tokenMint: Address;
  merchant: Address;
  subscriber: Address;
  billingOperator: Address;
  merchantTokenAccount: Address;
  subscriberTokenAccount: Address;
  tokenProgram: Address;
  periodHours: bigint;
  amountAtomicPerPeriod: bigint;
  unitPriceAtomic: bigint;
  createdAtUnix: bigint;
  endAtUnix: bigint;
  metadataUri: string;
};

export const demoPlan: DemoPlan = {
  planId: 20260623n,
  tokenMint: DEMO_USDC_MINT,
  merchant: MERCHANT,
  subscriber: SUBSCRIBER,
  billingOperator: BILLING_OPERATOR,
  merchantTokenAccount: MERCHANT_USDC_ATA,
  subscriberTokenAccount: SUBSCRIBER_USDC_ATA,
  tokenProgram: TOKEN_PROGRAM,
  periodHours: 24n,
  amountAtomicPerPeriod: 2_500_000n,
  unitPriceAtomic: 25_000n,
  createdAtUnix: 1_781_827_200n,
  endAtUnix: 1_784_419_200n,
  metadataUri: "https://example.com/agent-support-plan.json"
};

export const usageEvents: UsageEvent[] = [
  {
    id: "run-001",
    occurredAtUnix: 1_781_828_000,
    units: 18,
    memo: "AI support agent handled first-ticket triage"
  },
  {
    id: "run-002",
    occurredAtUnix: 1_781_834_400,
    units: 42,
    memo: "AI support agent summarized escalation backlog"
  },
  {
    id: "run-003",
    occurredAtUnix: 1_781_880_000,
    units: 70,
    memo: "AI support agent ran overnight QA replies"
  },
  {
    id: "run-004",
    occurredAtUnix: 1_781_920_000,
    units: 36,
    memo: "AI support agent answered billing questions"
  }
];

export function periodStartFor(plan: DemoPlan, occurredAtUnix: number): number {
  const createdAt = Number(plan.createdAtUnix);
  const periodSeconds = Number(plan.periodHours) * 60 * 60;
  if (occurredAtUnix < createdAt) {
    throw new Error(`Usage event ${occurredAtUnix} occurs before plan creation ${createdAt}.`);
  }

  const periodIndex = Math.floor((occurredAtUnix - createdAt) / periodSeconds);
  return createdAt + periodIndex * periodSeconds;
}

export function priceUsage(plan: DemoPlan, events: UsageEvent[]): {
  charges: Charge[];
  periods: PeriodSummary[];
} {
  const remainingByPeriod = new Map<number, bigint>();
  const chargedByPeriod = new Map<number, bigint>();
  const eventsByPeriod = new Map<number, number>();

  const charges = [...events]
    .sort((a, b) => a.occurredAtUnix - b.occurredAtUnix)
    .map((event) => {
      const periodStartUnix = periodStartFor(plan, event.occurredAtUnix);
      const remaining = remainingByPeriod.get(periodStartUnix) ?? plan.amountAtomicPerPeriod;
      const requestedAtomic = BigInt(event.units) * plan.unitPriceAtomic;
      const chargedAtomic = requestedAtomic > remaining ? remaining : requestedAtomic;
      const rejectedAtomic = requestedAtomic - chargedAtomic;

      remainingByPeriod.set(periodStartUnix, remaining - chargedAtomic);
      chargedByPeriod.set(periodStartUnix, (chargedByPeriod.get(periodStartUnix) ?? 0n) + chargedAtomic);
      eventsByPeriod.set(periodStartUnix, (eventsByPeriod.get(periodStartUnix) ?? 0) + 1);

      return {
        ...event,
        periodStartUnix,
        requestedAtomic,
        chargedAtomic,
        rejectedAtomic
      };
    });

  const periods = [...chargedByPeriod.entries()]
    .sort(([a], [b]) => a - b)
    .map(([periodStartUnix, chargedAtomic]) => ({
      periodStartUnix,
      capAtomic: plan.amountAtomicPerPeriod,
      chargedAtomic,
      remainingAtomic: remainingByPeriod.get(periodStartUnix) ?? plan.amountAtomicPerPeriod,
      events: eventsByPeriod.get(periodStartUnix) ?? 0
    }));

  return { charges, periods };
}

function pdaToObject(value: readonly [Address, number]): { address: string; bump: number } {
  return {
    address: value[0].toString(),
    bump: value[1]
  };
}

function bytesToHex(bytes: ArrayLike<number>): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function padAddresses(addresses: Address[], size: number): Address[] {
  if (addresses.length > size) {
    throw new Error(`Too many addresses: got ${addresses.length}, max ${size}.`);
  }

  return [...addresses, ...Array.from({ length: size - addresses.length }, () => ZERO_ADDRESS)];
}

export async function deriveSubscriptionAddresses(plan: DemoPlan) {
  const planPda = await findPlanPda({
    owner: plan.merchant,
    planId: plan.planId
  });
  const subscriptionAuthority = await findSubscriptionAuthorityPda({
    user: plan.subscriber,
    tokenMint: plan.tokenMint
  });
  const subscriptionDelegation = await findSubscriptionDelegationPda({
    planPda: planPda[0],
    subscriber: plan.subscriber
  });
  const eventAuthority = await findEventAuthorityPda();

  return {
    program: SUBSCRIPTIONS_PROGRAM_ADDRESS.toString(),
    planPda: pdaToObject(planPda),
    subscriptionAuthority: pdaToObject(subscriptionAuthority),
    subscriptionDelegation: pdaToObject(subscriptionDelegation),
    eventAuthority: pdaToObject(eventAuthority)
  };
}

export async function buildInstructionDataPreview(plan: DemoPlan, firstChargeAtomic: bigint) {
  const addresses = await deriveSubscriptionAddresses(plan);

  const createPlan = getCreatePlanInstructionDataEncoder().encode({
    planData: {
      planId: plan.planId,
      mint: plan.tokenMint,
      terms: {
        amount: plan.amountAtomicPerPeriod,
        periodHours: plan.periodHours,
        createdAt: plan.createdAtUnix
      },
      endTs: plan.endAtUnix,
      destinations: padAddresses([plan.merchantTokenAccount], MAX_PLAN_DESTINATIONS),
      pullers: padAddresses([plan.billingOperator], MAX_PLAN_PULLERS),
      metadataUri: plan.metadataUri
    }
  });

  const subscribe = getSubscribeInstructionDataEncoder().encode({
    subscribeData: {
      planId: plan.planId,
      planBump: addresses.planPda.bump,
      expectedMint: plan.tokenMint,
      expectedAmount: plan.amountAtomicPerPeriod,
      expectedPeriodHours: plan.periodHours,
      expectedCreatedAt: plan.createdAtUnix,
      expectedSubscriptionAuthorityInitId: 0n
    }
  });

  const transfer = getTransferSubscriptionInstructionDataEncoder().encode({
    transferData: {
      amount: firstChargeAtomic,
      delegator: plan.subscriber,
      mint: plan.tokenMint
    }
  });

  return {
    createPlan: {
      byteLength: createPlan.byteLength,
      hex: bytesToHex(createPlan)
    },
    subscribe: {
      byteLength: subscribe.byteLength,
      hex: bytesToHex(subscribe)
    },
    transferSubscription: {
      byteLength: transfer.byteLength,
      hex: bytesToHex(transfer)
    }
  };
}

export async function buildDemoManifest(plan: DemoPlan = demoPlan, events: UsageEvent[] = usageEvents) {
  const priced = priceUsage(plan, events);
  const addresses = await deriveSubscriptionAddresses(plan);
  const firstCharge = priced.charges.find((charge) => charge.chargedAtomic > 0n);
  if (!firstCharge) {
    throw new Error("Expected at least one billable usage event.");
  }

  return {
    title: "Usage-metered AI agent subscription on Solana",
    useCase:
      "A SaaS company grants a recurring USDC subscription allowance to an AI support agent operator. The operator can pull only the metered amount, bounded by the on-chain plan cap for each period.",
    bountyFit: {
      primitive: "Solana native subscriptions and allowances",
      model: "subscription plan with whitelisted puller",
      value: "AI agents can sell usage-based work without custodying the user's whole token balance."
    },
    plan: {
      id: plan.planId.toString(),
      tokenMint: plan.tokenMint.toString(),
      merchant: plan.merchant.toString(),
      subscriber: plan.subscriber.toString(),
      billingOperator: plan.billingOperator.toString(),
      periodHours: plan.periodHours.toString(),
      maxAtomicPerPeriod: plan.amountAtomicPerPeriod.toString(),
      unitPriceAtomic: plan.unitPriceAtomic.toString(),
      status: PlanStatus.Active,
      metadataUri: plan.metadataUri
    },
    addresses,
    periods: priced.periods.map((period) => ({
      ...period,
      capAtomic: period.capAtomic.toString(),
      chargedAtomic: period.chargedAtomic.toString(),
      remainingAtomic: period.remainingAtomic.toString()
    })),
    charges: priced.charges.map((charge) => ({
      ...charge,
      requestedAtomic: charge.requestedAtomic.toString(),
      chargedAtomic: charge.chargedAtomic.toString(),
      rejectedAtomic: charge.rejectedAtomic.toString()
    })),
    instructionDataPreview: await buildInstructionDataPreview(plan, firstCharge.chargedAtomic),
    transactionSequence: [
      "Merchant creates a plan with amount, periodHours, destinations, pullers, and metadataUri.",
      "Subscriber initializes the SubscriptionAuthority PDA for the USDC mint.",
      "Subscriber subscribes to the plan, consenting to the expected plan terms.",
      "The whitelisted billing operator periodically pulls exactly the metered usage amount through transferSubscription.",
      "Subscriber can cancel or merchant can sunset/update the plan as business terms change."
    ]
  };
}
