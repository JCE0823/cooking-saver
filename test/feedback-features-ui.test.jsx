import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SharedRecipesPage } from "../src/pages/SharedRecipesPage.jsx";
import * as api from "../src/api.js";

const recipe = {
  id: 1, name: "Pasta", prepMinutes: 5, cookMinutes: 10, servings: 2,
  source: "manual", scope: "shared", instructions: ["Boil pasta."],
  ingredients: [{ name: "Pasta", quantity: "200 g" }]
};

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it("saves a rating and comment and displays the updated summary", async () => {
  vi.spyOn(api, "listSharedRecipes").mockResolvedValue([recipe]);
  vi.spyOn(api, "getFeedback").mockResolvedValue({ average: null, count: 0, mine: null, comments: [] });
  const save = vi.spyOn(api, "saveFeedback").mockResolvedValue({
    average: 4, count: 1, mine: { rating: 4, comment: "Easy" },
    comments: [{ author: "Cook", text: "Easy", updatedAt: "2026-12-01" }]
  });
  render(<SharedRecipesPage />);
  await userEvent.click(await screen.findByRole("button", { name: "Feedback" }));
  await userEvent.selectOptions(await screen.findByLabelText("Stars"), "4");
  await userEvent.type(screen.getByLabelText("Comment (optional)"), "Easy");
  await userEvent.click(screen.getByRole("button", { name: "Save review" }));
  expect(save).toHaveBeenCalledWith(1, { rating: 4, comment: "Easy" });
  expect(await screen.findByText("4.0 out of 5 · 1 rating")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Monthly feedback reports" })).not.toBeInTheDocument();
});

it("lets the owner publish a revision and open the monthly theme counts", async () => {
  vi.spyOn(api, "listSharedRecipes").mockResolvedValue([recipe]);
  vi.spyOn(api, "listRevisions")
    .mockResolvedValueOnce({ configured: true, jobs: [{
      id: 3, name: "Pasta", status: "ready", explanation: "Clarified seasoning.",
      original: recipe, proposal: { ...recipe, name: "Better Pasta" }
    }] })
    .mockResolvedValue({ configured: true, jobs: [] });
  const action = vi.spyOn(api, "actOnRevision").mockResolvedValue();
  vi.spyOn(api, "listMonthlyFeedback").mockResolvedValue({ configured: true, reports: [{
    month: "2026-11", status: "ready", recipes: [{
      recipe: "Pasta", commenters: 2, themes: [{ kind: "con", label: "Needed salt", count: 2 }]
    }]
  }] });
  render(<SharedRecipesPage canManage />);
  await userEvent.click(screen.getByRole("button", { name: "AI revision drafts" }));
  expect(await screen.findByText("Clarified seasoning.")).toBeVisible();
  await userEvent.click(screen.getByRole("button", { name: "Publish revision" }));
  expect(action).toHaveBeenCalledWith(3, "publish");
  await userEvent.click(screen.getByRole("button", { name: "Monthly feedback reports" }));
  await userEvent.click(await screen.findByText("2026-11 · Ready"));
  expect(screen.getByText("Needed salt · 2 users")).toBeVisible();
});
