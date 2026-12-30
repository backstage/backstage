const { createConfigForRole } = require('@backstage/cli-module-eslint/config/factory');

module.exports = createConfigForRole(__dirname, 'node-library');
