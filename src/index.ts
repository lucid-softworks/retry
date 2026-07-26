import { delay } from "@lucid-softworks/delay";
import { invariant } from "@lucid-softworks/invariant";

export interface RetryOptions {
  /** Total number of attempts, including the initial call. */
  readonly attempts?: number;
  /** Time to wait between failed attempts. */
  readonly delayMs?: number;
  /** Return false to stop retrying a particular error. */
  readonly shouldRetry?: (error: unknown, attempt: number) => boolean;
}

/**
 * Runs an operation until it succeeds, retrying rejected or thrown failures.
 */
export async function retry<T>(
  operation: (attempt: number) => T | PromiseLike<T>,
  options: RetryOptions = {},
): Promise<T> {
  const attempts = options.attempts ?? 3;
  const delayMs = options.delayMs ?? 0;

  invariant(
    Number.isInteger(attempts) && attempts > 0,
    "attempts must be a positive integer",
  );
  invariant(
    Number.isFinite(delayMs) && delayMs >= 0,
    "delayMs must be a finite, non-negative number",
  );

  for (let attempt = 1; ; attempt += 1) {
    try {
      // Attempts are intentionally sequential.
      // eslint-disable-next-line no-await-in-loop
      return await operation(attempt);
    } catch (error: unknown) {
      if (
        attempt === attempts ||
        (options.shouldRetry !== undefined &&
          !options.shouldRetry(error, attempt))
      ) {
        throw error;
      }

      if (delayMs > 0) {
        // Waiting here is the intended retry backoff.
        // eslint-disable-next-line no-await-in-loop
        await delay(delayMs);
      }
    }
  }
}
