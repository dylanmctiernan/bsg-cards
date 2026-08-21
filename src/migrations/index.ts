import * as migration_20260818_045226_initial from './20260818_045226_initial';

export const migrations = [
  {
    up: migration_20260818_045226_initial.up,
    down: migration_20260818_045226_initial.down,
    name: '20260818_045226_initial'
  },
];
