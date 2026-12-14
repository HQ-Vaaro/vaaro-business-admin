import { describe, expect, it } from "vitest";
import { actionsFor, cleanFilter, cleanId, slaLabel } from "./format";

const row = (o: object = {}) => ({ kind: "access", status: "open", erasure_approved: false, erased: false, ...o });

describe("SLA chips are plain text (DPDP-09)", () => {
  it("DPDP-09: 6 days old is due in 1 day; 1 day old is due in 6 days", () => {
    expect(slaLabel({ due_state: "due_soon", age_hours: 6 * 24 })).toBe("Due in 1 day");
    expect(slaLabel({ due_state: "on_track", age_hours: 24 })).toBe("Due in 6 days");
    expect(slaLabel({ due_state: "on_track", age_hours: 2 * 24 })).toBe("Due in 5 days");
  });
  it("DPDP-09: under a day left is worded in hours", () => {
    expect(slaLabel({ due_state: "due_soon", age_hours: 7 * 24 - 5 })).toBe("Due in 5 hours");
  });
  it("DPDP-09: overdue counts whole days past 7, at least 1", () => {
    expect(slaLabel({ due_state: "overdue", age_hours: 7 * 24 + 1 })).toBe("Overdue 1 day");
    expect(slaLabel({ due_state: "overdue", age_hours: 9 * 24 + 3 })).toBe("Overdue 2 days");
  });
  it("closed requests have no due time", () => {
    expect(slaLabel({ due_state: "closed", age_hours: 900 })).toBe("Closed");
  });
});

describe("actions by role", () => {
  it("DPDP-05: support can request approval but never sees Approve; super admin sees both", () => {
    const e = row({ kind: "erasure" });
    expect(actionsFor(e, "support")).toEqual(["requestApproval", "reject"]);
    expect(actionsFor(e, "super_admin")).toEqual(["requestApproval", "approve", "reject"]);
    expect(actionsFor(row({ kind: "erasure", status: "in_progress" }), "support")).toEqual(["reject"]);
    expect(actionsFor(row({ kind: "erasure", status: "in_progress" }), "super_admin")).toEqual(["approve", "reject"]);
  });
  it("DPDP-05: an approved erasure can be executed by support", () => {
    expect(actionsFor(row({ kind: "erasure", status: "in_progress", erasure_approved: true }), "support")).toEqual(["execute", "reject"]);
  });
  it("DPDP-04: access requests can be exported; others cannot", () => {
    expect(actionsFor(row(), "support")).toEqual(["start", "export", "reject"]);
    expect(actionsFor(row({ kind: "correction", status: "in_progress" }), "support")).toEqual(["done", "reject"]);
  });
  it("an already-erased person gets no approve, execute or export", () => {
    expect(actionsFor(row({ kind: "erasure", erased: true }), "super_admin")).toEqual(["start", "reject"]);
    expect(actionsFor(row({ erased: true }), "support")).toEqual(["start", "reject"]);
  });
  it("closed requests have no actions", () => {
    expect(actionsFor(row({ status: "done" }), "super_admin")).toEqual([]);
  });
});

describe("query parameters", () => {
  it("a bad filter or cursor is ignored", () => {
    expect(cleanFilter("x")).toBe("open");
    expect(cleanFilter("done")).toBe("done");
    expect(cleanId("1' or 1=1")).toBeNull();
    expect(cleanId("11111111-1111-4111-8111-111111111111")).not.toBeNull();
  });
});
