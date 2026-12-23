# mod_mootimeter – Copilot instructions

Moodle activity (Moodle 5.3+, PHP 8.2+) for live classroom polling. Subplugins `mootimetertool_*` in `tools/`
(info, poll, quiz, wordcloud, qanda, ranking, scale). Server: REST endpoints with the Moodle routing API
(`classes/route/api`, scopes, RFC 9457 problems). Client: React + TypeScript ESM in `js/esm/src`, built to
`js/esm/build` with `grunt esm`. Up to ~30 clients poll one page every second; production is a large Galera cluster.

## How to review

- Report only concrete, verifiable problems with a short reason and, if possible, a fix. Rate each finding:
  **blocker** (data loss, security, broken upgrade/restore), **major** (wrong behaviour, race, performance at scale),
  **minor** (maintainability, UX, a11y).
- Do not report what CI already checks: phpcs/phpdoc (moodle-plugin-ci), eslint, stale build files, PHPUnit/Behat
  failures. No generic advice ("add more tests", "consider error handling") without a concrete case in the diff.
- Write the comments in German, code identifiers in English.
- Check the diff against the rules below and the path specific files in `.github/instructions/`.

## Moodle and mootimeter rules that reviews must enforce

1. Every change to `db/install.xml` needs an upgrade step in `db/upgrade.php` and a version bump above the version on
   `master`; new capabilities, caches, routes or strings need a version bump.
2. Backup/restore and privacy cover every new table and file area; course reset deletes data independent of the
   visibility for and capabilities of the user running it.
3. Access: routes start with `access::for_cm/for_page/for_tool_page`, writes call `api_util::require_sesskey()` and
   declare scopes; moderator actions call `require_moderator()`. Participants must not learn solutions, correctness or
   other participants' data before the results are published (`can_view_results()`), neither from values, ids,
   ordering, timing nor the activity completion. Separate groups (`access::filter_visible()`) and guests (shared account,
   no answers) apply to every list and result.
4. Concurrency: a check followed by a write (limits, "one answer per user", deletes of referenced rows) needs
   `helper::with_lock()`; multi-row changes run in `helper->transaction()` so revisions are published after the commit.
5. Caching: answer caches are keyed by the answer revision (`get_answers_cache_key()`); settings are read with
   `helper::get_tool_config()` (request cache); no queries inside loops over pages/options/users; storing an unchanged
   value must not bump revisions.
6. REST: GET never changes data; PATCH/PUT validate everything before writing anything; settings writes honour
   `If-Match` (412); errors are `api_exception` subclasses with field details.
7. Language strings only in `lang/en`, sorted; German translations come from AMOS, never hardcoded text.
