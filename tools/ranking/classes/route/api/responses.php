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

use core\param;
use core\router\route;
use core\router\schema\objects\schema_object;
use core\router\schema\parameters\path_parameter;
use core\router\schema\request_body;
use core\router\schema\response\content\json_media_type;
use core\router\schema\response\content\payload_response_type;
use core\router\schema\response\payload_response;
use core\router\schema\response\response;
use core\router\scope\scopeset;
use mod_mootimeter\exception\forbidden_exception;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;
use mod_mootimeter\route\schema\collection;
use mod_mootimeter\route\schema\field;
use mod_mootimeter\route\schema\list_of;
use mootimetertool_ranking\ranking;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * The responses of the participants of a ranking page: the ranking of each participant.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[route(
    path: '/pages/{pageId}/responses',
    pathtypes: [new \mod_mootimeter\route\parameters\path_page()],
)]
class responses {
    /**
     * Get a response the current user may access: moderators all, participants their own.
     *
     * @param access $access
     * @param ServerRequestInterface $request
     * @return array
     * @throws forbidden_exception
     */
    protected static function get_accessible_response(access $access, ServerRequestInterface $request): array {
        global $USER;

        $response = (new ranking())->get_response($access->get_page(), (int) $request->getAttribute('responseId'));
        if (!$access->ismoderator && $response['userid'] !== (int) $USER->id) {
            throw new forbidden_exception('nopermissions', 'error', get_capability_string('mod/mootimeter:moderator'));
        }
        return $response;
    }

    /**
     * List the responses of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['GET'],
        title: 'List the responses of a page',
        description: 'Only moderators can list the responses. In the anonymous mode the names are replaced by a placeholder, '
            . 'the times are omitted and the requested sort order is ignored, so the order of submission stays hidden.',
        queryparams: [
            new \mod_mootimeter\route\parameters\query_page(),
            new \mod_mootimeter\route\parameters\query_pagesize(),
            new \mod_mootimeter\route\parameters\query_sort(['createdat', 'fullname', 'id']),
        ],
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new collection(new \mootimetertool_ranking\route\schema\response()))],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_responses(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        $access = access::for_tool_page($mootimeterpage, 'ranking')->require_moderator();
        $ranking = new ranking();

        $items = $ranking->export_responses($access, $ranking->get_responses($mootimeterpage));
        if ($ranking->is_anonymous($mootimeterpage)) {
            // The requested order is ignored, it could reveal the order of submission.
            $items = $ranking->order_anonymously($mootimeterpage, $items, fn(array $item): int => $item['id']);
            $request = $request->withQueryParams(array_diff_key($request->getQueryParams(), ['sort' => true]));
        }

        return new payload_response(
            payload: api_util::collection($request, $items, ['createdat' => 'createdAt', 'fullname' => 'fullName', 'id' => 'id']),
            request: $request,
            response: $response,
        );
    }

    /**
     * Submit the ranking of the current user.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['POST'],
        title: 'Submit the ranking of the current user',
        description: 'The ranking contains all statements of the page. A participant has one response per page: a repeated '
            . 'submission replaces the previous ranking.',
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'itemIds' => new list_of(new field(param::INT), 'Ids of all statements, the first one on the first place.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 201,
                description: 'The response has been stored.',
                content: [new json_media_type(schema: new \mootimetertool_ranking\route\schema\response())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
            new \mod_mootimeter\route\response\conflict_response(),
            new \mod_mootimeter\route\response\validation_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\respond(),
    )]
    public function create_response(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking');
        $ranking = new ranking();

        $itemids = array_map(
            fn($id): int => $ranking->resolve_item_id($access, (int) $id),
            (array) (api_util::get_body($request)['itemIds'] ?? [])
        );
        $stored = $ranking->submit_response($mootimeterpage, $itemids);

        return api_util::created(
            $request,
            $response,
            $ranking->export_responses($access, [$stored])[0],
            [self::class, 'get_response'],
            ['pageId' => $mootimeterpage->id, 'responseId' => $ranking->export_response_id($mootimeterpage, $stored['id'])],
        );
    }

    /**
     * Get a response.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/{responseId}',
        method: ['GET'],
        title: 'Get a response',
        description: 'Participants can only get their own response. They get the number of correctly placed statements '
            . 'only once they may see the results.',
        pathtypes: [new path_parameter(name: 'responseId', type: param::INT, description: 'Id of the response.')],
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_ranking\route\schema\response())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_response(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        $access = access::for_tool_page($mootimeterpage, 'ranking');
        return new payload_response(
            payload: (new ranking())->export_responses($access, [static::get_accessible_response($access, $request)])[0],
            request: $request,
            response: $response,
        );
    }

    /**
     * Delete a response.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        path: '/{responseId}',
        method: ['DELETE'],
        title: 'Delete a response',
        description: 'Moderators can delete every response, participants their own while the submission is open.',
        pathtypes: [new path_parameter(name: 'responseId', type: param::INT, description: 'Id of the response.')],
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        responses: [
            new \core\router\response\empty_response(),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
            new \mod_mootimeter\route\response\conflict_response(),
        ],
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\respond(),
    )]
    public function delete_response(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking')->require_submission_open_for_participants();

        (new ranking())->delete_response($mootimeterpage, static::get_accessible_response($access, $request));

        return api_util::no_content($response);
    }
}
