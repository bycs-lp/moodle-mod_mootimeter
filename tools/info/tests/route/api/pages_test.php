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

namespace mootimetertool_info\route\api;

use mod_mootimeter\tests\route_testcase;
use mootimetertool_info\info;
use PHPUnit\Framework\Attributes\CoversClass;

/**
 * Tests for the content of info pages.
 *
 * @package    mootimetertool_info
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[CoversClass(pages::class)]
#[CoversClass(info::class)]
final class pages_test extends route_testcase {
    #[\Override]
    protected function setUp(): void {
        parent::setUp();
        $this->setup_activity();
        $this->add_class_routes_to_route_loader(pages::class);
    }

    /**
     * A new page has no content, stored content is formatted with links to the embedded files.
     */
    public function test_get_page(): void {
        $page = $this->create_page('info');
        $path = '/pages/' . $page->id;

        $this->setUser($this->student);
        $payload = $this->payload($this->api('GET', $path));
        $this->assertFalse($payload['hasContent']);
        $this->assertSame('', $payload['contentHtml']);

        (new info())->save_content($page, '<p>Welcome</p><img src="@@PLUGINFILE@@/slide.png" alt="Slide">', FORMAT_HTML);
        $payload = $this->payload($this->api('GET', $path));
        $this->assertTrue($payload['hasContent']);
        $this->assertStringContainsString('<p>Welcome</p>', $payload['contentHtml']);
        $context = \core\context\module::instance($this->mootimeter->cmid);
        $this->assertStringContainsString(
            '/pluginfile.php/' . $context->id . '/mod_mootimeter/infocontent/' . $page->id . '/slide.png',
            $payload['contentHtml']
        );
    }

    /**
     * The content is cleaned, participants can not get hidden pages.
     */
    public function test_get_page_access(): void {
        $page = $this->create_page('info');
        (new info())->save_content($page, '<p>Text</p><script>alert(1)</script>', FORMAT_HTML);

        $this->setUser($this->student);
        $payload = $this->payload($this->api('GET', '/pages/' . $page->id));
        $this->assertStringNotContainsString('<script>', $payload['contentHtml']);

        $hidden = $this->create_page('info', false);
        $this->assert_problem($this->api('GET', '/pages/' . $hidden->id), 403, 'pagelocked');

        $wordcloud = $this->create_page('wordcloud');
        $this->assert_problem($this->api('GET', '/pages/' . $wordcloud->id), 404, 'pagenotfound');
    }

    /**
     * The common page data tells the app that info pages have no answers.
     */
    public function test_common_page_data(): void {
        $page = $this->create_page('info');

        $this->setUser($this->teacher);
        $payload = \mod_mootimeter\local\exporter::export_page(\mod_mootimeter\local\access::for_page($page));
        $this->assertFalse($payload['supportsAnswers']);
        $this->assertFalse($payload['hasAnswers']);
        $this->assertSame('', $payload['components']['results']);
        $this->assertSame('', $payload['components']['overview']);
        $this->assertSame('@moodle/lms/mootimetertool_info/content', $payload['components']['content']);
    }

    /**
     * All routes declare scopes.
     */
    public function test_routes_are_scoped(): void {
        $this->assert_routes_are_scoped([pages::class]);
    }
}
