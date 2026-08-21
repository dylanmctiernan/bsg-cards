import * as migration_20260821_041912_initial from './20260821_041912_initial';

export const migrations = [
  {
    up: migration_20260821_041912_initial.up,
    down: migration_20260821_041912_initial.down,
    name: '20260821_041912_initial'
  },
];
