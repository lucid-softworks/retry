# @lucid-softworks/retry

Retry synchronous or asynchronous work with a fixed delay.

```ts
import { retry } from "@lucid-softworks/retry";

const response = await retry((attempt) => fetch(`/health?attempt=${attempt}`), {
  attempts: 4,
  delayMs: 250,
  shouldRetry: (error) => error instanceof TypeError,
});
```

`attempts` counts the initial call and defaults to three. The final error is
re-thrown unchanged.
