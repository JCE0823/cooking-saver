import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App } from "../src/App.jsx";
import * as api from "../src/api.js";

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  vi.spyOn(api, "listSharedRecipes").mockResolvedValue([]);
});

afterEach(() => {
  cleanup();
  delete window.google;
  vi.restoreAllMocks();
});

function installFakeGoogle() {
  window.google = {
    accounts: {
      id: {
        initialize: () => {},
        renderButton: (container) => {
          const button = document.createElement("button");
          button.textContent = "Continue with Google";
          container.append(button);
        }
      }
    }
  };
}

const normalUser = {
  id: 1,
  email: "user@example.com",
  displayName: "Normal User",
  pictureUrl: null,
  role: "user"
};

const ownerUser = {
  ...normalUser,
  id: 2,
  email: "owner@example.com",
  displayName: "Owner User",
  role: "owner"
};

describe("application shell", () => {
  it("restores an existing session", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });

    render(<App />);
    expect(screen.getByRole("status")).toHaveTextContent(/checking your session/i);
    expect(await screen.findByRole("navigation", { name: /main/i })).toBeVisible();
    expect(screen.getByText("Normal User")).toBeVisible();
    expect(screen.getByText(/role: user/i)).toBeVisible();
  });

  it("offers navigation to search and recipe management", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });

    render(<App />);
    await screen.findByRole("navigation", { name: /main/i });

    expect(screen.getByRole("link", { name: "Recipes" })).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: "My List" })).toHaveAttribute("href", "/recipes");
    expect(screen.queryByRole("link", { name: /shared recipes/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "AI revision drafts" })).not.toBeInTheDocument();
  });

  it("offers AI tools to owners inside the catalog", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: ownerUser });

    render(<App />);
    expect(await screen.findByRole("button", { name: "AI revision drafts" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Monthly feedback reports" })).toBeVisible();
    expect(screen.queryByRole("link", { name: /shared recipes/i })).not.toBeInTheDocument();
  });

  it("lets a regular user bookmark a catalog recipe and remove it from My List", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });
    vi.mocked(api.listSharedRecipes).mockResolvedValue([{ id: 1, name: "Pasta" }]);
    const save = vi.spyOn(api, "saveBookmark").mockResolvedValue();
    vi.spyOn(api, "listBookmarks").mockResolvedValue([{ id: 1, name: "Pasta" }]);
    const remove = vi.spyOn(api, "removeBookmark").mockResolvedValue();
    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: "Save to My List" }));
    expect(save).toHaveBeenCalledWith(1);
    await userEvent.click(screen.getByRole("link", { name: "My List" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove from My List" }));
    expect(remove).toHaveBeenCalledWith(1);
    expect(await screen.findByText(/no saved recipes yet/i)).toBeVisible();
  });

  it("returns to sign in when a live session expires", async () => {
    installFakeGoogle();
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });

    render(<App />);
    await screen.findByRole("navigation", { name: /main/i });
    window.dispatchEvent(new CustomEvent("cooking-saver:unauthorized"));

    expect(await screen.findByRole("heading", { name: /sign in to cooking saver/i })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(/session expired/i);
  });

  it("signs out through the server before showing sign in", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });
    const signOut = vi.spyOn(api, "signOut").mockResolvedValue(undefined);

    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: /sign out/i }));

    expect(signOut).toHaveBeenCalledOnce();
    expect(await screen.findByRole("heading", { name: /sign in to cooking saver/i })).toBeVisible();
  });

  it("shows an alert when sign out fails", async () => {
    vi.spyOn(api, "getPublicConfig").mockResolvedValue({ googleClientId: "client-123" });
    vi.spyOn(api, "getSession").mockResolvedValue({ user: normalUser });
    vi.spyOn(api, "signOut").mockRejectedValue(new Error("offline"));

    render(<App />);
    await userEvent.click(await screen.findByRole("button", { name: /sign out/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn’t sign you out right now/i);
    expect(screen.getByRole("navigation", { name: /main/i })).toBeVisible();
  });
});
