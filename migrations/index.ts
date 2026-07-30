import * as migration_20260730_190600_initial_payload from './20260730_190600_initial_payload';

export const migrations = [
  {
    up: migration_20260730_190600_initial_payload.up,
    down: migration_20260730_190600_initial_payload.down,
    name: '20260730_190600_initial_payload'
  },
];
