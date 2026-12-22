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
use core\router\schema\parameters\path_parameter;
use core\router\schema\parameters\query_parameter;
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
use mod_mootimeter\route\schema\collection;
use mod_mootimeter\route\schema\field;
use mootimetertool_qanda\qanda;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * The questions of a Q&A page and the votes of the current user.
 *
 * @package    mootimetertool_qanda
 * @copyright  2026, ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
#[route(
    path: '/pages/{pageId}/questions',
    pathtypes: [new \mod_mootimeter\route\parameters\path_page()],
)]
class questions {
    /** @var string[] Filters of the list by status. */
    const STATUS_FILTERS = ['visible', 'open', 'answered', 'hidden', 'all'];

    /**
     * Get a question the current user may see: moderators all, participants the visible ones.
     *
     * @param access $access
     * @param ServerRequestInterface $request
     * @return \stdClass
     * @throws \mod_mootimeter\exception\not_found_exception
     */
    protected static function get_visible_question(access $access, ServerRequestInterface $request): \stdClass {
        $questionid = (int) $request->getAttribute('questionId');
        $qanda = new qanda();
        $questions = $qanda->get_visible_questions($access);
        $question = $questions[$qanda->resolve_question_id($access->get_page(), $questionid, array_keys($questions))] ?? null;
        if (!$question || (!$access->ismoderator && !empty($question->hidden))) {
            throw new \mod_mootimeter\exception\not_found_exception('questionnotfound', 'mootimetertool_qanda', $questionid);
        }
        return $question;
    }

    /**
     * Require that the current user may change or delete the question: moderators always, authors while the submission
     * is open.
     *
     * @param access $access
     * @param \stdClass $question
     * @throws forbidden_exception|conflict_exception
     */
    protected static function require_author_or_moderator(access $access, \stdClass $question): void {
        global $USER;

        if ($access->ismoderator) {
            return;
        }
        if ((int) $question->usermodified !== (int) $USER->id) {
            throw new forbidden_exception('nopermissions', 'error', get_capability_string('mod/mootimeter:moderator'));
        }
        $access->require_submission_open_for_participants();
    }

    /**
     * List the questions of a page.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['GET'],
        title: 'List the questions of a page',
        description: 'Pinned questions come first, answered ones last. Only moderators get hidden questions. In the '
            . 'anonymous mode the names are replaced by a placeholder, the times are omitted and the order by time is not '
            . 'available.',
        queryparams: [
            new \mod_mootimeter\route\parameters\query_page(),
            new \mod_mootimeter\route\parameters\query_pagesize(),
            new query_parameter(
                name: 'order',
                type: param::ALPHA,
                description: 'Order by votes (top) or by time (new).',
                default: qanda::ORDER_TOP,
            ),
            new query_parameter(
                name: 'status',
                type: param::ALPHA,
                description: 'Only visible (default, open and answered), open, answered, hidden (moderators only) or all '
                    . 'questions.',
                default: 'visible',
            ),
        ],
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new collection(new \mootimetertool_qanda\route\schema\question()))],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_questions(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        $qanda = new qanda();
        $params = $request->getQueryParams();
        $order = ($params['order'] ?? '') === qanda::ORDER_NEW ? qanda::ORDER_NEW : qanda::ORDER_TOP;
        $status = in_array($params['status'] ?? '', self::STATUS_FILTERS, true) ? $params['status'] : 'visible';

        $filter = match ($status) {
            'visible' => fn(\stdClass $q): bool => empty($q->hidden),
            'open' => fn(\stdClass $q): bool => empty($q->hidden) && (int) $q->status === qanda::STATUS_OPEN,
            'answered' => fn(\stdClass $q): bool => empty($q->hidden) && (int) $q->status === qanda::STATUS_ANSWERED,
            'hidden' => fn(\stdClass $q): bool => $access->ismoderator && !empty($q->hidden),
            'all' => fn(\stdClass $q): bool => $access->ismoderator || empty($q->hidden),
        };
        $questions = $qanda->sort_questions($mootimeterpage, array_filter($qanda->get_visible_questions($access), $filter), $order);

        return new payload_response(
            payload: api_util::collection($request, $qanda->export_questions($access, $questions)),
            request: $request,
            response: $response,
        );
    }

    /**
     * Ask a question.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        method: ['POST'],
        title: 'Ask a question',
        description: 'The question is visible to all participants at once.',
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'text' => new field(param::RAW, 'The question, HTML tags are removed.', true),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 201,
                description: 'The question has been stored.',
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\question())],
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
    public function create_question(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        $qanda = new qanda();

        $question = $qanda->submit_question($mootimeterpage, (string) (api_util::get_body($request)['text'] ?? ''));

        return api_util::created(
            $request,
            $response,
            $qanda->export_questions($access, [$question])[0],
            [self::class, 'get_question'],
            ['pageId' => $mootimeterpage->id, 'questionId' => $qanda->export_question_id($mootimeterpage, (int) $question->id)],
        );
    }

    /**
     * Get a question.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/{questionId}',
        method: ['GET'],
        title: 'Get a question',
        description: 'Only moderators get hidden questions.',
        pathtypes: [new path_parameter(name: 'questionId', type: param::INT, description: 'Id of the question.')],
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\question())],
            ),
            new \mod_mootimeter\route\response\unauthenticated_response(),
            new \mod_mootimeter\route\response\forbidden_response(),
            new \mod_mootimeter\route\response\not_found_response(),
        ],
    )]
    #[scopeset(new \mod_mootimeter\route\scope\mootimeter\read())]
    public function get_question(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        return new payload_response(
            payload: (new qanda())->export_questions($access, [static::get_visible_question($access, $request)])[0],
            request: $request,
            response: $response,
        );
    }

    /**
     * Change a question.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/{questionId}',
        method: ['PATCH'],
        title: 'Change a question',
        description: 'Moderators answer, hide, pin and edit questions. Authors can only edit the text of their questions '
            . 'without votes while the submission is open.',
        pathtypes: [new path_parameter(name: 'questionId', type: param::INT, description: 'Id of the question.')],
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'text' => new field(param::RAW, 'The question, HTML tags are removed.'),
                    'answered' => new field(param::BOOL, 'Whether the question has been answered.'),
                    'hidden' => new field(param::BOOL, 'Whether the question is hidden from participants.'),
                    'pinned' => new field(param::BOOL, 'Whether the question is shown first.'),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\question())],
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
        new \mod_mootimeter\route\scope\mootimeter\write(),
    )]
    #[scopeset(
        new \mod_mootimeter\route\scope\mootimeter\read(),
        new \mod_mootimeter\route\scope\mootimeter\respond(),
    )]
    public function update_question(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        global $DB;

        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        $changes = array_intersect_key(api_util::get_body($request), array_flip(['text', 'answered', 'hidden', 'pinned']));
        if (!$access->ismoderator) {
            if (array_diff(array_keys($changes), ['text'])) {
                throw new forbidden_exception('nopermissions', 'error', get_capability_string('mod/mootimeter:moderator'));
            }
        }
        $qanda = new qanda();

        $update = function () use ($DB, $access, $qanda, $mootimeterpage, $request, $changes): void {
            // Loaded and checked under the lock, the question may be hidden or the submission closed meanwhile.
            $question = static::get_visible_question($access, $request);
            static::require_author_or_moderator($access, $question);
            // Votes for a changed question would support something else. Votes of all groups count, also the ones the
            // author does not see.
            if (!$access->ismoderator && $DB->record_exists('mootimetertool_qanda_votes', ['questionid' => $question->id])) {
                throw new conflict_exception('questionhasvotes', 'mootimetertool_qanda');
            }
            $qanda->update_question($mootimeterpage, $question, $changes);
        };
        api_util::change_page($request, $mootimeterpage, $update, false);
        // Reloaded with the votes of the groups the user may see, the stored sum contains all groups.
        $question = static::get_visible_question($access, $request);

        return new payload_response(
            payload: $qanda->export_questions($access, [$question])[0],
            request: $request,
            response: $response,
        );
    }

    /**
     * Delete a question with its votes.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return ResponseInterface
     */
    #[route(
        path: '/{questionId}',
        method: ['DELETE'],
        title: 'Delete a question',
        description: 'Moderators can delete every question, authors their own while the submission is open.',
        pathtypes: [new path_parameter(name: 'questionId', type: param::INT, description: 'Id of the question.')],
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
    public function delete_question(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): ResponseInterface {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'qanda');

        // Loaded and checked under the lock, the question may be hidden or the submission closed meanwhile.
        api_util::change_page($request, $mootimeterpage, function () use ($access, $mootimeterpage, $request): void {
            $question = static::get_visible_question($access, $request);
            static::require_author_or_moderator($access, $question);
            (new qanda())->delete_question($mootimeterpage, $question);
        }, false);

        return api_util::no_content($response);
    }

    /**
     * Set the number of votes of the current user for a question.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param \stdClass $mootimeterpage
     * @return payload_response
     */
    #[route(
        path: '/{questionId}/vote',
        method: ['PUT'],
        title: 'Vote for a question',
        description: 'Sets the number of votes of the current user for the question, 0 withdraws them. Participants can '
            . 'not vote for answered or hidden questions and, unless the page allows it or they moderate, for their own '
            . 'ones. The votes are limited per question and per page.',
        pathtypes: [new path_parameter(name: 'questionId', type: param::INT, description: 'Id of the question.')],
        headerparams: [new \mod_mootimeter\route\parameters\header_sesskey()],
        requestbody: new request_body(
            content: new payload_response_type(
                schema: new schema_object(content: [
                    'weight' => new field(param::INT, 'Number of votes for the question.', true),
                ]),
            ),
            required: true,
        ),
        responses: [
            new response(
                statuscode: 200,
                content: [new json_media_type(schema: new \mootimetertool_qanda\route\schema\question())],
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
    public function vote(
        ServerRequestInterface $request,
        ResponseInterface $response,
        \stdClass $mootimeterpage,
    ): payload_response {
        api_util::require_sesskey($request);
        $access = access::for_tool_page($mootimeterpage, 'qanda');
        $qanda = new qanda();

        $qanda->vote(
            $mootimeterpage,
            static::get_visible_question($access, $request),
            (int) (api_util::get_body($request)['weight'] ?? 0),
            $access->ismoderator
        );

        // Reloaded with the votes of the groups the user may see, the stored sum contains all groups.
        return new payload_response(
            payload: $qanda->export_questions($access, [static::get_visible_question($access, $request)])[0],
            request: $request,
            response: $response,
        );
    }
}
