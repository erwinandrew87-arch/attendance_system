import { describe, expect, it } from "vitest";
import { taskPhotoPreviewUrl } from "./taskPhotoPreview";

describe("taskPhotoPreviewUrl", () => {
  it("converts a direct CloudFront URL into the authenticated proxy URL", () => {
    expect(taskPhotoPreviewUrl("https://d36hbw14aib5lz.cloudfront.net/310519663762858972/8z3m/photo.jpg"))
      .toBe("/api/task-photo/310519663762858972/8z3m/photo.jpg");
  });

  it("converts a stable Manus storage path into the authenticated proxy URL", () => {
    expect(taskPhotoPreviewUrl("/manus-storage/tasks/proof-photo.jpg"))
      .toBe("/api/task-photo/tasks/proof-photo.jpg");
  });

  it("preserves data URLs, external evidence links, and already proxied URLs", () => {
    expect(taskPhotoPreviewUrl("data:image/png;base64,abc")).toBe("data:image/png;base64,abc");
    expect(taskPhotoPreviewUrl("/api/task-photo/tasks/proof-photo.jpg")).toBe("/api/task-photo/tasks/proof-photo.jpg");
    expect(taskPhotoPreviewUrl("https://drive.google.com/file/d/abc123/view")).toBe("https://drive.google.com/file/d/abc123/view");
  });

  it("returns null for missing values", () => {
    expect(taskPhotoPreviewUrl(null)).toBeNull();
    expect(taskPhotoPreviewUrl("   ")).toBeNull();
  });
});
