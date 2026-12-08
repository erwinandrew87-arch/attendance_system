import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MySqlDialect } from "drizzle-orm/mysql-core";
import { appRouter } from "./routers";
import * as database from "./db";
import * as kpiQuality from "./kpiQuality";
import { adminWhitelist, staffProfiles, taskChecklistItems, tasks } from "../drizzle/schema";
import type { TrpcContext } from "./_core/context";

const now = new Date("2026-12-08T03:00:00.000Z");
const firstSubmittedAt = new Date("2026-12-07T03:00:00.000Z");
const eventAt = new Date("2026-12-08T03:30:00.000Z");
const readinessError = "Semua item checklist harus berstatus Ready sebelum tugas dikirim.";
const evidenceError = "Bukti foto wajib diunggah atau link foto disimpan sebelum tugas checklist dikirim untuk review.";
const missingEvidence = [undefined, null, "", "   ", "\t\n\r"];
const savedEvidence = [
  "/manus-storage/task-proofs/fixture.jpg",
  "https://example.invalid/uploaded-photo.jpg",
  "https://drive.google.com/file/d/fixture/view",
  " https://example.invalid/saved-photo-link \n",
  "data:image/jpeg;base64,fixture",
  "legacy-saved-photo-reference",
];
const readyChecklist = [{ status: "Ready" }, { status: "Ready" }];
const pendingKpi = {
  status: "Submit Done",
  completedAt: null,
  kpiScore: null,
  kpiAccuracyScore: 0,
  kpiCommunicationScore: 0,
  kpiCreativityScore: 0,
  kpiQualityScore: 0,
  kpiTimelinessScore: 0,
  kpiResponsivenessScore: 0,
  kpiDocumentationScore: 0,
};

type FixtureOptions = {
  task?: Record<string, unknown>;
  checklist?: { status?: string | null }[];
  taskExists?: boolean;
  whitelist?: Record<string, unknown>[];
};

function createContext(role: "user" | "admin" = "user"): TrpcContext {
  return {
    user: {
      id: 23,
      openId: "fixture-staff",
      name: "Fixture Staff",
      email: role === "admin" ? "scoped-admin@example.invalid" : "fixture-staff@example.invalid",
      role,
      loginMethod: null,
      createdAt: now,
      updatedAt: now,
      lastSignedIn: now,
    },
    req: { headers: {} } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

/** Every query is resolved locally: no actual DB, uploads, or live data. */
function mockDatabase(options: FixtureOptions = {}) {
  const task = {
    id: 71,
    staffId: "23",
    staffName: "Fixture Staff",
    departmentId: 7,
    status: "Sedang Dikerjakan",
    createdAt: new Date("2026-12-01T03:00:00.000Z"),
    startedAt: new Date("2026-12-02T03:00:00.000Z"),
    eventAt: null,
    submittedAt: null,
    proofPhotoUrl: null,
    completedAt: firstSubmittedAt,
    kpiScore: "5/5",
    kpiAccuracyScore: 5,
    kpiCommunicationScore: 5,
    kpiCreativityScore: 5,
    kpiQualityScore: 5,
    kpiTimelinessScore: 5,
    kpiResponsivenessScore: 5,
    kpiDocumentationScore: 5,
    ...options.task,
  };
  const reads: unknown[] = [];
  const writes: Record<string, unknown>[] = [];
  const select = vi.fn(() => ({
    from: (table: unknown) => ({
      where: (predicate: any) => {
        reads.push(table);
        const params = new MySqlDialect().sqlToQuery(predicate).params;
        if (table === taskChecklistItems) {
          expect(params).toEqual([task.id]);
          return Promise.resolve(options.checklist ?? []);
        }
        if (table === tasks) {
          expect(params).toEqual([task.id]);
          return { limit: () => Promise.resolve(options.taskExists === false ? [] : [task]) };
        }
        if (table === staffProfiles) {
          expect(params).toEqual([23]);
          return { limit: () => Promise.resolve([{ id: 9, userId: 23, personId: "FIXTURE-STAFF", personName: "Fixture Staff" }]) };
        }
        if (table === adminWhitelist) {
          expect(params).toEqual(["scoped-admin@example.invalid"]);
          return { limit: () => Promise.resolve(options.whitelist ?? []) };
        }
        throw new Error("Unexpected table query in isolated task submission test");
      },
    }),
  }));
  const update = vi.fn((table: unknown) => {
    expect(table).toBe(tasks);
    return {
      set: (payload: Record<string, unknown>) => ({
        where: (predicate: any) => {
          expect(new MySqlDialect().sqlToQuery(predicate).params).toEqual([task.id]);
          writes.push(payload);
          return Promise.resolve({ affectedRows: 1 });
        },
      }),
    };
  });
  vi.mocked(database.getDb).mockResolvedValue({ select, update } as any);
  return { task, reads, writes, select, update };
}

function expectPendingSubmission(fixture: ReturnType<typeof mockDatabase>, submittedAt = now) {
  expect(fixture.update).toHaveBeenCalledOnce();
  expect(fixture.writes).toHaveLength(1);
  expect(fixture.writes[0]).toMatchObject({ ...pendingKpi, submittedAt });
  expect(fixture.writes[0]).not.toHaveProperty("proofPhotoUrl");
  expect(fixture.writes[0]).not.toHaveProperty("startedAt");
  expect(fixture.reads).toContain(taskChecklistItems);
  expect(kpiQuality.approveTask).not.toHaveBeenCalled();
  expect(kpiQuality.kpiMetricsFromTask).not.toHaveBeenCalled();
  expect(kpiQuality.weightedKpiAverage).not.toHaveBeenCalled();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(now);
  // A default null DB mock prevents even a failing test from reaching a real DB.
  vi.spyOn(database, "getDb").mockResolvedValue(null);
  vi.spyOn(kpiQuality, "approveTask");
  vi.spyOn(kpiQuality, "kpiMetricsFromTask");
  vi.spyOn(kpiQuality, "weightedKpiAverage");
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const endpoints = ["submitDoneTask", "updateTaskStatus"] as const;

describe.each(endpoints)("tasks.%s submission policy", endpoint => {
  const submit = (ctx = createContext()) => {
    const caller = appRouter.createCaller(ctx);
    return endpoint === "submitDoneTask"
      ? caller.tasks.submitDoneTask({ id: 71 })
      : caller.tasks.updateTaskStatus({ id: 71, status: "Selesai" });
  };

  it.each(missingEvidence)("allows ordinary tasks without checklist and evidence %j", async proofPhotoUrl => {
    const fixture = mockDatabase({ task: { proofPhotoUrl } });
    await expect(submit()).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture);
  });

  it.each(missingEvidence)("rejects all-Ready checklist without saved evidence %j and does not update", async proofPhotoUrl => {
    const fixture = mockDatabase({ task: { proofPhotoUrl }, checklist: readyChecklist });
    await expect(submit()).rejects.toThrow(evidenceError);
    expect(fixture.update).not.toHaveBeenCalled();
    expect(fixture.writes).toEqual([]);
  });

  it.each(["Belum dicek", "Tidak Ready", null, undefined])(
    "rejects a non-Ready item %j even with photo evidence and does not update",
    async status => {
      const fixture = mockDatabase({
        task: { proofPhotoUrl: savedEvidence[0] },
        checklist: [{ status: "Ready" }, { status }],
      });
      await expect(submit()).rejects.toThrow(readinessError);
      expect(fixture.update).not.toHaveBeenCalled();
      expect(fixture.writes).toEqual([]);
    }
  );

  it("returns readiness error before missing-evidence error", async () => {
    const fixture = mockDatabase({ checklist: [{ status: "Tidak Ready" }] });
    await expect(submit()).rejects.toThrow(readinessError);
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it.each(savedEvidence)("allows Ready checklist with existing saved evidence %j", async proofPhotoUrl => {
    // No upload metadata, file-source marker or additional schema fields are needed.
    const fixture = mockDatabase({ task: { proofPhotoUrl }, checklist: readyChecklist });
    await expect(submit()).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture);
    expect(fixture.task.proofPhotoUrl).toBe(proofPhotoUrl);
  });

  it("preserves the first submittedAt timestamp during resubmission", async () => {
    const fixture = mockDatabase({ task: { submittedAt: firstSubmittedAt } });
    await expect(submit()).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture, firstSubmittedAt);
  });

  it("rejects anonymous callers before database access", async () => {
    const ctx = createContext();
    ctx.user = null;
    await expect(submit(ctx)).rejects.toMatchObject({ code: "UNAUTHORIZED" });
    expect(database.getDb).not.toHaveBeenCalled();
  });

  it("rejects a task assigned to another staff member before checklist access or update", async () => {
    const fixture = mockDatabase({ task: { staffId: "999", staffName: "Different Staff" } });
    await expect(submit()).rejects.toThrow(endpoint === "submitDoneTask" ? "Anda tidak memiliki akses ke tugas ini" : "Akses ditolak");
    expect(fixture.reads).not.toContain(taskChecklistItems);
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it("retains imported profile-identifier assignment authorization", async () => {
    const fixture = mockDatabase({ task: { staffId: "FIXTURE-STAFF", staffName: null } });
    await expect(submit()).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture);
  });

  it.each(["2026-12-08T03:00:00.000Z", "2026-12-08T03:00:01.000Z"])(
    "rejects staff at or after event cutoff %s despite complete evidence",
    async time => {
      vi.setSystemTime(new Date(time));
      const fixture = mockDatabase({ task: { eventAt, proofPhotoUrl: savedEvidence[0] }, checklist: readyChecklist });
      await expect(submit()).rejects.toThrow("Pengumpulan checklist acara telah ditutup.");
      expect(fixture.reads).not.toContain(taskChecklistItems);
      expect(fixture.update).not.toHaveBeenCalled();
    }
  );

  it("allows staff just before event cutoff", async () => {
    const justBefore = new Date("2026-12-08T02:59:59.999Z");
    vi.setSystemTime(justBefore);
    const fixture = mockDatabase({ task: { eventAt, proofPhotoUrl: savedEvidence[0] }, checklist: readyChecklist });
    await expect(submit()).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture, justBefore);
  });

  it("does not change the existing cutoff enforcement for ordinary tasks with eventAt", async () => {
    const fixture = mockDatabase({ task: { eventAt } });
    await expect(submit()).rejects.toThrow("Pengumpulan checklist acara telah ditutup.");
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it("rejects an admin outside the assigned department before checklist access or update", async () => {
    const fixture = mockDatabase({ whitelist: [{ departmentId: 8, departmentIds: "[8]", isSuperAdmin: 0 }] });
    await expect(submit(createContext("admin"))).rejects.toThrow("Tugas ini berada di Bagian lain");
    expect(fixture.reads).toContain(adminWhitelist);
    expect(fixture.reads).not.toContain(taskChecklistItems);
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it("retains authorized admin cutoff bypass and pending review for ordinary tasks", async () => {
    const fixture = mockDatabase({
      task: { eventAt },
      whitelist: [{ departmentId: 7, departmentIds: "[7]", isSuperAdmin: 0 }],
    });
    await expect(submit(createContext("admin"))).resolves.toEqual({ success: true });
    expectPendingSubmission(fixture);
  });

  it("requires evidence for an authorized admin submitting a Ready checklist too", async () => {
    const fixture = mockDatabase({
      task: { eventAt },
      checklist: readyChecklist,
      whitelist: [{ departmentId: 7, departmentIds: "[7]", isSuperAdmin: 0 }],
    });
    await expect(submit(createContext("admin"))).rejects.toThrow(evidenceError);
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it("reports a missing task without selecting checklist or updating", async () => {
    const fixture = mockDatabase({ taskExists: false });
    await expect(submit()).rejects.toThrow("Tugas tidak ditemukan");
    expect(fixture.reads).not.toContain(taskChecklistItems);
    expect(fixture.update).not.toHaveBeenCalled();
  });

  it("reports unavailable database", async () => {
    await expect(submit()).rejects.toThrow("Database tidak tersedia");
  });
});

describe("tasks.updateTaskStatus existing non-submission behavior", () => {
  it.each(["Belum Mulai", "Sedang Dikerjakan", "Tertunda"] as const)(
    "does not add photo/checklist requirements for %s",
    async status => {
      const fixture = mockDatabase({ checklist: [{ status: "Tidak Ready" }] });
      await expect(appRouter.createCaller(createContext()).tasks.updateTaskStatus({ id: 71, status }))
        .resolves.toEqual({ success: true });
      expect(fixture.writes).toEqual([{ status, isDelayedForOther: status === "Tertunda" ? 1 : 0 }]);
      expect(fixture.reads).not.toContain(taskChecklistItems);
    }
  );

  it.each(["Selesai", "Submit Done"])("retains the staff status-change guard for existing %s tasks", async status => {
    const fixture = mockDatabase({ task: { status } });
    await expect(appRouter.createCaller(createContext()).tasks.updateTaskStatus({ id: 71, status: "Selesai" }))
      .rejects.toThrow("Tugas yang sudah selesai atau disubmit tidak dapat diubah kembali kecuali melalui review atasan/admin.");
    expect(fixture.reads).not.toContain(taskChecklistItems);
    expect(fixture.update).not.toHaveBeenCalled();
  });
});
