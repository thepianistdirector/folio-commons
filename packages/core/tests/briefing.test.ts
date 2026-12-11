import { describe, expect, it } from "vitest";
import { start, correct, decide, inspect, reopen, save } from "../../../examples/briefing/model.js";

describe("Harbor clinic briefing", () => {
  it("follows one edit into the paragraph, slide and history", () => {
    const old = start();
    const next = correct(old, 14);
    expect(inspect(old).text).toContain("12");
    expect(inspect(next)).toMatchObject({ visits: 14, chart: 14, title: "Visits", conflict: true });
    expect(inspect(next).text).toContain("14 [unsupported format]");
    expect(inspect(next).source).toBe("rounds!B2");
    expect(inspect(next).trace.memoRefs).toHaveLength(1);
    expect(inspect(next).trace.slideChartSeries).toHaveLength(1);
    expect(next.history[0]?.actor.id).toBe("Nora");
    expect(reopen(save(next))).toEqual(next);
  });

  it.each([true, false])("recovers the disputed cell explicitly, accept = %s", accept => {
    const edited = correct(start(), 14);
    const titled = decide(edited, 0, true);
    expect(() => decide(titled, 1, true)).toThrow(/conflict/i);
    expect(() => decide(titled, 1, true, 13)).toThrow(/conflict/i);
    const end = decide(titled, 1, accept, 14);
    expect(inspect(end)).toMatchObject({ title: "East pier visits", visits: accept ? 18 : 14 });
    expect(end.revision).toBe(accept ? 3 : 2);
    expect(end.decisions.map(d => d.reviewedBy)).toEqual(["Sam", "Sam"]);
    expect(inspect(titled).visits).toBe(14);
    expect(() => decide(end, 0, false)).toThrow();
    const copy = reopen(save(end));
    expect(copy).toEqual(end);
    expect(save(copy)).toBe(save(end));
    expect(inspect(copy).format).toBe('0 "visits"');
    expect(inspect(copy).chart).toBe(inspect(copy).visits);
  });

  it("keeps refusals and later edits in order even when the revision stays put", () => {
    const doc = correct(decide(decide(start(), 1, false), 0, false), 0);
    expect(reopen(save(doc))).toEqual(doc);
    expect(inspect(doc).chart).toBe(0);
    for (const n of [-1, 1.5, Infinity, 10000]) expect(() => correct(doc, n)).toThrow();
  });

  it("refuses unsupported files, altered snapshots, stale history and silent field loss", () => {
    const doc = decide(correct(start(), 14), 0, true);
    const bytes = save(doc);
    for (const bad of [
      bytes.slice(0, -2), bytes.replace("1.0", "2.0"), bytes.replace("B2", "B9"),
      bytes.replace("Sam", "Other"), bytes.replace("14", "17"),
      JSON.stringify({ ...doc, extra: 1 }), JSON.stringify({ ...doc, history: [] }),
    ]) expect(() => reopen(bad)).toThrow();
    expect(save(doc)).toEqual(bytes);
  });
});
