import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken"; // EDITED: Added missing JWT import.

import app from "../../app.js";
import { closeDatabase } from "../../utils/db.js";

describe("Movie Watchlist API Integration Tests", () => {
  let userId;
  let anotherUserId;
  let token;
  let anotherToken;
  let parentToken; // EDITED: Added parent token.
  let movieId;
  let parentMovieId; // EDITED: Added movie ID for parent tests.

  const username = `test_${randomUUID()}`;
  const anotherUsername = `test_${randomUUID()}`;
  const parentUsername = `parent_${randomUUID()}`; // EDITED

  // Create test users and obtain their tokens.
  beforeAll(async () => {
    const userResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Test User",
        username,
        password: "password123",
        role: "child",
      });

    // EDITED: Verify registration succeeded.
    expect(userResponse.status).toBe(201);
    userId = userResponse.body.user.id;

    const anotherUserResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Another User",
        username: anotherUsername,
        password: "password123",
        role: "child",
      });

    // EDITED: Verify second registration succeeded.
    expect(anotherUserResponse.status).toBe(201);
    anotherUserId = anotherUserResponse.body.user.id;

    // EDITED: Create parent test account.
    const parentResponse = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Parent User",
        username: parentUsername,
        password: "password123",
        role: "parent",
      });

    expect(parentResponse.status).toBe(201);

    const loginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        username,
        password: "password123",
      });

    // EDITED: Verify login succeeded.
    expect(loginResponse.status).toBe(200);
    expect(loginResponse.body).toHaveProperty("token");
    token = loginResponse.body.token;

    const anotherLoginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        username: anotherUsername,
        password: "password123",
      });

    // EDITED: Verify second login succeeded.
    expect(anotherLoginResponse.status).toBe(200);
    expect(anotherLoginResponse.body).toHaveProperty("token");
    anotherToken = anotherLoginResponse.body.token;

    // EDITED: Login parent account.
    const parentLoginResponse = await request(app)
      .post("/api/auth/login")
      .send({
        username: parentUsername,
        password: "password123",
      });

    expect(parentLoginResponse.status).toBe(200);
    expect(parentLoginResponse.body).toHaveProperty("token");
    parentToken = parentLoginResponse.body.token;
  });

  // Close the database connection after testing.
  afterAll(async () => {
    await closeDatabase();
  });

  // ==========================================
  // REGISTRATION AND LOGIN
  // ==========================================

  describe("POST /api/auth/register", () => {
    it("should register a new user", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          name: "New User",
          username: `new_${randomUUID()}`,
          password: "password123",
          role: "child",
        });

      expect(response.status).toBe(201);
      expect(response.body.message).toBe("User registered successfully");
      expect(response.body.user).toHaveProperty("id");
      expect(response.body.user).not.toHaveProperty("passwordHash");
    });

    it("should reject registration with missing information", async () => {
      const response = await request(app)
        .post("/api/auth/register")
        .send({
          username: "incomplete_user",
          password: "password123",
        });

      expect(response.status).toBe(400);
    });
  });

  describe("POST /api/auth/login", () => {
    it("should login and return a JWT token", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          username,
          password: "password123",
        });

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Login successful");
      expect(response.body).toHaveProperty("token");
    });

    it("should reject incorrect credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          username,
          password: "wrongpassword",
        });

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("Invalid credentials.");
    });

    it("should reject login with missing credentials", async () => {
      const response = await request(app)
        .post("/api/auth/login")
        .send({
          username,
        });

      expect(response.status).toBe(400);
    });
  });

  // ==========================================
  // AUTHENTICATION
  // ==========================================

  describe("Watchlist Authentication", () => {
    it("should reject requests with an incorrectly formatted Authorization header", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", "Basic invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("No token provided.");
    });

    it("should reject requests with an expired JWT", async () => {
      const expiredToken = jwt.sign(
        { id: userId, username, role: "child" },
        process.env.JWT_SECRET,
        { expiresIn: "-1h" }
      );

      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", `Bearer ${expiredToken}`);

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("Invalid or expired token.");
    });

    it("should reject requests with a token signed using the wrong secret", async () => {
      const invalidToken = jwt.sign(
        { id: userId, username, role: "child" },
        "wrong-secret"
      );

      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", `Bearer ${invalidToken}`);

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("Invalid or expired token.");
    });
  });

  // ==========================================
  // AUTHORIZATION
  // ==========================================

  describe("Watchlist Authorization", () => {
    it("should reject requests without a token", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${userId}`);

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("No token provided.");
    });

    it("should reject requests with an invalid token", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", "Bearer invalid-token");

      expect(response.status).toBe(401);
      expect(response.body.error).toBe("Invalid or expired token."); // EDITED
    });

    it("should reject access to another user's watchlist", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", `Bearer ${anotherToken}`);

      expect(response.status).toBe(403);
      expect(response.body.error).toBe("Access denied");
    });

    // EDITED: Parent should be able to access another user's watchlist.
    it("should allow a parent to access another user's watchlist", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${anotherUserId}`)
        .set("Authorization", `Bearer ${parentToken}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    // EDITED: Parent should be able to add a movie to another user's watchlist.
    it("should allow a parent to add a movie to another user's watchlist", async () => {
      const response = await request(app)
        .post(`/api/watchlist/${anotherUserId}/movies`)
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          title: "The Matrix",
          genre: "Sci-Fi",
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        title: "The Matrix",
        genre: "Sci-Fi",
        watched: false,
      });

      parentMovieId = response.body.id;
    });

    // EDITED: Parent should be able to update another user's movie.
    it("should allow a parent to update another user's movie", async () => {
      const response = await request(app)
        .put(`/api/watchlist/${anotherUserId}/movies/${parentMovieId}`)
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          title: "The Matrix",
          genre: "Sci-Fi",
          watched: true,
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: parentMovieId,
        title: "The Matrix",
        genre: "Sci-Fi",
        watched: true,
      });
    });

    // EDITED: Parent should be able to delete another user's movie.
    it("should allow a parent to delete another user's movie", async () => {
      const response = await request(app)
        .delete(`/api/watchlist/${anotherUserId}/movies/${parentMovieId}`)
        .set("Authorization", `Bearer ${parentToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Movie removed.");
    });
  });

  // ==========================================
  // WATCHLIST CRUD
  // ==========================================

  describe("GET /api/watchlist/:userId", () => {
    it("should retrieve the user's watchlist", async () => {
      const response = await request(app)
        .get(`/api/watchlist/${userId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    // EDITED: Parent token lets the request reach ID validation.
    it("should reject an invalid user ID", async () => {
      const response = await request(app)
        .get("/api/watchlist/abc")
        .set("Authorization", `Bearer ${parentToken}`);

      expect(response.status).toBe(400);
    });
  });

  describe("POST /api/watchlist/:userId/movies", () => {
    it("should add a movie to the watchlist", async () => {
      const response = await request(app)
        .post(`/api/watchlist/${userId}/movies`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Interstellar",
          genre: "Sci-Fi",
        });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        title: "Interstellar",
        genre: "Sci-Fi",
        watched: false,
      });

      movieId = response.body.id;
    });

    it("should reject a movie with missing information", async () => {
      const response = await request(app)
        .post(`/api/watchlist/${userId}/movies`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Inception",
        });

      expect(response.status).toBe(400);
    });

    it("should reject adding a movie to another user's watchlist", async () => {
      const response = await request(app)
        .post(`/api/watchlist/${userId}/movies`)
        .set("Authorization", `Bearer ${anotherToken}`)
        .send({
          title: "Inception",
          genre: "Sci-Fi",
        });

      expect(response.status).toBe(403);
    });

    // EDITED: Parent token lets the request reach ID validation.
    it("should reject an invalid user ID", async () => {
      const response = await request(app)
        .post("/api/watchlist/abc/movies")
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          title: "Inception",
          genre: "Sci-Fi",
        });

      expect(response.status).toBe(400);
    });
  });

  describe("PUT /api/watchlist/:userId/movies/:movieId", () => {
    it("should update a movie", async () => {
      const response = await request(app)
        .put(`/api/watchlist/${userId}/movies/${movieId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Interstellar",
          genre: "Sci-Fi",
          watched: true,
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: movieId,
        title: "Interstellar",
        genre: "Sci-Fi",
        watched: true,
      });
    });

    it("should reject an invalid watched value", async () => {
      const response = await request(app)
        .put(`/api/watchlist/${userId}/movies/${movieId}`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Interstellar",
          genre: "Sci-Fi",
          watched: "yes",
        });

      expect(response.status).toBe(400);
    });

    // EDITED: Parent token lets invalid userId reach validation.
    it("should reject an invalid user ID", async () => {
      const response = await request(app)
        .put(`/api/watchlist/abc/movies/${movieId}`)
        .set("Authorization", `Bearer ${parentToken}`)
        .send({
          title: "Interstellar",
          genre: "Sci-Fi",
          watched: true,
        });

      expect(response.status).toBe(400);
    });

    // EDITED: Test invalid movieId.
    it("should reject an invalid movie ID", async () => {
      const response = await request(app)
        .put(`/api/watchlist/${userId}/movies/abc`)
        .set("Authorization", `Bearer ${token}`)
        .send({
          title: "Interstellar",
          genre: "Sci-Fi",
          watched: true,
        });

      expect(response.status).toBe(400);
    });
  });

  describe("DELETE /api/watchlist/:userId/movies/:movieId", () => {
    it("should delete a movie", async () => {
      const response = await request(app)
        .delete(`/api/watchlist/${userId}/movies/${movieId}`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Movie removed.");
    });

    it("should return 404 when deleting a nonexistent movie", async () => {
      const response = await request(app)
        .delete(`/api/watchlist/${userId}/movies/999999999`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(404);
    });

    // EDITED: Parent token lets invalid userId reach validation.
    it("should reject an invalid user ID", async () => {
      const response = await request(app)
        .delete(`/api/watchlist/abc/movies/${movieId}`)
        .set("Authorization", `Bearer ${parentToken}`);

      expect(response.status).toBe(400);
    });

    // EDITED: Test invalid movieId.
    it("should reject an invalid movie ID", async () => {
      const response = await request(app)
        .delete(`/api/watchlist/${userId}/movies/abc`)
        .set("Authorization", `Bearer ${token}`);

      expect(response.status).toBe(400);
    });
  });
});