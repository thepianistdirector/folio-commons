import { expect, it } from "vitest";
import { sample } from "../src/model.js";
import { issue, workspace } from "../src/review.js";
import { assistant, briefingAPI, execute, localReview } from "../src/operations.js";

const source = issue(workspace(sample()), [0, 1], "Editor").editions[0]!.copy;

it("finds the first whole rent that changes the leader without mutating input", () => {
  const result = localReview(source);
  expect(result).toMatchObject({ leader: "A", stress: { index: 0, tie: 13, rent: 14, next: "B" } });
  expect(source.rows[0]!.rent).toBe(12);
  const loss = structuredClone(source);
  loss.rows[1]!.income = 0;
  expect(localReview(loss).stress).toBeNull();
});

it("gives a provider only the public copy and validates the returned proposal", async () => {
  const reply = await assistant(source, async input => {
    expect(input).toEqual(source);
    input.rows[0]!.rent = 18;
    return { rents: [18, 10], title: "Check incentives" };
  });
  expect(reply.items).toHaveLength(2);
  expect(source.rows[0]!.rent).toBe(12);
  await expect(assistant(source, async () => ({ rents: [14, 10], approve: true }))).rejects.toThrow();
});

it("requires authority to propose and never exposes a decision or private fields", async () => {
  const call = { operation: "propose", rents: [18, 10] };
  expect(() => execute(source, call, "read")).toThrow(/permission/i);
  expect(() => execute(source, { operation: "approve" }, "propose")).toThrow();
  const original = JSON.stringify(source);
  const request = (body: unknown) => new Request("https://example.invalid/briefing", {
    method: "POST", body: JSON.stringify(body),
  });
  expect((await briefingAPI(source, "read")(request(call))).status).toBe(403);
  const response = await briefingAPI(source, "propose")(request(call));
  expect(await response.json()).toEqual(execute(source, call, "propose"));
  expect((await briefingAPI(source, "propose")(request({ ...call, actor: "admin" }))).status).toBe(400);
  expect(JSON.stringify(source)).toBe(original);
});

it("exports a portable, alias-only report with visible loss notes", () => {
  const files = execute(source, { operation: "export" }, "read") as Record<string, string>;
  expect(JSON.parse(files["reader.json"]!)).toEqual(source);
  expect(files["sheet.csv"]).toContain("A,12,25,13");
  expect(files["memo.md"]).toContain("A");
  expect(files["slides.md"]).toContain("B");
  expect(files["losses.md"]).toContain("formulas");
  expect(JSON.stringify(files)).not.toMatch(/East|West|South|Editor/);
});

it("makes a CSV self-contained across unit changes and editions", () => {
  const csv = (copy: typeof source) => (execute(copy, { operation: "export" }, "read") as Record<string,string>)["sheet.csv"]!;
  const a = csv(source);
  expect(a).toContain("Rent (thousands/month)");
  expect(a).toContain(source.edition);
  expect(csv({ ...source, units: "units/month" })).toContain("Margin (units/month)");
  expect(csv({ ...source, units: "units/month" })).not.toBe(a);
});

it("limits encoded request bytes and rejects damaged UTF-8", async () => {
  const post = (body: Uint8Array<ArrayBuffer>) => briefingAPI(source, "read")(
    new Request("https://example.invalid", { method: "POST", body }));
  const bytes = new TextEncoder().encode(JSON.stringify({ operation: "read", note: "é".repeat(5000) }));
  expect((await post(bytes)).status).toBe(413);
  const title = new TextEncoder().encode('{"operation":"propose","rents":[14,10],"title":"!"}');
  title[title.indexOf(33)] = 255;
  expect((await post(title)).status).toBe(400);
});
