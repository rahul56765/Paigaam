'use strict';

const path = require('node:path');
const { spawnSync } = require('node:child_process');

const preload = path.resolve(__dirname, '../tests/fixtures/customer-contact.cjs');
const args = (process.env.NODE_OPTIONS || '').trim();
const result = spawnSync('npm', ['run', 'test:suite'], {
  stdio: 'inherit',
  env: { ...process.env, PAIGAAM_THUMBNAILS: '0', NODE_OPTIONS: `${args} --require="${preload}"`.trim() },
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
