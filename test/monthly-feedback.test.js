import { expect, it, vi } from "vitest";
import request from "supertest";
import { createApp } from "../server/app.js";
import { previousFeedbackMonth, runMonthlyFeedback, summarizeFeedback } from "../server/monthly-feedback.js";
import { createSessionAuthFixture } from "./session-auth-fixture.js";

it("uses Eastern calendar boundaries across New Year", () => {
  expect(previousFeedbackMonth(new Date("2027-01-01T04:59:59Z")))
    .toEqual({ month: "2026-11", start: "2026-11-01", end: "2026-12-01" });
  expect(previousFeedbackMonth(new Date("2027-01-01T05:00:00Z")))
    .toEqual({ month: "2026-12", start: "2026-12-01", end: "2027-01-01" });
});

it("counts distinct respondents per theme and sends only numbered comment text", async () => {
  const classify = vi.fn().mockResolvedValue({ themes: [
    { kind: "pro", label: "Easy steps", references: [1, 2, 3, 3] },
    { kind: "con", label: "Needed salt", references: [2] }
  ] });
  const comments = [
    { userId: 14, text: "Easy" },
    { userId: 14, text: "Easy, but needed salt" },
    { userId: 27, text: "Steps were simple" }
  ];
  expect(await summarizeFeedback("Pasta", comments, classify)).toEqual({
    recipe: "Pasta", commenters: 2,
    themes: [
      { kind: "pro", label: "Easy steps", count: 2 },
      { kind: "con", label: "Needed salt", count: 1 }
    ]
  });
  expect(classify.mock.calls[0][1]).toEqual(
    comments.map(({ text }, index) => ({ reference: index + 1, text }))
  );
  classify.mockResolvedValueOnce({ themes: [{ kind: "pro", label: "Unsupported", references: [9] }] });
  await expect(summarizeFeedback("Pasta", comments, classify)).rejects.toThrow("unknown comment reference");
});

it("writes one leased monthly snapshot and skips a month already claimed", async () => {
  const query = vi.fn()
    .mockResolvedValueOnce({ rowCount: 1 })
    .mockResolvedValueOnce({ rows: [
      { id: 1, name: "Pasta", user_id: 14, comment: "Easy" },
      { id: 2, name: "Soup", user_id: null, comment: null }
    ] })
    .mockResolvedValueOnce({ rowCount: 1 })
    .mockResolvedValueOnce({ rowCount: 0 });
  const classify = vi.fn().mockResolvedValue({ themes: [{ kind: "pro", label: "Easy", references: [1] }] });
  const now = new Date("2026-12-11T12:00:00Z");
  await runMonthlyFeedback({ query }, classify, now);
  await runMonthlyFeedback({ query }, classify, now);
  expect(classify).toHaveBeenCalledTimes(1);
  expect(query.mock.calls[1][1]).toEqual(["2026-11-01", "2026-12-01"]);
  expect(JSON.parse(query.mock.calls[2][1][2])).toEqual([
    { recipe: "Pasta", commenters: 1, themes: [{ kind: "pro", label: "Easy", count: 1 }] },
    { recipe: "Soup", commenters: 0, themes: [] }
  ]);
});

it("only gives the owner access to monthly reports", async () => {
  const { authRepository, cookie, user } = createSessionAuthFixture();
  const query = vi.fn().mockResolvedValue({ rows: [] });
  const options = { authRepository, feedbackPool: { query }, monthlyFeedbackConfigured: true };
  await request(createApp(options)).get("/api/monthly-feedback").expect(401);
  await request(createApp(options)).get("/api/monthly-feedback").set("Cookie", cookie).expect(403);
  expect(query).not.toHaveBeenCalled();
  await request(createApp({ ...options, ownerEmail: user.email }))
    .get("/api/monthly-feedback").set("Cookie", cookie).expect(200, { configured: true, reports: [] });
});
