
const config = require("./config.json");

function assertConfig() {
  if (!config.secret || !Array.isArray(config.users)) {
    throw new Error("auth-service config is invalid");
  }
}

function validateToken(token) {
  assertConfig();
  return token === config.secret;
}

function getUserById(id) {
  assertConfig();
  const user = config.users.find((candidate) => candidate.id === id);

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    name: user.name,
    role: user.role,
    active: true
  };
}

function ping() {
  assertConfig();
  const user = getUserById("user-1");

  if (!validateToken(config.secret) || !user || user.active !== true) {
    throw new Error("auth-service health invariant failed");
  }

  return { status: "ok", service: "auth" };
}

module.exports = {
  validateToken,
  getUserById,
  ping
};
