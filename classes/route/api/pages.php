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

namespace mod_mootimeter\route\api;

use core\param;
use core\router\route;
use core\router\schema\objects\schema_object;
use core\router\schema\request_body;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use mod_mootimeter\helper;
use mod_mootimeter\local\access;
use mod_mootimeter\local\exporter;
use mod_mootimeter\local\page_updater;
use mod_mootimeter\route\api_util;
use mod_mootimeter\route\schema\field;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * A mootimeter page and its answers.
 *
 * @package    mod_mootimeter
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[route(
    path: '/pages/{pageId}',
    pathtypes: [new \mod_mootimeter\route\parameters\path_page()],
)]
class pages {
    /**
     * Get a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['GET'],
        title: 'Get a page',
        description: 'Participants can only get visible pages.',
        responses: [
            new response(statuscode: 200, content: [new json_media_type(schema: new \mod_mootimeter\route\schema\page())]),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_page(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: exporter::export_page(access::for_page($mootimeterpage)),
            request: $request,
            response: $response,
        );
    }

    /**
     * Change the common properties of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['PATCH'],
        title: 'Change a page',
        description: 'Only the given properties are changed, either all or none of them. '
            . 'The anonymous mode can not be changed once answers exist. '
            . 'Opening or closing the submission stops a running countdown, starting a countdown opens the submission.',
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'question' => new field(param::RAW, 'The question, HTML tags are removed.'),
                    'visible' => new field(param::BOOL, 'Whether participants can see the page.'),
                    'position' => new field(param::INT, 'Zero based position in the page list of the activity.'),
                    'resultsPublished' => new field(param::BOOL, 'Whether participants may see the results.'),
                    'anonymousMode' => new field(param::BOOL, 'Whether the answers are anonymous.'),
                    'submissionOpen' => new field(param::BOOL, 'Whether participants can submit and change answers.'),
                    'countdownSeconds' => new field(
                        param::INT,
                        'Start a countdown closing the submission after this many seconds, 0 stops the countdown.',
                    ),
                    'countdownExtendSeconds' => new field(param::INT, 'Extend the running countdown by this many seconds.'),
                    'countdownDefaultSeconds' => new field(
                        param::INT,
                        'Countdown started when the first participant shows the page, 0 for none.',
                    ),
                    'autoPublishResults' => new field(
                        param::BOOL,
                        'Whether the results are published once the submission is closed.',
                    ),
                    'participationVisible' => new field(param::BOOL, 'Whether participants see the participation counter.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(statuscode: 200, content: [new json_media_type(schema: new \mod_mootimeter\route\schema\page())]),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\precondition_failed_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
            new \mod_mootimeter\route\response\conflict_response(),
            new \mod_mootimeter\route\response\validation_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    public function update_page(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        access::for_page($mootimeterpage)->require_moderator();
        $helper = new helper();
        $body = api_util::get_body($request);
        $update = fn() => api_util::change_page($request, $mootimeterpage, fn() => (new page_updater($helper))->update(
            $mootimeterpage,
            $body,
        ));
        if (array_key_exists('position', $body)) {
            // Moving reads and writes the order of all pages, the lock is held until the change is committed.
            helper::with_lock(helper::instance_lock_key((int) $mootimeterpage->instance), $update);
        } else {
            $update();
        }

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: exporter::export_page(access::for_page($helper->get_page($mootimeterpage->id))),
            request: $request,
            response: $response,
        );
    }

    /**
     * Register that a participant shows a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/views',
        method: ['POST'],
        title: 'Register that a participant shows a page',
        description: 'The first participant showing a page starts its default countdown, see countdownArmed of the page. '
            . 'Moderators do not start the countdown. Returns the page with the current submission state.',
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        responses: [
            new response(statuscode: 200, content: [new json_media_type(schema: new \mod_mootimeter\route\schema\page())]),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
            new \mod_mootimeter\route\response\conflict_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\respond(),
    )]
    public function create_view(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_page($mootimeterpage);
        $helper = new helper();
        if (!$access->ismoderator) {
            $helper->start_default_countdown($mootimeterpage);
        }

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: exporter::export_page(access::for_page($helper->get_page($mootimeterpage->id))),
            request: $request,
            response: $response,
        );
    }

    /**
     * Delete a page with all its answers.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        method: ['DELETE'],
        title: 'Delete a page',
        description: 'The page is deleted with its settings and all answers.',
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        responses: [
            new \core\router\response\empty_response(),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    public function delete_page(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        api_util::require_sesskey($request);
        access::for_page($mootimeterpage)->require_moderator();

        (new helper())->delete_page($mootimeterpage);

        return api_util::no_content($response);
    }

    /**
     * Delete all answers of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        path: '/answers',
        method: ['DELETE'],
        title: 'Delete all answers of a page',
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        responses: [
            new \core\router\response\empty_response(),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    public function delete_answers(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        api_util::require_sesskey($request);
        access::for_page($mootimeterpage)->require_moderator();

        api_util::change_page(
            $request,
            $mootimeterpage,
            fn() => (new helper())->delete_all_answers($mootimeterpage),
            false
        );

        return api_util::no_content($response, $mootimeterpage);
    }
}
