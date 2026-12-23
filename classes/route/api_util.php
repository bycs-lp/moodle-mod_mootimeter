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

namespace mod_mootimeter\route;

use core\exception\invalid_parameter_exception;
use core\router\schema\response\payload_response;
use core\router\scope\scopeset;
use core\router\util;
use mod_mootimeter\exception\forbidden_exception;
use mod_mootimeter\exception\precondition_failed_exception;
use mod_mootimeter\exception\validation_exception;
use mod_mootimeter\helper;
use mod_mootimeter\local\access;
use mod_mootimeter\toolhelper;
use mod_mootimeter\route\parameters\header_if_match;
use mod_mootimeter\route\parameters\header_sesskey;
use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;

/**
 * Functions shared by the REST API routes of mod_mootimeter and its tools.
 *
 * @package    mod_mootimeter
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
final class api_util {
    /** @var int Default number of items per page of a collection. */
    const DEFAULT_PAGE_SIZE = 25;

    /** @var int Maximum number of items per page of a collection. */
    const MAX_PAGE_SIZE = 100;

    /** @var \WeakMap|null Entity tag of each changed page record as committed by this request, see {@see self::change_page()}. */
    private static ?\WeakMap $changedetags = null;

    /**
     * Require the session key for requests authenticated by the session cookie.
     *
     * Token authenticated requests carry the granted scopes and need no session key.
     *
     * @param ServerRequestInterface $request
     * @throws forbidden_exception
     */
    public static function require_sesskey(ServerRequestInterface $request): void {
        if ($request->getAttribute(scopeset::GRANTED_SCOPES) !== null) {
            return;
        }
        if (!util::confirm_sesskey($request, $request->getHeaderLine(header_sesskey::NAME))) {
            throw new forbidden_exception('invalidsesskey', 'error');
        }
    }

    /**
     * Get the entity tag of the settings of a page: it changes whenever the page, its settings or the tool specific
     * data moderators edit change.
     *
     * @param \stdClass $page
     * @return string
     */
    public static function get_page_etag(\stdClass $page): string {
        return '"' . (new helper())->get_data_changed((int) $page->id, helper::CHANGE_SETTINGS) . '"';
    }

    /**
     * Reject a change if the client loaded an outdated version of the page, see {@see header_if_match}.
     *
     * @param ServerRequestInterface $request
     * @param \stdClass $page
     * @throws precondition_failed_exception
     */
    public static function require_if_match(ServerRequestInterface $request, \stdClass $page): void {
        if (!self::matches_page($request, $page)) {
            throw new precondition_failed_exception('pagechanged', 'mod_mootimeter');
        }
    }

    /**
     * Whether the client loaded the current version of the page, also true if the request does not name a version.
     *
     * @param ServerRequestInterface $request
     * @param \stdClass $page
     * @return bool
     */
    private static function matches_page(ServerRequestInterface $request, \stdClass $page): bool {
        $expected = trim($request->getHeaderLine(header_if_match::NAME));
        return $expected === '' || $expected === '*' || $expected === self::get_page_etag($page);
    }

    /**
     * Change a page: check the If-Match header and write in one transaction, while holding the lock of the page.
     *
     * The lock serialises the changes of moderators and the submissions of participants, so a check of the revision,
     * of existing answers or of the statements of a page stays valid until the change is committed.
     *
     * The entity tag of the committed change is taken while still holding the lock and used by
     * {@see self::with_page_etag()} for the same page record: a change of somebody else after the lock is released
     * must not be covered by the entity tag the client gets together with the result of its change. The same applies to a
     * change before: unchecked changes of an outdated page get no entity tag, so the next checked change is rejected.
     *
     * @param ServerRequestInterface $request
     * @param \stdClass $page
     * @param callable $change
     * @param bool $checkifmatch whether the If-Match header is checked
     * @return mixed the result of the change
     */
    public static function change_page(
        ServerRequestInterface $request,
        \stdClass $page,
        callable $change,
        bool $checkifmatch = true,
    ): mixed {
        return helper::with_lock(helper::page_lock_key((int) $page->id), function () use ($request, $page, $change, $checkifmatch) {
            (new helper())->require_page($page);
            if ($checkifmatch) {
                self::require_if_match($request, $page);
            }
            $uptodate = self::matches_page($request, $page);
            $result = (new helper())->transaction($change);
            self::$changedetags ??= new \WeakMap();
            self::$changedetags[$page] = $uptodate ? self::get_page_etag($page) : '';
            return $result;
        });
    }

    /**
     * Add the entity tag of a page to a response.
     *
     * After a change of the page by this request it is the entity tag of the committed change, see
     * {@see self::change_page()}.
     *
     * @param ResponseInterface $response
     * @param \stdClass $page
     * @return ResponseInterface
     */
    public static function with_page_etag(ResponseInterface $response, \stdClass $page): ResponseInterface {
        $etag = self::$changedetags[$page] ?? self::get_page_etag($page);
        return $etag === '' ? $response : $response->withHeader('ETag', $etag);
    }

    /**
     * Get a collection of the answers or responses of a page.
     *
     * In the anonymous mode the requested sort order is ignored and the items get a pseudo-random order, the order of
     * submission must stay hidden.
     *
     * @param ServerRequestInterface $request
     * @param toolhelper $tool
     * @param \stdClass $page
     * @param array[] $items exported answers or responses with the key id
     * @param array $sortfields sort field of the request => key of the items
     * @return array see {@see self::collection()}
     */
    public static function answer_collection(
        ServerRequestInterface $request,
        toolhelper $tool,
        \stdClass $page,
        array $items,
        array $sortfields,
    ): array {
        if ($tool->is_anonymous($page)) {
            $items = $tool->order_anonymously($page, $items, fn(array $item): int => $item['id']);
            $request = $request->withQueryParams(array_diff_key($request->getQueryParams(), ['sort' => true]));
        }
        return self::collection($request, $items, $sortfields);
    }

    /**
     * Require that the current user may access an answer: moderators the answers of the groups they may see,
     * participants their own.
     *
     * Guests share one account, so an answer of a guest belongs to no single guest.
     *
     * @param access $access
     * @param int $userid author of the answer
     * @throws forbidden_exception
     */
    public static function require_own_or_moderator(access $access, int $userid): void {
        global $USER;

        $visible = $access->get_visible_userids();
        $own = $userid === (int) $USER->id && !isguestuser();
        if (!$own && (!$access->ismoderator || ($visible !== null && !in_array($userid, $visible, true)))) {
            throw new forbidden_exception('nopermissions', 'error', get_capability_string('mod/mootimeter:moderator'));
        }
    }

    /**
     * Get the parsed JSON body of the request.
     *
     * @param ServerRequestInterface $request
     * @return array
     */
    public static function get_body(ServerRequestInterface $request): array {
        return (array) $request->getParsedBody();
    }

    /**
     * Get a list from the JSON body that replaces stored data.
     *
     * The list has to be sent, an incomplete request would delete everything otherwise.
     *
     * @param ServerRequestInterface $request
     * @param string $field
     * @return array
     * @throws validation_exception
     */
    public static function get_required_list(ServerRequestInterface $request, string $field): array {
        $list = self::get_body($request)[$field] ?? null;
        if (!is_array($list)) {
            throw new validation_exception('err_required', 'core_form', null, [
                ['field' => $field, 'message' => get_string('err_required', 'core_form')],
            ]);
        }
        return $list;
    }

    /**
     * Return a 201 response with the location and the representation of the created resource.
     *
     * @param ServerRequestInterface $request
     * @param ResponseInterface $response
     * @param array $payload Representation of the created resource.
     * @param array $callable Route of the created resource.
     * @param array $params Path parameters of the route.
     * @return payload_response
     */
    public static function created(
        ServerRequestInterface $request,
        ResponseInterface $response,
        array $payload,
        array $callable,
        array $params,
    ): payload_response {
        $location = util::get_path_for_callable($callable, array_map('strval', $params))->out(false);
        return new payload_response(
            payload: $payload,
            request: $request,
            response: $response->withStatus(201)->withHeader('Location', $location),
        );
    }

    /**
     * Return a 204 response.
     *
     * @param ResponseInterface $response
     * @param \stdClass|null $page the changed page, its new entity tag is added
     * @return ResponseInterface
     */
    public static function no_content(ResponseInterface $response, ?\stdClass $page = null): ResponseInterface {
        return $page ? self::with_page_etag($response->withStatus(204), $page) : $response->withStatus(204);
    }

    /**
     * Sort and paginate the items of a collection according to the query parameters page, pagesize and sort.
     *
     * @param ServerRequestInterface $request
     * @param array $items All items of the collection.
     * @param array $sortfields Sort field of the query => item key.
     * @return array with the keys items and pagination
     * @throws invalid_parameter_exception if the sort order contains unknown fields
     */
    public static function collection(ServerRequestInterface $request, array $items, array $sortfields = []): array {
        $params = $request->getQueryParams();
        $items = self::sort(array_values($items), (string) ($params['sort'] ?? ''), $sortfields);

        $page = max(1, (int) ($params['page'] ?? 1));
        $pagesize = min(self::MAX_PAGE_SIZE, max(1, (int) ($params['pagesize'] ?? self::DEFAULT_PAGE_SIZE)));

        return [
            'items' => array_slice($items, ($page - 1) * $pagesize, $pagesize),
            'pagination' => [
                'page' => $page,
                'pageSize' => $pagesize,
                'totalItems' => count($items),
            ],
        ];
    }

    /**
     * Sort a list of items.
     *
     * @param array $items
     * @param string $sort Comma separated sort fields, descending ones prefixed with a minus.
     * @param array $sortfields Sort field of the query => item key.
     * @return array
     * @throws invalid_parameter_exception if the sort order contains unknown fields
     */
    private static function sort(array $items, string $sort, array $sortfields): array {
        $criteria = [];
        foreach (array_filter(array_map('trim', explode(',', $sort))) as $field) {
            $descending = str_starts_with($field, '-');
            $field = ltrim($field, '-');
            if (!array_key_exists($field, $sortfields)) {
                throw new invalid_parameter_exception('Unknown sort field: ' . $field);
            }
            $criteria[] = [$sortfields[$field], $descending ? -1 : 1];
        }
        if (!$criteria) {
            return $items;
        }

        usort($items, function (array $a, array $b) use ($criteria): int {
            foreach ($criteria as [$key, $direction]) {
                $result = is_string($a[$key])
                    ? strcmp(\core_text::strtolower($a[$key]), \core_text::strtolower($b[$key]))
                    : $a[$key] <=> $b[$key];
                if ($result !== 0) {
                    return $result * $direction;
                }
            }
            return 0;
        });
        return $items;
    }

    /**
     * Format a time with the language and the time zone of the current user, like the rest of Moodle shows times.
     *
     * @param int $timestamp
     * @return string
     */
    public static function format_userdate(int $timestamp): string {
        return userdate($timestamp, get_string('strftimedatetimeshortaccurate', 'core_langconfig'));
    }

    /**
     * Format a timestamp as ISO 8601 date and time in the timezone of the current user.
     *
     * @param int $timestamp
     * @return string
     */
    public static function format_datetime(int $timestamp): string {
        return (new \DateTimeImmutable('@' . $timestamp))
            ->setTimezone(\core_date::get_user_timezone_object())
            ->format(DATE_ATOM);
    }
}
