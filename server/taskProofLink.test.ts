import { describe, expect, it } from "vitest";
import { isInlineTaskProofImage, preserveTaskProofLink } from "./taskProofLink";

describe("task proof link persistence", () => {
  it("trims surrounding whitespace but preserves the exact external URL", () => {
    const link = " https://drive.google.com/file/d/1BBFFhImIzctXjGxa_H3o5j_yXFtgsMxN/view " ;
    expect(preserveTaskProofLink(link)).toBe("https://drive.google.com/file/d/1BBFFhImIzctXjGxa_H3o5j_yXFtgsMxN/view");
  });

  it("does not turn an empty input into a stored link", () => {
    expect(preserveTaskProofLink("   ")).toBeNull();
    expect(preserveTaskProofLink(null)).toBeNull();
  });

  it("keeps inline image detection separate from external link preservation", () => {
    expect(isInlineTaskProofImage("data:image/jpeg;base64,abc")).toBe(true);
    expect(isInlineTaskProofImage("https://drive.google.com/file/d/abc/view")).toBe(false);
  });
});
