# Mootimeter #

Mootimeter is a stand-alone activity plugin for moodle that enables live polls.

Mootimeter currently has the following polling tools:

* Quiz
* Poll
* Wordcloud
* Q&A wall (participants ask questions and vote for them, moderators answer, pin and hide them)
* Scale (rating one or more statements on an integer scale, e.g. Likert)
* Ranking (sorting statements or voting them up and down; the statements are written by the teacher or
  collected from the participants in a first phase; sorted rankings can be compared with a correct order)
* Info page (formatted content between interactive pages, without answers)

Thanks to its submodule structure, Mootimeter can easily be extended with additional polling tools.
An extensive API is available for the creation of further polling tools.

## Requirements ##

Moodle 5.3 or later. The user interface is built with React and the components and design tokens of the
Moodle design system (`@moodlehq/design-system`).

## Upgrading ##

Sites running an earlier version of Mootimeter can upgrade directly, the database schema and all pages,
settings and answers are kept. The former web service functions (`mod_mootimeter_*` and
`mootimetertool_*` in `db/services.php`) have been replaced by the REST API described below.

## REST API ##

The user interface uses the REST API of the Moodle routing system. The routes are defined in
`classes/route/api` of the plugin and of each tool and are documented in the OpenAPI specification of the
site (`/api/rest/v2/openapi.json`, or `/r.php/api/rest/v2/openapi.json` if routing is not configured).
The resources of each component are located below `/api/rest/v2/<component>`:

* `mod_mootimeter`: `/tools`, `/instances/{cmId}/pages`, `/instances/{cmId}/updates`, `/pages/{pageId}`,
  `/pages/{pageId}/answers`
* `mootimetertool_quiz` and `mootimetertool_poll`: `/pages/{pageId}`, `/pages/{pageId}/results`,
  `/pages/{pageId}/options[/{optionId}]`, `/pages/{pageId}/responses[/{responseId}]`
* `mootimetertool_wordcloud`: `/pages/{pageId}`, `/pages/{pageId}/results`, `/pages/{pageId}/answers[/{answerId}]`
* `mootimetertool_scale`: `/pages/{pageId}`, `/pages/{pageId}/statements`, `/pages/{pageId}/results`,
  `/pages/{pageId}/responses[/{responseId}]`
* `mootimetertool_qanda`: `/pages/{pageId}`, `/pages/{pageId}/results`, `/pages/{pageId}/questions[/{questionId}]`,
  `/pages/{pageId}/questions/{questionId}/vote`
* `mootimetertool_ranking`: `/pages/{pageId}`, `/pages/{pageId}/items[/{itemId}[/vote]]`, `/pages/{pageId}/results`,
  `/pages/{pageId}/responses[/{responseId}]`
* `mootimetertool_info`: `/pages/{pageId}`; the content is edited with the modal form
  `mootimetertool_info\form\edit_content`

Requests authenticated by the session cookie have to send the session key in the header
`X-Moodle-Sesskey` for changes. Collections support the query parameters `page`, `pagesize` and `sort`.
Errors are returned as problem details (RFC 9457, `application/problem+json`) with a stable `code`.

## Live sessions ##

Moderators can open and close the submission of each page and start a countdown that closes it
automatically. The state is derived from the stored settings and the time of the server, no cron job is
needed. Optionally, the results are published once the submission is closed.

The participation counter shows how many participants answered, how many are active at the moment and how
many can take part, filtered by group in the group modes. Active participants are the ones who showed the page
within the last 30 seconds (or two polling intervals). They are tracked in the application cache
`mod_mootimeter/presence` only, without database writes and without any persistent personal data.

**The application caches of the plugin must be stored in a cache store shared by all web servers (e.g.
Redis).** With a store local to each web server, every server counts only its own requests.

## Frontend development ##

The React sources live in `js/esm/src` of the plugin and of each tool (`tools/<tool>/js/esm/src`).
Build them from the Moodle root directory and commit the generated `js/esm/build` files:

    $ npx grunt esm

A tool provides its user interface by default exporting React components from the modules
`content`, `settings`, `results` and `overview` (and optionally a `menu`), see
`\mod_mootimeter\toolhelper::get_react_components()`. The props of the components are described in
`js/esm/src/lib/types.ts` (`ToolViewProps`). Shared components, hooks, charts (`lib/chart`) and the bridge
to the Moodle AMD modules can be imported from `@moodle/lms/mod_mootimeter/lib/...`.

Tools without answers (e.g. the info page) return `false` from `supports_answers()` and an empty
specifier for `results` and `overview`; the app then hides results, answer overview, submission control,
countdown and participation counter, and the pages do not count for the completion. Tools storing
contributions in several tables override `get_respondents_sql()` and `delete_answer_records()`. Files
of tools belong to `mod_mootimeter` with the page id as item id; a tool declares its file areas in
`get_file_areas()`, mod_mootimeter serves, deletes and backs them up.

The styles in `styles.css` define the colours of the plugin as custom properties of `.mootimetercontainer`
with variants for the dark colour mode. New styles use these properties or the ones of Bootstrap instead of
fixed colours.

## Installing via uploaded ZIP file ##

1. Log in to your Moodle site as an admin and go to _Site administration >
   Plugins > Install plugins_.
2. Upload the ZIP file with the plugin code. You should only be prompted to add
   extra details if your plugin type is not automatically detected.
3. Check the plugin validation report and finish the installation.

## Installing manually ##

The plugin can be also installed by putting the contents of this directory to

    {your/moodle/dirroot}/mod/mootimeter

Afterwards, log in to your Moodle site as an admin and go to _Site administration >
Notifications_ to complete the installation.

Alternatively, you can run

    $ php admin/cli/upgrade.php

to complete the installation from the command line.

## License ##

2023, ISB Bayern

Lead developer: Dr. Peter Mayer <peter.mayer@isb.bayern.de>

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version.

This program is distributed in the hope that it will be useful, but WITHOUT ANY
WARRANTY; without even the implied warranty of MERCHANTABILITY or FITNESS FOR A
PARTICULAR PURPOSE.  See the GNU General Public License for more details.

You should have received a copy of the GNU General Public License along with
this program.  If not, see <https://www.gnu.org/licenses/>.
