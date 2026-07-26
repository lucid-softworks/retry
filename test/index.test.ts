import { afterEach, describe, expect, it, vi } from "vitest";

import { retry } from "../src/index.js";

describe("retry", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("returns a first-attempt synchronous value with default options", async () => {
    await expect(retry(() => 42)).resolves.toBe(42);
  });

  it("retries failures, supplies attempt numbers, and waits between calls", async () => {
    vi.useFakeTimers();
    const operation = vi
      .fn<(attempt: number) => Promise<string>>()
      .mockRejectedValueOnce(new Error("one"))
      .mockRejectedValueOnce(new Error("two"))
      .mockResolvedValue("done");
    const shouldRetry = vi.fn<(error: unknown, attempt: number) => boolean>(
      () => true,
    );

    const result = retry(operation, {
      attempts: 3,
      delayMs: 10,
      shouldRetry,
    });
    await vi.advanceTimersByTimeAsync(20);

    await expect(result).resolves.toBe("done");
    expect(operation.mock.calls).toEqual([[1], [2], [3]]);
    expect(shouldRetry).toHaveBeenCalledTimes(2);
  });

  it("throws the last error after exhausting all attempts", async () => {
    const lastError = new Error("last");
    const operation = vi
      .fn<(attempt: number) => never>()
      .mockImplementationOnce(() => {
        throw new Error("first");
      })
      .mockImplementationOnce(() => {
        throw lastError;
      });

    await expect(retry(operation, { attempts: 2 })).rejects.toBe(lastError);
  });

  it("stops when shouldRetry rejects an error", async () => {
    const reason = new Error("permanent");
    const operation = vi.fn<(attempt: number) => Promise<never>>(() =>
      Promise.reject(reason),
    );
    const shouldRetry = vi.fn<(error: unknown, attempt: number) => boolean>(
      () => false,
    );

    await expect(retry(operation, { attempts: 3, shouldRetry })).rejects.toBe(
      reason,
    );
    expect(operation).toHaveBeenCalledOnce();
    expect(shouldRetry).toHaveBeenCalledWith(reason, 1);
  });

  it.each([0, -1, 1.5])(
    "rejects the invalid attempt count %s",
    async (attempts) => {
      await expect(retry(() => "unused", { attempts })).rejects.toThrow(
        "attempts must be a positive integer",
      );
    },
  );

  it.each([-1, Number.NaN, Number.POSITIVE_INFINITY])(
    "rejects the invalid delay %s",
    async (delayMs) => {
      await expect(retry(() => "unused", { delayMs })).rejects.toThrow(
        "delayMs must be a finite, non-negative number",
      );
    },
  );
});
