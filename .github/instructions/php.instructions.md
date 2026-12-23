---
applyTo: "**/*.php"
---
# PHP review rules for mod_mootimeter

- Core APIs only: `$DB` with named parameters, `\core\clock` via `di::get(clock::class)` instead of `time()`,
  `format_string()/format_text()` for output, exceptions from `classes/exception` for REST problems.
- Business logic belongs in `classes/` (helper, tool classes, `classes/local`), routes only parse the request, check
  access and export. Flag new logic in route classes.
- Tool classes extend `toolhelper`; answers go through `store_answer()`/`delete_answers()` so caches, revisions and
  completion stay consistent. Direct `insert_record`/`delete_records` on answer tables must clear the caches
  (`clear_caches()`), notify (`notify_data_changed()`) and update the completion.
- Race conditions: look for read-then-write sequences (count limits, duplicates, delete-if-unused, "insert if missing")
  without `helper::with_lock()` and for unique indexes that turn races into 500 errors.
- Exports for participants: no `isCorrect`, `correctCount`, raw sequential ids of anonymous answers or solution-ordered
  ids before the results are published; use `get_public_id()`/`export_response_id()`; filter with
  `access::filter_visible()` for separate groups; `isguestuser()` must not own answers.
- Completion rules counting correct answers must only count pages whose submission is closed.
- Performance: no queries per item in loops (use `get_in_or_equal`, `insert_records`, `get_tool_configs`), no loading
  of all answers just to test existence (`record_exists`), chunk bulk writes (~500 rows).
- Backup/restore: `restore_path_element` name == name used in `set_mapping()`/`get_new_parentid()`; file areas use
  `set_mapping(..., true)`; answers only with `userinfo`; `annotate_ids('user', ...)` for user columns; skip rows of
  users who are not restored.
- Tests: each bug fix needs a PHPUnit test that fails without the fix (`advanced_testcase`/`route_testcase`).
