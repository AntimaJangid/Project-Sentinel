const config = require("./config.json");

function assertConfig() {
  if (!Array.isArray(config.records) || config.defaultLimit < 1) {
    throw new Error("data-service config is invalid");
  }
}

function fetchRecords(limit) {
  assertConfig();
  const safeLimit = Number.isInteger(limit) && limit > 0 ? limit : config.defaultLimit;
  return config.records.slice(0, safeLimit);
}

function processData(records) {
  assertConfig();
  return records.filter((record) => record.active === true);
}

function ping() {
  assertConfig();
  const records = fetchRecords(config.defaultLimit);
  const processedRecords = processData(records);

  if (processedRecords.length === 0 || processedRecords.some((record) => record.active !== true)) {
    throw new Error("data-service health invariant failed");
  }

  return { status: "ok", service: "data" };
}

module.exports = {
  fetchRecords,
  processData,
  ping
};
