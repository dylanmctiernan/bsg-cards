import * as migration_20260821_041912_initial from './20260821_041912_initial';
import * as migration_20260915_233920_add_media_prefix from './20260915_233920_add_media_prefix';

export const migrations = [
  {
    up: migration_20260821_041912_initial.up,
    down: migration_20260821_041912_initial.down,
    name: '20260821_041912_initial',
  },
  {
    up: migration_20260915_233920_add_media_prefix.up,
    down: migration_20260915_233920_add_media_prefix.down,
    name: '20260915_233920_add_media_prefix'
  },
];
