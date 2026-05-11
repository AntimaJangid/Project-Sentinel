const dataService = require("../index");

test("should not fail if logic bug is applied", async () => {
  expect.assertions(1);
  try {
    await dataService.ping();
    expect(true).toBe(true); // Ping should complete without throwing an error
  } catch (error) {
    expect(error).toBeUndefined(); // Ensure no error was thrown
  }
});
