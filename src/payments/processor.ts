import type { PaymentMethodId } from './schema';

export interface ChargeRequest {
  amount: number;
  method: PaymentMethodId;
  /** QA switch to exercise the failure path. */
  forceDecline: boolean;
}

export type ChargeResult = { status: 'succeeded' } | { status: 'declined'; reason: string };

/** Simulated gateway. No network call and no money involved. */
export function simulateCharge(request: ChargeRequest, delayMs = 1600): Promise<ChargeResult> {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(
        request.forceDecline
          ? { status: 'declined', reason: 'The demo issuer declined this payment.' }
          : { status: 'succeeded' },
      );
    }, delayMs);
  });
}
