import { describe, it } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { authenticate } from "../middleware/authenticate.js";
import { authorizeRead, authorizeModification } from "../middleware/authorize.js";

function createMockReq({ headers = {}, params = {}, user = undefined } = {}) {
  return {
    headers,
    params,
    user,
  };
}

function createMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe("authenticate middleware (unit)", () => {
  it("returns 401 when Authorization header is missing", () => {
    const req = createMockReq();
    const res = createMockRes();
    let nextCalled = false;

    authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { error: "No token provided." });
  });

  it("returns 401 when token is invalid or expired", () => {
    const req = createMockReq({
      headers: { authorization: "Bearer not-a-valid-token" },
    });
    const res = createMockRes();
    let nextCalled = false;

    authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 401);
    assert.deepEqual(res.body, { error: "Invalid or expired token." });
  });    

  it("attaches decoded req.user and calls next() for a valid JWT", () => {
    const secret = process.env.JWT_SECRET || "dev-secret-key";
    const payload = { id: 7, username: "parent_user", role: "parent" };
    const token = jwt.sign(payload, secret, { expiresIn: "1h" });

    const req = createMockReq({
      headers: { authorization: `Bearer ${token}` },
    });
    const res = createMockRes();
    let nextCalled = false;

    authenticate(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.id, 7);
    assert.equal(req.user.username, "parent_user");
    assert.equal(req.user.role, "parent");
  });
});

describe("authorize middleware (unit)", () => {
  it("denies access with 403 when req.user is missing", () => {
    const req = createMockReq({ params: { userId: "1" } });
    const res = createMockRes();
    let nextCalled = false;

    authorize(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: "Access denied" });
  });

  it("denies access with 403 when req.user has no id (getAuthenticatedUserId returns undefined)", () => {
    const req = createMockReq({
      user: { username: "kid", role: "child" },
      params: { userId: "5" },
    });
    const res = createMockRes();
    let nextCalled = false;

    authorize(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: "Access denied" });
  });

  it("allows a parent to access another user's watchlist", () => {
    const req = createMockReq({
      user: { id: 1, username: "dad", role: "parent" },
      params: { userId: "2" },
    });
    const res = createMockRes();
    let nextCalled = false;

    authorize(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, null);
  });

  it("allows a child to access their own userId (including numeric id vs string param)", () => {
    const req = createMockReq({
      user: { id: 5, username: "kid", role: "child" },
      params: { userId: "5" },
    });
    const res = createMockRes();
    let nextCalled = false;

    authorize(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body, null);
  });

  it("blocks a child with 403 when accessing another userId", () => {
    const req = createMockReq({
      user: { id: 5, username: "kid", role: "child" },
      params: { userId: "9" },
    });
    const res = createMockRes();
    let nextCalled = false;

    authorize(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(res.statusCode, 403);
    assert.deepEqual(res.body, { error: "Access denied" });
  });
});


