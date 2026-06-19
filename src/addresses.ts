import { address, type Address } from "@solana/kit";

export const DEMO_USDC_MINT = address("4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU");
export const TOKEN_PROGRAM = address("TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA");

export const MERCHANT = address("7o1vyJptP6qKbo83V36Z8i5bYVMt6WGY9adVhPzF8xgF");
export const SUBSCRIBER = address("6DuKq9ymEuhTZK35Lqpt7CzLWVwwoUG4b3Q4YibYnmLS");
export const BILLING_OPERATOR = address("8DHPqjAvkkPxaVaoL5Yuc7fP9ohK5pTZZ1xd6QHMcq3a");
export const MERCHANT_USDC_ATA = address("9Dr1Z9BTs7Ue7EMwC73hd4Emuv99iHPUTTSA8xYsV1qE");
export const SUBSCRIBER_USDC_ATA = address("3X5tPbaTTbxNk5JU8hdgKxUD4csbpDuo6z8f7NKVJ2KD");

export function asAddress(value: string): Address {
  return address(value);
}
