import { describe, expect, it } from "vitest";
import { groupChecklistItemsByAssignee } from "./checklistAssignment";

describe("event checklist staff assignment", () => {
  it("groups each event section under its assigned staff", () => {
    const groups = groupChecklistItemsByAssignee([
      { staffId: "11", staffName: "Erwin", categoryName: "Media", subCategoryName: "Soundsystem", itemName: "Mic" },
      { staffId: "11", staffName: "Erwin", categoryName: "Media", subCategoryName: "Soundsystem", itemName: "Power" },
      { staffId: "12", staffName: "Reynhard", categoryName: "Media", subCategoryName: "Multimedia", itemName: "Kamera" },
      { staffId: "13", staffName: "Ida", categoryName: "Gedung", subCategoryName: "Support", itemName: "Bangku" },
    ]);

    expect(groups).toHaveLength(3);
    expect(groups.map((group) => [group.staffName, group.items.map((item) => item.itemName)])).toEqual([
      ["Erwin", ["Mic", "Power"]],
      ["Reynhard", ["Kamera"]],
      ["Ida", ["Bangku"]],
    ]);
  });
});
