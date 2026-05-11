const { getUserById, ping, validateToken } = require("../index");
const config = require("../config.json");

describe("auth-service validateToken", () => {
  test("accepts the configured secret", () => {
    expect(validateToken(config.secret)).toBe(true);
  });

  test("rejects invalid tokens", () => {
    expect(validateToken("wrong-token")).toBe(false);
  });
});

describe("auth-service getUserById", () => {
  test("returns a known user by id", () => {
    expect(getUserById("user-1")).toMatchObject({
      id: "user-1",
      name: "Ada Lovelace",
      role: "admin",
      active: true
    });
  });

  test("returns null for unknown users", () => {
    expect(getUserById("missing-user")).toBeNull();
  });
});

describe("auth-service ping", () => {
  test("returns an auth health payload", () => {
    expect(ping()).toEqual({ status: "ok", service: "auth" });
  });

  test("keeps the configured token usable during health checks", () => {
    expect(validateToken(config.secret)).toBe(true);
  });
});

