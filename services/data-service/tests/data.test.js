function loadService() {
  jest.resetModules();
  return require("../index");
}

describe("data-service fetchRecords", () => {
  test("returns the requested number of records", () => {
    const { fetchRecords } = loadService();

    expect(fetchRecords(2)).toHaveLength(2);
  });

  test("falls back to the default limit when limit is invalid", () => {
    const { fetchRecords } = loadService();

    expect(fetchRecords(0)).toHaveLength(3);
  });
});

describe("data-service processData", () => {
  test("filters inactive records", () => {
    const { processData } = loadService();
    const records = [
      { id: "a", active: true },
      { id: "b", active: false }
    ];

    expect(processData(records)).toEqual([{ id: "a", active: true }]);
  });

  test("returns an empty array when no records are active", () => {
    const { processData } = loadService();

    expect(processData([{ id: "b", active: false }])).toEqual([]);
  });
});

describe("data-service ping", () => {
  test("returns a data health payload", () => {
    const { ping } = loadService();

    expect(ping()).toEqual({ status: "ok", service: "data" });
  });

  test("reports only active records during health checks", () => {
    const { fetchRecords, processData } = loadService();

    expect(processData(fetchRecords(3)).every((record) => record.active === true)).toBe(true);
  });
});

describe("data-service dependency wiring", () => {
  test("should not fail if config dependency wiring is required", () => {
    const { fetchRecords, ping } = loadService();

    expect(() => fetchRecords(1)).not.toThrow();
    expect(ping()).toEqual({ status: "ok", service: "data" });
  });
});
