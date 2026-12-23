---
applyTo: "**/db/**,**/backup/**,**/version.php,**/classes/privacy/**"
---
# Schema, upgrade, backup and privacy review rules for mod_mootimeter

- `install.xml` and `upgrade.php` must describe the same schema; upgrade steps are idempotent (`field_exists`,
  `index_exists`), end with `upgrade_mod_savepoint()` (subplugins: `upgrade_plugin_savepoint()`), and the version in
  `version.php` is the newest savepoint and above the version on `master`.
- Large tables on a Galera cluster: flag DDL on answer tables, missing indexes for the main access path (e.g.
  `instance, sortorder`), single column indexes no query uses, and data migrations without chunking.
- Unique indexes on answer tables need code that handles concurrent inserts (lock or catch and retry), and an upgrade
  that removes existing duplicates first.
- New caches in `db/caches.php`: application caches shared by all web servers, `ttl` for keys that are replaced
  instead of deleted, a `cachedef_*` string.
- Backup: every table of the tool, user data only with `userinfo`, `annotate_ids('user', ...)` for every user column,
  file areas annotated. Restore: mapping names equal the path element names, `restorefiles` for page file areas,
  rows of unmapped users are skipped, submission state settings are not restored.
- Privacy: export, delete for user/users/context for every table holding user ids, also on hidden pages; recalculated
  aggregates (votes) after deletions.
