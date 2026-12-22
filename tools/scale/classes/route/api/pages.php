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
use mod_mootimeter\route\schema\list_of;
use mootimetertool_scale\scale;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * The settings, statements and results of a scale page.
 *
 * @package    mootimetertool_scale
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
     * Get the settings, the statements and the own ratings of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['GET'],
        title: 'Get the settings, statements and own ratings of a page',
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_scale\route\schema\page_data())],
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
        $access = access::for_tool_page($mootimeterpage, 'scale');
        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: (new scale())->export_page_data($access),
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
        description: 'Only the given settings are changed. The range can not be changed once ratings exist.',
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'min' => new field(param::INT, 'Minimum of the scale, from -100.'),
                    'max' => new field(param::INT, 'Maximum of the scale, up to 100 and greater than the minimum.'),
                    'labelMin' => new field(param::TEXT, 'Label of the minimum.'),
                    'labelMid' => new field(param::TEXT, 'Label of the middle, empty for none.'),
                    'labelMax' => new field(param::TEXT, 'Label of the maximum.'),
                    'requireAll' => new field(param::BOOL, 'Whether participants must rate all statements.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_scale\route\schema\page_data())],
            ),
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
        $access = access::for_tool_page($mootimeterpage, 'scale')->require_moderator();
        $scale = new scale();

        $settings = api_util::get_body($request);
        api_util::change_page($request, $mootimeterpage, fn() => $scale->update_settings($mootimeterpage, $settings));

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: $scale->export_page_data($access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Replace the statements of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/statements',
        method: ['PUT'],
        title: 'Replace the statements of a page',
        description: 'Statements with an id are kept and changed, the others are created. Statements missing in the list '
            . 'are deleted with their ratings.',
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'items' => new list_of(new schema_object(content: [
                        'id' => new field(param::INT, 'Id of an existing statement to keep.'),
                        'text' => new field(param::RAW, 'Text of the statement, HTML tags are removed.'),
                    ]), 'The statements in their order.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_scale\route\schema\page_data())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\precondition_failed_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
            new \mod_mootimeter\route\response\validation_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    public function replace_statements(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'scale')->require_moderator();
        $scale = new scale();

        $items = (array) (api_util::get_body($request)['items'] ?? []);
        api_util::change_page($request, $mootimeterpage, fn() => $scale->replace_statements($mootimeterpage, $items));

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: $scale->export_page_data($access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Get the statistics of the statements.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/results',
        method: ['GET'],
        title: 'Get the results of a page',
        description: 'Participants only get the statistics once the moderator published the results.',
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_scale\route\schema\results())],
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
        $access = access::for_tool_page($mootimeterpage, 'scale');
        return new payload_response(
            payload: (new scale())->export_results($access),
            request: $request,
            response: $response,
        );
    }
}
