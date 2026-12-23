<?php
// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

namespace mootimetertool_ranking\route\api;

use mod_mootimeter\tests\route_testcase;
use mootimetertool_ranking\ranking;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the REST API of ranking pages.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(pages::class)]
#[CoversClass(items::class)]
#[CoversClass(responses::class)]
final class ranking_test extends route_testcase {
    /** @var \stdClass The ranking page. */
    private \stdClass $page;

    /** @var string Path of the page. */
    private string $path;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->setup_activity();
        foreach ([pages::class, items::class, responses::class] as $class) {
            $this->add_class_routes_to_route_loader($class);
        }
        $this->page = $this->create_page('ranking', true, 'What matters most?');
        $this->path = '/pages/' . $this->page->id;
    }

    /**
     * Participants suggest statements, the teacher starts the ranking, participants rank.
     */
    public function test_two_phases(): void {
        $this->setUser($this->teacher);
        $payload = $this->payload($this->api('PATCH', $this->path, ['source' => 'participants', 'itemsPerUser' => 2]));
        $this->assertSame(['participants', 'collect', 2], [$payload['source'], $payload['phase'], $payload['suggestionsLeft']]);

        $this->setUser($this->student);
        $created = $this->api('POST', $this->path . '/items', ['text' => 'Climate']);
        $this->assertSame(201, $created->getStatusCode(), (string) $created->getBody());
        $this->assertTrue($this->payload($created)['isOwn']);
        $this->api('POST', $this->path . '/items', ['text' => 'Energy']);
        $this->assert_problem($this->api('POST', $this->path . '/items', ['text' => 'Water']), 409, 'toomanysuggestions');
        $payload = $this->payload($this->api('GET', $this->path));
        $this->assertSame(['Climate', 'Energy'], array_column($payload['items'], 'text'));
        $this->assertSame(0, $payload['suggestionsLeft']);

        $this->assert_problem($this->api('PATCH', $this->path, ['phase' => 'rank']), 403, 'nopermissions');
        $this->setUser($this->teacher);
        $this->assertSame('rank', $this->payload($this->api('PATCH', $this->path, ['phase' => 'rank']))['phase']);

        $this->setUser($this->student);
        $ids = array_column($this->payload($this->api('GET', $this->path))['items'], 'id');
        $this->assert_problem($this->api('DELETE', $this->path . '/items/' . $ids[0]), 409, 'notcollecting');
        $created = $this->api('POST', $this->path . '/responses', ['itemIds' => array_reverse($ids)]);
        $this->assertSame(201, $created->getStatusCode(), (string) $created->getBody());
        $this->assertSame(array_reverse($ids), $this->payload($created)['itemIds']);
        $this->assert_problem($this->api('POST', $this->path . '/responses', ['itemIds' => [$ids[0]]]), 422, 'incompleteranking');
    }

    /**
     * Participants can only delete their own suggestions.
     */
    public function test_delete_item(): void {
        $this->setUser($this->teacher);
        $this->api('PATCH', $this->path, ['source' => 'participants']);
        $this->setUser($this->student);
        $own = $this->payload($this->api('POST', $this->path . '/items', ['text' => 'Mine']));
        $other = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($other);
        $this->assert_problem($this->api('DELETE', $this->path . '/items/' . $own['id']), 403, 'nopermissions');

        $this->setUser($this->student);
        $this->assertSame(204, $this->api('DELETE', $this->path . '/items/' . $own['id'])->getStatusCode());
        $this->assertSame([], (new ranking())->get_items($this->page));
    }

    /**
     * Separate groups: the student is in groups 1 and 2, another student in group 2 and a non-editing teacher with the
     * moderator capability in group 1. Both students suggested a statement, the ranking phase has started.
     *
     * @param array $settings further settings of the page
     * @return \stdClass the moderator of group 1
     */
    private function setup_groups(array $settings = []): \stdClass {
        global $DB;

        $generator = $this->getDataGenerator();
        $DB->set_field('course_modules', 'groupmode', SEPARATEGROUPS, ['id' => $this->mootimeter->cmid]);
        \course_modinfo::purge_course_cache($this->course->id);
        // Non-editing teachers do not access all groups, as moderators they only see their own groups.
        $groupteacher = $generator->create_and_enrol($this->course, 'teacher');
        $roleid = $DB->get_field('role', 'id', ['shortname' => 'teacher']);
        assign_capability('mod/mootimeter:moderator', CAP_ALLOW, $roleid, \core\context\course::instance($this->course->id));
        $other = $generator->create_and_enrol($this->course, 'student');
        $group1 = $generator->create_group(['courseid' => $this->course->id]);
        $group2 = $generator->create_group(['courseid' => $this->course->id]);
        foreach ([[$group1, $groupteacher], [$group1, $this->student], [$group2, $this->student], [$group2, $other]] as [$g, $u]) {
            $generator->create_group_member(['groupid' => $g->id, 'userid' => $u->id]);
        }

        $this->setUser($this->teacher);
        $this->api('PATCH', $this->path, ['source' => 'participants'] + $settings);
        $this->setUser($other);
        $this->api('POST', $this->path . '/items', ['text' => 'Group two']);
        $this->setUser($this->student);
        $this->api('POST', $this->path . '/items', ['text' => 'Both groups']);
        $this->setUser($this->teacher);
        $this->api('PATCH', $this->path, ['phase' => 'rank']);
        return $groupteacher;
    }

    /**
     * A moderator of one group can not delete a ranking that also ranks suggestions of another group.
     */
    public function test_delete_response_of_other_groups(): void {
        $groupteacher = $this->setup_groups();
        $this->setUser($this->student);
        $ids = array_column($this->payload($this->api('GET', $this->path))['items'], 'id');
        $this->assertCount(2, $ids);
        $created = $this->payload($this->api('POST', $this->path . '/responses', ['itemIds' => $ids]));

        $this->setUser($groupteacher);
        $this->assert_problem($this->api('DELETE', $this->path . '/responses/' . $created['id']), 403, 'nopermissions');
        $this->setUser($this->teacher);
        $this->assertSame(204, $this->api('DELETE', $this->path . '/responses/' . $created['id'])->getStatusCode());
    }

    /**
     * Participants keep and can withdraw their own ranking, also after leaving a group whose suggestion they ranked.
     */
    public function test_delete_own_response_after_group_change(): void {
        global $DB;

        $this->setup_groups();
        $this->setUser($this->student);
        $ids = array_column($this->payload($this->api('GET', $this->path))['items'], 'id');
        $created = $this->payload($this->api('POST', $this->path . '/responses', ['itemIds' => $ids]));
        $other = $DB->get_field_sql(
            "SELECT g.id FROM {groups} g JOIN {groups_members} gm ON gm.groupid = g.id
              WHERE g.courseid = :courseid AND gm.userid = :userid ORDER BY g.id DESC",
            ['courseid' => $this->course->id, 'userid' => $this->student->id],
            IGNORE_MULTIPLE
        );
        groups_remove_member($other, $this->student->id);

        $own = $this->payload($this->api('GET', $this->path . '/responses/' . $created['id']));
        $this->assertCount(2, $own['itemIds']);
        $this->assertSame(204, $this->api('DELETE', $this->path . '/responses/' . $created['id'])->getStatusCode());
    }

    /**
     * Votes only for suggestions of another group are hidden from the moderator of a group: no response, no count.
     */
    public function test_response_with_hidden_votes_only(): void {
        $groupteacher = $this->setup_groups(['method' => 'votes']);
        $this->setUser($this->student);
        $items = array_column($this->payload($this->api('GET', $this->path))['items'], 'id', 'text');
        $voted = $this->api('PUT', $this->path . '/items/' . $items['Group two'] . '/vote', ['value' => 1]);
        $this->assertSame(204, $voted->getStatusCode(), (string) $voted->getBody());
        $this->setUser($this->teacher);
        $all = $this->payload($this->api('GET', $this->path . '/responses'))['items'];
        $this->assertCount(1, $all);
        $responseid = $all[0]['id'];

        $this->setUser($groupteacher);
        $this->assertSame([], $this->payload($this->api('GET', $this->path . '/responses'))['items']);
        $this->assert_problem($this->api('GET', $this->path . '/responses/' . $responseid), 404);
        $this->assertSame(0, $this->payload($this->api('GET', $this->path . '/results'))['responses']);
        $page = (new ranking())->get_page($this->page->id);
        [, $rankings] = (new ranking())->export_results_csv(
            $page,
            \core\context\module::instance($this->mootimeter->cmid),
            \mod_mootimeter\local\access::for_page($page),
        );
        $this->assertSame([], $rankings['rows']);
    }

    /**
     * Moderators manage the statements, the results show the correct order to moderators.
     */
    public function test_items_and_results(): void {
        $this->setUser($this->student);
        $this->assert_problem($this->api('PUT', $this->path . '/items', ['items' => [['text' => 'X']]]), 403, 'nopermissions');

        $this->setUser($this->teacher);
        $items = ['items' => [['text' => 'First'], ['text' => 'Second']]];
        $payload = $this->payload($this->api('PUT', $this->path . '/items', $items));
        $ids = array_column($payload['items'], 'id');
        $this->payload($this->api('PATCH', $this->path, ['useCorrectOrder' => true]));

        $this->setUser($this->student);
        // Participants know the statements by public ids, their order does not reveal the correct order.
        $publicids = array_column($this->payload($this->api('GET', $this->path))['items'], 'id');
        $this->assertEmpty(array_intersect($ids, $publicids));
        $text = array_column($this->payload($this->api('GET', $this->path))['items'], 'text', 'id');
        $ranked = [array_search('First', $text, true), array_search('Second', $text, true)];
        $created = $this->payload($this->api('POST', $this->path . '/responses', ['itemIds' => $ranked]));
        $this->assertSame($ranked, $created['itemIds']);
        // The number of correct places would reveal the correct order before the results are published.
        $this->assertNull($created['correctCount']);
        $this->assertNull($this->payload($this->api('GET', $this->path . '/responses/' . $created['id']))['correctCount']);
        $this->assertFalse($this->payload($this->api('GET', $this->path . '/results'))['available']);

        $this->setUser($this->teacher);
        $results = $this->payload($this->api('GET', $this->path . '/results'));
        $this->assertSame(1, $results['fullyCorrect']);
        $this->assertSame([1, 2], array_column($results['items'], 'correctPosition'));
        $items = $this->payload($this->api('GET', $this->path . '/responses'))['items'];
        $this->assertSame(2, $items[0]['correctCount']);
        $this->assert_problem(
            $this->api('PUT', $this->path . '/items', ['items' => [['id' => $ids[1], 'text' => 'Second']]]),
            409,
            'itemslocked'
        );
    }

    /**
     * Moderators add and correct statements one by one, participants vote for them.
     */
    public function test_add_correct_and_vote(): void {
        $this->setUser($this->teacher);
        $this->api('PATCH', $this->path, ['method' => 'votes', 'upvotesPerUser' => 1, 'showScores' => true]);
        $item = $this->api('POST', $this->path . '/items', ['text' => 'Climate']);
        $this->assertSame(201, $item->getStatusCode(), (string) $item->getBody());
        $item = $this->payload($item);
        $this->assertFalse($item['suggested']);
        $changed = $this->payload($this->api('PATCH', $this->path . '/items/' . $item['id'], ['text' => 'Energy']));
        $this->assertSame('Energy', $changed['text']);

        $this->setUser($this->student);
        $this->assert_problem($this->api('PATCH', $this->path . '/items/' . $item['id'], ['text' => 'X']), 403, 'nopermissions');
        $publicid = $this->payload($this->api('GET', $this->path))['items'][0]['id'];
        $this->assertSame(204, $this->api('PUT', $this->path . '/items/' . $publicid . '/vote', ['value' => 1])->getStatusCode());
        $payload = $this->payload($this->api('GET', $this->path));
        $this->assertSame([1, 1, 0], [$payload['items'][0]['myVote'], $payload['items'][0]['score'], $payload['upvotesLeft']]);

        // Moderators vote as well.
        $this->setUser($this->teacher);
        $this->assertSame(204, $this->api('PUT', $this->path . '/items/' . $item['id'] . '/vote', ['value' => 1])->getStatusCode());
        $results = $this->payload($this->api('GET', $this->path . '/results'));
        $this->assertSame([2, 2, 0], [$results['items'][0]['score'], $results['items'][0]['up'], $results['items'][0]['down']]);
    }

    /**
     * All routes declare scopes.
     */
    public function test_routes_are_scoped(): void {
        $this->assert_routes_are_scoped([pages::class, items::class, responses::class]);
    }

    /**
     * A request without the list of the statements must not delete them, an empty list does.
     */
    public function test_replace_items_without_list(): void {
        $this->setUser($this->teacher);
        $path = $this->path . '/items';
        $this->api('PUT', $path, ['items' => [['text' => 'First'], ['text' => 'Second']]]);
        foreach ([['other' => 1], [], ['items' => null], ['items' => 'x']] as $body) {
            $this->assertContains($this->api('PUT', $path, $body)->getStatusCode(), [400, 422]);
        }
        $this->assertCount(2, (new ranking())->get_items($this->page));
        $this->assertSame([], $this->payload($this->api('PUT', $path, ['items' => []]))['items']);
    }

    /**
     * The filters are applied to the statements, only moderators get the stored text to edit it.
     */
    public function test_statements_are_filtered(): void {
        filter_set_global_state('multilang', TEXTFILTER_ON);
        filter_set_applies_to_strings('multilang', true);
        \filter_manager::reset_caches();
        $text = '<span lang="en" class="multilang">Water & air</span><span lang="de" class="multilang">Wasser</span>';
        (new ranking())->replace_items($this->page, [['text' => $text]]);

        $this->setUser($this->student);
        $item = $this->payload($this->api('GET', $this->path))['items'][0];
        $this->assertSame(['Water & air', 'Water &amp; air'], [$item['text'], $item['textHtml']]);

        $this->setUser($this->teacher);
        $item = $this->payload($this->api('GET', $this->path))['items'][0];
        $this->assertSame(['Water &amp; air'], [$item['textHtml']]);
        $result = $this->payload($this->api('GET', $this->path . '/results'))['items'][0];
        $this->assertSame(['Water & air', 'Water &amp; air'], [$result['text'], $result['textHtml']]);
    }
}
