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

namespace mootimetertool_qanda\route\api;

use mod_mootimeter\tests\route_testcase;
use mootimetertool_qanda\qanda;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the REST API of Q&A walls.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(pages::class)]
#[CoversClass(questions::class)]
final class qanda_test extends route_testcase {
    /** @var \stdClass The Q&A page. */
    private \stdClass $page;

    /** @var string Path of the questions. */
    private string $path;

    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->setup_activity();
        $this->add_class_routes_to_route_loader(pages::class);
        $this->add_class_routes_to_route_loader(questions::class);
        $this->page = $this->create_page('qanda', true, 'Questions about fractions');
        $this->path = '/pages/' . $this->page->id . '/questions';
    }

    /**
     * Ask a question as the student.
     *
     * @param string $text
     * @return array the exported question
     */
    private function ask(string $text): array {
        $this->setUser($this->student);
        $response = $this->api('POST', $this->path, ['text' => $text]);
        $this->assertSame(201, $response->getStatusCode(), (string) $response->getBody());
        return $this->payload($response);
    }

    /**
     * Participants ask questions and see the visible ones, moderators also the hidden ones.
     */
    public function test_ask_and_list(): void {
        $question = $this->ask('Why?');
        $this->assertTrue($question['isOwn']);
        $this->assertSame(fullname($this->student), $question['fullName']);
        $hidden = $this->ask('Spam');

        $this->setUser($this->teacher);
        $payload = $this->payload($this->api('PATCH', $this->path . '/' . $hidden['id'], ['hidden' => true]));
        $this->assertTrue($payload['hidden']);
        $items = $this->payload($this->api('GET', $this->path . '?status=hidden'))['items'];
        $this->assertSame(['Spam'], array_column($items, 'text'));

        $this->setUser($this->student);
        $this->assertSame(['Why?'], array_column($this->payload($this->api('GET', $this->path))['items'], 'text'));
        $this->assertSame(['Why?'], array_column($this->payload($this->api('GET', $this->path . '?status=all'))['items'], 'text'));
        $this->assertSame([], $this->payload($this->api('GET', $this->path . '?status=hidden'))['items']);
        $this->assert_problem($this->api('GET', $this->path . '/' . $hidden['id']), 404, 'questionnotfound');
    }

    /**
     * Votes are limited, the page data shows the remaining votes.
     */
    public function test_vote(): void {
        $question = $this->ask('Why?');
        $this->setUser($this->teacher);
        $this->payload($this->api('PATCH', '/pages/' . $this->page->id, ['votesPerUser' => 1]));

        $this->setUser($this->student);
        $this->assert_problem(
            $this->api('PUT', $this->path . '/' . $question['id'] . '/vote', ['weight' => 1]),
            409,
            'ownquestion'
        );

        $voter = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($voter);
        $payload = $this->payload($this->api('PUT', $this->path . '/' . $question['id'] . '/vote', ['weight' => 1]));
        $this->assertSame([1, 1], [$payload['votes'], $payload['myWeight']]);
        $this->assertSame(0, $this->payload($this->api('GET', '/pages/' . $this->page->id))['votesLeft']);
        $this->assert_problem(
            $this->api('PUT', $this->path . '/' . $question['id'] . '/vote', ['weight' => 2]),
            422,
            'invalidweight'
        );
    }

    /**
     * Authors edit and delete their questions only without votes and while the submission is open, moderators always.
     */
    public function test_change_and_delete(): void {
        $question = $this->ask('Why?');
        $path = $this->path . '/' . $question['id'];

        $this->setUser($this->student);
        $this->assertSame('Why not?', $this->payload($this->api('PATCH', $path, ['text' => 'Why not?']))['text']);
        $this->assert_problem($this->api('PATCH', $path, ['answered' => true]), 403, 'nopermissions');

        $other = $this->getDataGenerator()->create_and_enrol($this->course, 'student');
        $this->setUser($other);
        $this->assert_problem($this->api('PATCH', $path, ['text' => 'Mine']), 403, 'nopermissions');
        $this->assert_problem($this->api('DELETE', $path), 403, 'nopermissions');
        (new qanda())->vote($this->page, (new qanda())->get_question($this->page, $question['id']), 1);

        $this->setUser($this->student);
        $this->assert_problem($this->api('PATCH', $path, ['text' => 'Changed']), 409, 'questionhasvotes');

        $this->setUser($this->teacher);
        $this->assertTrue($this->payload($this->api('PATCH', $path, ['answered' => true, 'pinned' => true]))['answered']);
        $items = $this->payload($this->api('GET', $this->path . '?status=answered'))['items'];
        $this->assertSame(['Why not?'], array_column($items, 'text'));

        $this->setUser($this->student);
        $this->assertSame(204, $this->api('DELETE', $path)->getStatusCode());
        $this->assertSame([], (new qanda())->get_questions($this->page));
    }

    /**
     * Participants see the top questions once the results are published.
     */
    public function test_get_results(): void {
        $this->ask('Why?');
        $resultspath = '/pages/' . $this->page->id . '/results';

        $this->assertFalse($this->payload($this->api('GET', $resultspath))['available']);

        $this->setUser($this->teacher);
        $payload = $this->payload($this->api('GET', $resultspath));
        $this->assertTrue($payload['available']);
        $this->assertSame(['Why?'], array_column($payload['questions'], 'text'));
    }

    /**
     * All routes declare scopes.
     */
    public function test_routes_are_scoped(): void {
        $this->assert_routes_are_scoped([pages::class, questions::class]);
    }
}
