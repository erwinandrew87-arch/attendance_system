export type ChecklistAssigneeItem = {
  staffId: string;
  staffName: string;
};

export type ChecklistAssignmentGroup<T extends ChecklistAssigneeItem> = {
  staffId: string;
  staffName: string;
  items: T[];
};

export function groupChecklistItemsByAssignee<T extends ChecklistAssigneeItem>(items: T[]): ChecklistAssignmentGroup<T>[] {
  const groups = new Map<string, ChecklistAssignmentGroup<T>>();

  for (const item of items) {
    const staffId = item.staffId.trim();
    const staffName = item.staffName.trim();
    const key = `${staffId}::${staffName.toLocaleLowerCase("id-ID")}`;
    const group = groups.get(key) ?? { staffId, staffName, items: [] };
    group.items.push(item);
    groups.set(key, group);
  }

  return Array.from(groups.values());
}
