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

namespace mootimetertool_scale\route\api;

use mod_mootimeter\helper;
use mod_mootimeter\tests\route_testcase;
use mootimetertool_scale\scale;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the REST API of scale pages.
 *
 * @package    mootimetertool_scale
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(pages::class)]
#[CoversClass(responses::class)]
final class scale_test extends route_testcase {
    /** @var \stdClass The scale page. */
    private \stdClass $page;

    /** @var int Id of the only statement. */
    private int $statementid;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->setup_activity();
        $this->add_class_routes_to_route_loader(pages::class);
        $this->add_class_routes_to_route_loader(responses::class);
        $this->page = $this->create_page('scale', true, 'How confident are you?');
        $this->statementid = (int) array_key_first((new scale())->get_statements($this->page));
    }

    /**
     * Participants rate the page and get their ratings with the page data.
     */
    public function test_submit_and_get(): void {
        $base = '/pages/' . $this->page->id;
        $this->setUser($this->student);

        $created = $this->api('POST', $base . '/responses', ['values' => [['statementId' => $this->statementid, 'value' => 4]]]);
        $this->assertSame(201, $created->getStatusCode(), (string) $created->getBody());
        $response = $this->payload($created);
        $this->assertSame([['statementId' => $this->statementid, 'value' => 4]], $response['values']);

        $payload = $this->payload($this->api('GET', $base));
        $this->assertSame(1, $payload['min']);
        $this->assertSame(5, $payload['max']);
        $this->assertSame('', $payload['statements'][0]['text']);
        $this->assertSame([['statementId' => $this->statementid, 'value' => 4]], $payload['ownValues']);

        $this->assert_problem(
            $this->api('POST', $base . '/responses', ['values' => [['statementId' => $this->statementid, 'value' => 9]]]),
            422,
            'outofrange'
        );
        (new helper())->set_submission_open($this->page, false);
        $this->assert_problem(
            $this->api('POST', $base . '/responses', ['values' => [['statementId' => $this->statementid, 'value' => 2]]]),
            409,
            'submissionclosed'
        );
    }

    /**
     * Only moderators change settings and statements, the range is locked once ratings exist.
     */
    public function test_settings_and_statements(): void {
        $base = '/pages/' . $this->page->id;

        $this->setUser($this->student);
        $this->assert_problem($this->api('PATCH', $base, ['max' => 10]), 403, 'nopermissions');
        $this->assert_problem($this->api('PUT', $base . '/statements', ['items' => [['text' => 'X']]]), 403, 'nopermissions');

        $this->setUser($this->teacher);
        $payload = $this->payload($this->api('PATCH', $base, ['min' => 0, 'max' => 10, 'labelMin' => 'never']));
        $this->assertSame([0, 10, 'never'], [$payload['min'], $payload['max'], $payload['labelMin']]);

        $payload = $this->payload($this->api('PUT', $base . '/statements', ['items' => [
            ['id' => $this->statementid, 'text' => 'Fractions'],
            ['text' => 'Decimals'],
        ]]));
        $this->assertSame(['Fractions', 'Decimals'], array_column($payload['statements'], 'text'));

        $this->setUser($this->student);
        (new scale())->submit_response($this->page, [['statementId' => $this->statementid, 'value' => 7]]);
        $this->setUser($this->teacher);
        $this->assert_problem($this->api('PATCH', $base, ['max' => 5]), 409, 'scalelocked');
    }

    /**
     * Participants see the results once they are published.
     */
    public function test_get_results(): void {
        $this->setUser($this->student);
        (new scale())->submit_response($this->page, [['statementId' => $this->statementid, 'value' => 3]]);
        $path = '/pages/' . $this->page->id . '/results';

        $payload = $this->payload($this->api('GET', $path));
        $this->assertFalse($payload['available']);
        $this->assertSame([], $payload['statements']);

        $this->setUser($this->teacher);
        $payload = $this->payload($this->api('GET', $path));
        $this->assertTrue($payload['available']);
        $this->assertSame([0, 0, 1, 0, 0], $payload['statements'][0]['counts']);
        $this->assertEquals(3, $payload['statements'][0]['mean']);
    }

    /**
     * Moderators list the responses, anonymously without names and times. Participants delete their own response.
     */
    public function test_responses(): void {
        $base = '/pages/' . $this->page->id . '/responses';
        $this->setUser($this->student);
        $own = $this->payload($this->api('POST', $base, ['values' => [['statementId' => $this->statementid, 'value' => 2]]]));
        $this->assert_problem($this->api('GET', $base), 403, 'nopermissions');

        $this->setUser($this->teacher);
        $items = $this->payload($this->api('GET', $base))['items'];
        $this->assertSame([fullname($this->student)], array_column($items, 'fullName'));
        $this->assertNotNull($items[0]['createdAt']);

        (new scale())->set_tool_config($this->page, 'anonymousmode', '1');
        $items = $this->payload($this->api('GET', $base))['items'];
        $this->assertSame([get_string('anonymous_name', 'mod_mootimeter')], array_column($items, 'fullName'));
        $this->assertNull($items[0]['createdAt']);
        // Anonymous responses get public ids, the ids would reveal the order of submission.
        $this->assertNotSame($own['id'], $items[0]['id']);
        $this->assert_problem($this->api('GET', $base . '/' . $own['id']), 404);
        $publicid = $items[0]['id'];

        $other = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($other);
        $this->assert_problem($this->api('DELETE', $base . '/' . $publicid), 403, 'nopermissions');

        $this->setUser($this->student);
        $this->assertSame(204, $this->api('DELETE', $base . '/' . $publicid)->getStatusCode());
        $this->assertFalse((new scale())->has_answers($this->page));
    }

    /**
     * All routes declare scopes.
     */
    public function test_routes_are_scoped(): void {
        $this->assert_routes_are_scoped([pages::class, responses::class]);
    }

    /**
     * A request without the list of the statements must not delete them.
     */
    public function test_replace_statements_without_list(): void {
        $this->setUser($this->teacher);
        foreach ([['other' => 1], ['items' => null]] as $body) {
            $response = $this->api('PUT', '/pages/' . $this->page->id . '/statements', $body);
            $this->assertContains($response->getStatusCode(), [400, 422]);
        }
        $this->assertNotEmpty((new scale())->get_statements($this->page));
    }
}
