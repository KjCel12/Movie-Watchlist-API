import { describe, it, expect, vi, beforeEach } from "vitest";
import * as api from "../../api.js";

const BASE_URL = "http://localhost:3000";

function makeJwt(payload) {
  const part = btoa(JSON.stringify(payload))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
  return `header.${part}.sig`;
}

function mockFetch(data, ok = true) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok,
    json: async () => data,
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("api.js", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it("getToken & setToken store, read, and clear the token", () => {
    expect(api.getToken()).toBeNull();

    api.setToken("tok-1");
    expect(api.getToken()).toBe("tok-1");

    api.setToken(null);
    expect(api.getToken()).toBeNull();
  });

  it("decodeJwtPayload reads valid tokens and rejects bad ones", () => {
    const token = makeJwt({ id: 7, role: "parent" });
    expect(api.decodeJwtPayload(token)).toEqual({ id: 7, role: "parent" });
    expect(api.decodeJwtPayload("bad-token")).toBeNull();
  });

  it("registerAccount posts registration data", async () => {
    const fetchMock = mockFetch({ id: 10 });
    const body = { username: "kid", password: "secret123" };

    await expect(api.registerAccount(body)).resolves.toEqual({ id: 10 });
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Content-Type": "application/json" },
    });
  });

  it("loginAccount posts credentials", async () => {
    const fetchMock = mockFetch({ token: "jwt-1" });
    const creds = { username: "parent", password: "secret123" };

    await expect(api.loginAccount(creds)).resolves.toEqual({ token: "jwt-1" });
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      body: JSON.stringify(creds),
      headers: { "Content-Type": "application/json" },
    });
  });

  it("getUserWatchlist fetches movies with auth header", async () => {
    api.setToken("jwt-1");
    const fetchMock = mockFetch([{ id: 1, title: "Coco" }]);

    await expect(api.getUserWatchlist(5)).resolves.toEqual([{ id: 1, title: "Coco" }]);
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/watchlist/5`, {
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer jwt-1",
      },
    });
  });

  it("addWatchlistMovie sends POST with movie data", async () => {
    api.setToken("jwt-1");
    const fetchMock = mockFetch({ id: 99 });
    const movie = { title: "Wall-E", genre: "Sci-Fi" };

    await api.addWatchlistMovie(1, movie);
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/watchlist/1/movies`, {
      method: "POST",
      body: JSON.stringify(movie),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer jwt-1",
      },
    });
  });

  it("updateWatchlistMovie sends PUT with updated data", async () => {
    api.setToken("jwt-1");
    const fetchMock = mockFetch({ id: 99, watched: true });

    await api.updateWatchlistMovie(1, 99, { watched: true });
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/watchlist/1/movies/99`, {
      method: "PUT",
      body: JSON.stringify({ watched: true }),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer jwt-1",
      },
    });
  });

  it("deleteWatchlistMovie sends DELETE", async () => {
    api.setToken("jwt-1");
    const fetchMock = mockFetch({ deleted: true });

    await api.deleteWatchlistMovie(1, 99);
    expect(fetchMock).toHaveBeenCalledWith(`${BASE_URL}/api/watchlist/1/movies/99`, {
      method: "DELETE",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer jwt-1",
      },
    });
  });

  it("throws server error messages on failed requests", async () => {
    mockFetch({ error: "Access denied" }, false);
    await expect(api.getUserWatchlist(1)).rejects.toThrow("Access denied");

    mockFetch({ message: "Already exists" }, false);
    await expect(api.registerAccount({})).rejects.toThrow("Already exists");

    mockFetch({}, false);
    await expect(api.loginAccount({})).rejects.toThrow("Request failed.");
  });
});
