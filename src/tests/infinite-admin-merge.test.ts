import { describe, expect, it } from "vitest";
import { mergeUniqueById } from "@/lib/infinite-admin-merge";

describe("mergeUniqueById", () => {
  const idOf = (item: { id: string }) => item.id;

  it("returns previous when incoming is empty", () => {
    const previous = [{ id: "a" }];
    expect(mergeUniqueById(previous, [], idOf)).toBe(previous);
  });

  it("appends only new ids", () => {
    const merged = mergeUniqueById(
      [{ id: "a" }, { id: "b" }],
      [{ id: "b" }, { id: "c" }],
      idOf,
    );
    expect(merged.map((item) => item.id)).toEqual(["a", "b", "c"]);
  });

  it("preserves first occurrence order", () => {
    const merged = mergeUniqueById([], [{ id: "2" }, { id: "1" }], idOf);
    expect(merged.map((item) => item.id)).toEqual(["2", "1"]);
  });
});