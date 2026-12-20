
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";

const apiMocks = vi.hoisted(() => ({
  token: null,
  addWatchlistMovie: vi.fn(),
  decodeJwtPayload: vi.fn(),
  deleteWatchlistMovie: vi.fn(),
  getToken: vi.fn(),
  getUserWatchlist: vi.fn(),
  loginAccount: vi.fn(),
  registerAccount: vi.fn(),
  setToken: vi.fn(),
  updateWatchlistMovie: vi.fn(),
}));

vi.mock("../../api.js", () => ({
  addWatchlistMovie: apiMocks.addWatchlistMovie,
  decodeJwtPayload: apiMocks.decodeJwtPayload,
  deleteWatchlistMovie: apiMocks.deleteWatchlistMovie,
  getToken: apiMocks.getToken,
  getUserWatchlist: apiMocks.getUserWatchlist,
  loginAccount: apiMocks.loginAccount,
  registerAccount: apiMocks.registerAccount,
  setToken: apiMocks.setToken,
  updateWatchlistMovie: apiMocks.updateWatchlistMovie,
}));

import App from "../../App.jsx";

// Helper function to render App with React Router
function renderWithRouter(initialRoute = "/login") {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <App />
    </MemoryRouter>
  );
}

describe("App.jsx (unit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Reset mocked token storage
    apiMocks.token = null;

    apiMocks.getToken.mockImplementation(() => apiMocks.token);

    apiMocks.setToken.mockImplementation((token) => {
      apiMocks.token = token;
    });

    apiMocks.decodeJwtPayload.mockReturnValue(null);
  });

  it("shows login form when unauthenticated and logs in to load movies", async () => {
    const user = userEvent.setup();

    apiMocks.loginAccount.mockResolvedValue({
      token: "fake.jwt.token",
    });

    apiMocks.decodeJwtPayload.mockReturnValue({
      id: 5,
      username: "kid_user",
      role: "child",
    });

    apiMocks.getUserWatchlist.mockResolvedValue([
      {
        id: 1,
        title: "Coco",
        genre: "Family",
        watched: false,
      },
    ]);

    renderWithRouter("/login");

    const usernameInput = screen.getByPlaceholderText("Username");
    const authForm = usernameInput.closest("form");

    await user.type(usernameInput, "kid_user");

    await user.type(
      screen.getByPlaceholderText("Minimum 6 characters"),
      "secret123"
    );

    await user.click(
      within(authForm).getByRole("button", { name: "Login" })
    );

    await waitFor(() => {
      expect(screen.getByText("Coco")).toBeTruthy();
    });

    expect(apiMocks.setToken).toHaveBeenCalledWith("fake.jwt.token");

    expect(apiMocks.getUserWatchlist).toHaveBeenCalledWith("5");

    expect(screen.getByLabelText(/User ID:/i)).toHaveProperty(
      "disabled",
      true
    );
  });

  it("adds a movie and updates the rendered list", async () => {
    const user = userEvent.setup();

    apiMocks.token = "valid.token";

    apiMocks.decodeJwtPayload.mockReturnValue({
      id: 1,
      username: "parent_user",
      role: "parent",
    });

    apiMocks.getUserWatchlist.mockResolvedValue([]);

    apiMocks.addWatchlistMovie.mockResolvedValue({
      id: 99,
      title: "Wall-E",
      genre: "Sci-Fi",
      watched: false,
    });

    renderWithRouter("/watchlist");

    await user.type(
      screen.getByPlaceholderText("Movie title"),
      "Wall-E"
    );

    await user.type(
      screen.getByPlaceholderText("Genre"),
      "Sci-Fi"
    );

    await user.click(
      screen.getByRole("button", { name: "Add" })
    );

    await waitFor(() => {
      expect(screen.getByText("Wall-E")).toBeTruthy();
    });

    expect(apiMocks.addWatchlistMovie).toHaveBeenCalledWith("1", {
      title: "Wall-E",
      genre: "Sci-Fi",
    });
  });

  it("renders error alert when login fails", async () => {
    const user = userEvent.setup();

    apiMocks.loginAccount.mockRejectedValue(
      new Error("Invalid credentials.")
    );

    renderWithRouter("/login");

    const usernameInput = screen.getByPlaceholderText("Username");
    const authForm = usernameInput.closest("form");

    await user.type(usernameInput, "nobody");

    await user.type(
      screen.getByPlaceholderText("Minimum 6 characters"),
      "wrongpass"
    );

    await user.click(
      within(authForm).getByRole("button", { name: "Login" })
    );

    await waitFor(() => {
      expect(screen.getByText("Invalid credentials.")).toBeTruthy();
    });
  });
});


