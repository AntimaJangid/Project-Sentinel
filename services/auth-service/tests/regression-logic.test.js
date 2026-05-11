describe('Ping method should not fail', () => {
  it('should not throw if logic bug is applied', async () => {
    const service = require('../index.js');
    await service.ping();
  });
});
