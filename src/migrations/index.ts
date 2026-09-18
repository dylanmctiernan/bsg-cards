import * as migration_20260821_041912_initial from './20260821_041912_initial';
import * as migration_20260915_233920_add_media_prefix from './20260915_233920_add_media_prefix';
import * as migration_20260918_195221_payload_3_90_reset_password from './20260918_195221_payload_3_90_reset_password';
import * as migration_20260918_202402_add_user_roles from './20260918_202402_add_user_roles';

export const migrations = [
  {
    up: migration_20260821_041912_initial.up,
    down: migration_20260821_041912_initial.down,
    name: '20260821_041912_initial',
  },
  {
    up: migration_20260915_233920_add_media_prefix.up,
    down: migration_20260915_233920_add_media_prefix.down,
    name: '20260915_233920_add_media_prefix',
  },
  {
    up: migration_20260918_195221_payload_3_90_reset_password.up,
    down: migration_20260918_195221_payload_3_90_reset_password.down,
    name: '20260918_195221_payload_3_90_reset_password',
  },
  {
    up: migration_20260918_202402_add_user_roles.up,
    down: migration_20260918_202402_add_user_roles.down,
    name: '20260918_202402_add_user_roles'
  },
];
