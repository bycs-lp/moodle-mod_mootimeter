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
use mod_mootimeter\exception\conflict_exception;
use mod_mootimeter\exception\forbidden_exception;
use mod_mootimeter\local\access;
use mod_mootimeter\route\api_util;
use mod_mootimeter\route\schema\field;
use mootimetertool_ranking\ranking;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * The statements of a ranking page: moderators add and correct them, participants suggest them in the collection phase
 * and vote them up and down.
 *
 * @package    mootimetertool_ranking
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[route(
    path: '/pages/{pageId}/items',
    pathtypes: [new \mod_mootimeter\route\parameters\path_page()],
)]
class items {
    /**
     * Export a statement for the current user.
     *
     * @param \stdClass $item
     * @param access $access
     * @return array
     */
    protected static function export(\stdClass $item, access $access): array {
        return (new ranking())->export_item($item, $access) + ['myVote' => 0, 'score' => null];
    }

    /**
     * Add or suggest a statement.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['POST'],
        title: 'Add or suggest a statement',
        description: 'Moderators add statements at the end of the list until rankings exist. Participants suggest '
            . 'statements in the collection phase, limited per participant. A statement that exists already, ignoring the '
            . 'case, is rejected.',
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'text' => new field(param::RAW, 'The statement, HTML tags are removed.', true),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 201,
                description: 'The statement has been stored.',
                content: [new json_media_type(schema: new \mootimetertool_ranking\route\schema\item())],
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
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\respond(),
    )]
    public function create_item(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking');
        $ranking = new ranking();
        $text = (string) (api_util::get_body($request)['text'] ?? '');

        // Suggestions of participants do not depend on the version of the page the participant loaded.
        $item = api_util::change_page(
            $request,
            $mootimeterpage,
            fn() => $access->ismoderator
                ? $ranking->add_item($mootimeterpage, $text, $access)
                : $ranking->suggest_item($mootimeterpage, $text, $access),
            $access->ismoderator,
        );

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response->withStatus(201), $mootimeterpage);
        return new payload_response(
            payload: self::export($item, $access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Correct the text of a statement.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/{itemId}',
        method: ['PATCH'],
        title: 'Correct a statement',
        description: 'Only moderators can change statements, also once rankings exist.',
        pathtypes: [new path_parameter(name: 'itemId', type: param::INT, description: 'Id of the statement.')],
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'text' => new field(param::RAW, 'The statement, HTML tags are removed.', true),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_ranking\route\schema\item())],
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
    public function update_item(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking')->require_moderator();
        $ranking = new ranking();
        $item = $ranking->get_item_for($access, (int) $request->getAttribute('itemId'));
        $text = (string) (api_util::get_body($request)['text'] ?? '');

        $item = api_util::change_page($request, $mootimeterpage, fn() => $ranking->update_item($mootimeterpage, $item, $text));

        // The entity tag is read before the payload, so it is never newer than the exported data.
        $response = api_util::with_page_etag($response, $mootimeterpage);
        return new payload_response(
            payload: self::export($item, $access),
            request: $request,
            response: $response,
        );
    }

    /**
     * Vote a statement up or down.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        path: '/{itemId}/vote',
        method: ['PUT'],
        title: 'Vote a statement up or down',
        description: 'Sets the vote of the current user on pages ranked by votes, limited by the up and down votes per '
            . 'participant. Participants can only vote for their own suggestions if the page allows it, moderators always.',
        pathtypes: [new path_parameter(name: 'itemId', type: param::INT, description: 'Id of the statement.')],
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'value' => new field(param::INT, '1 for up, -1 for down, 0 to withdraw the vote.', true),
                ]),
            ),
            required: true,
        ),
        responses: [
            new \core\router\response\empty_response(),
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
    public function vote(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking');
        $ranking = new ranking();
        $item = $ranking->get_item_for($access, (int) $request->getAttribute('itemId'));

        $ranking->vote($mootimeterpage, $item, (int) (api_util::get_body($request)['value'] ?? 0), $access->ismoderator);

        return api_util::no_content($response);
    }

    /**
     * Delete a statement.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        path: '/{itemId}',
        method: ['DELETE'],
        title: 'Delete a statement',
        description: 'Moderators delete every statement, participants their own suggestions while the submission is open '
            . 'and the page collects statements. Statements can not be deleted once rankings exist.',
        pathtypes: [new path_parameter(name: 'itemId', type: param::INT, description: 'Id of the statement.')],
        headerparams: [
            new \mod_mootimeter\route\parameters\header_sesskey(),
            new \mod_mootimeter\route\parameters\header_if_match(),
        ],
        responses: [
            new \core\router\response\empty_response(),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\precondition_failed_response(),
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
    public function delete_item(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        global $USER;

        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'ranking');
        $ranking = new ranking();
        $item = $ranking->get_item_for($access, (int) $request->getAttribute('itemId'));
        if (!$access->ismoderator && (empty($item->suggested) || (int) $item->usermodified !== (int) $USER->id)) {
            throw new forbidden_exception('nopermissions', 'error', get_capability_string('mod/mootimeter:moderator'));
        }

        // The state is checked while holding the lock, the moderator may close the submission meanwhile.
        $delete = function () use ($access, $ranking, $mootimeterpage, $item): void {
            if (!$access->ismoderator) {
                $access->require_submission_open_for_participants();
                if ($ranking->get_phase($mootimeterpage) !== ranking::PHASE_COLLECT) {
                    throw new conflict_exception('notcollecting', 'mootimetertool_ranking');
                }
            }
            $ranking->delete_item($mootimeterpage, $item);
        };
        api_util::change_page($request, $mootimeterpage, $delete, $access->ismoderator);

        return api_util::no_content($response, $mootimeterpage);
    }
}
