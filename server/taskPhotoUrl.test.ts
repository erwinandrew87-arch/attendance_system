import { describe, expect, it } from "vitest";
import { isStableTaskPhotoUrl, stableTaskPhotoUrl, storagePathFromTaskPhotoUrl } from "./taskPhotoUrl";

describe("stableTaskPhotoUrl", () => {
  it("normalizes hosted storage URLs to the stable Manus storage path", () => {
    expect(stableTaskPhotoUrl("https://cdn.example.test/task-proof/photo.jpg")).toBe("/manus-storage/task-proof/photo.jpg");
  });

  it("preserves data URLs and already stable paths", () => {
    expect(stableTaskPhotoUrl("data:image/jpeg;base64,abc")).toBe("data:image/jpeg;base64,abc");
    expect(stableTaskPhotoUrl("/manus-storage/task-proof/photo.jpg")).toBe("/manus-storage/task-proof/photo.jpg");
  });

  it("does not turn invalid values into a broken empty URL", () => {
    expect(stableTaskPhotoUrl("")).toBeNull();
    expect(stableTaskPhotoUrl(null)).toBeNull();
    expect(stableTaskPhotoUrl("not-a-url")).toBe("not-a-url");
  });

  it("exposes stable-path checks for preview consumers", () => {
    expect(isStableTaskPhotoUrl("/manus-storage/task-proof/photo.jpg")).toBe(true);
    expect(storagePathFromTaskPhotoUrl("/manus-storage/task-proof/photo.jpg")).toBe("task-proof/photo.jpg");
    expect(storagePathFromTaskPhotoUrl("https://cdn.example.test/photo.jpg")).toBe("photo.jpg");
  });
});
