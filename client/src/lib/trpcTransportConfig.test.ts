import { describe, expect, it } from "vitest";
import { trpcBatchOptions } from "./trpcTransportConfig";

describe("tRPC transport safeguards", () => {
  it("keeps dashboard batches bounded for the preview proxy", () => {
    expect(trpcBatchOptions).toEqual({ maxItems: 4, maxURLLength: 8_000 });
  });
});
