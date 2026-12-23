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

use core\param;
use core\router\route;
use core\router\schema\objects\schema_object;
use core\router\schema\request_body;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;
use mod_mootimeter\route\schema\field;
use mootimetertool_qanda\qanda;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * The settings and results of a Q&A page.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[route(
    path: '/pages/{pageId}',
    pathtypes: [new \mod_mootimeter\route\parameters\path_page()],
)]
class pages {
    /**
     * Get the settings and the remaining votes and questions of the current user.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['GET'],
        title: 'Get the settings and the remaining votes of a page',
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\page_data())],
            ),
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
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: (new qanda())->export_page_data($access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Change the settings of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['PATCH'],
        title: 'Change the settings of a page',
        description: 'Only the given settings are changed, values out of range are limited.',
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'votesPerUser' => new field(param::INT, 'Votes of a participant on the page, 0 for unlimited.'),
                    'votesPerQuestion' => new field(param::INT, 'Votes of a participant for one question, 1 to 10.'),
                    'questionsPerUser' => new field(param::INT, 'Questions of a participant, 0 for unlimited.'),
                    'maxLength' => new field(param::INT, 'Maximum length of a question, up to 1000.'),
                    'allowOwnVotes' => new field(param::BOOL, 'Whether participants may vote for their own questions.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\page_data())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\precondition_failed_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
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
        $access = access::for_tool_page($mootimeterpage, 'qanda')->require_moderator();
        $qanda = new qanda();

        $settings = api_util::get_body($request);
        api_util::change_page($request, $mootimeterpage, fn() => $qanda->update_settings($mootimeterpage, $settings));

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: $qanda->export_page_data($access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Get the most voted questions for the projection.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/results',
        method: ['GET'],
        title: 'Get the most voted questions of a page',
        description: 'Participants only get the questions once the moderator published the results.',
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\results())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_results(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        return new payload_response(
            payload: (new qanda())->export_results($access),
            request: $request,
            response: $response,
        );
    }
}
