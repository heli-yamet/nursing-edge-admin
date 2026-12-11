import { describe, expect, it } from "vitest";
import {
  learnerDirectoryLabel,
  matchesDirectoryFilter,
  type AdminLearnerDirectoryRow,
} from "@/lib/admin-learner-directory";

function row(
  partial: Partial<AdminLearnerDirectoryRow> = {},
): AdminLearnerDirectoryRow {
  return {
    learner_id: "learner-1",
    entitlement_id: null,
    email: "ada@example.com",
    first_name: "Ada",
    status: "Purchased",
    created_at: "2026-01-01T00:00:00.000Z",
    profile_available: true,
    request_context: null,
    ...partial,
  };
}

describe("learnerDirectoryLabel", () => {
  it("joins name and email when first name is present", () => {
    expect(learnerDirectoryLabel(row())).toBe("Ada · ada@example.com");
  });

  it("uses email only when first name is blank", () => {
    expect(learnerDirectoryLabel(row({ first_name: "   " }))).toBe(
      "ada@example.com",
    );
  });
});

describe("matchesDirectoryFilter", () => {
  it("matches empty query for every row", () => {
    expect(matchesDirectoryFilter(row(), "")).toBe(true);
    expect(matchesDirectoryFilter(row(), "   ")).toBe(true);
  });

  it("matches email case-insensitively", () => {
    expect(matchesDirectoryFilter(row(), "ADA@EXAMPLE")).toBe(true);
    expect(matchesDirectoryFilter(row(), "nomatch")).toBe(false);
  });

  it("matches first name case-insensitively", () => {
    expect(matchesDirectoryFilter(row(), "ada")).toBe(true);
    expect(matchesDirectoryFilter(row({ first_name: "Lovelace" }), "love")).toBe(
      true,
    );
  });
});