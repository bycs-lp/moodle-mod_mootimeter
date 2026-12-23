var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Up and down vote buttons of a statement and the remaining votes, used by participants and moderators.
 *
 * @module     mootimetertool_ranking/votes
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { put } from "@moodle/lms/mod_mootimeter/lib/api";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { plainText } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT, fill } from "./types";
const isOwnBlocked = /* @__PURE__ */ __name((item, data, isModerator) => item.isOwn && !data.allowOwnVotes && !isModerator, "isOwnBlocked");
function VoteButtons({ page, data, item, isModerator, refresh, onProblem }) {
  const s = useStrings(COMPONENT, ["voteup", "votedown", "ownitem", "score"]);
  const vote = /* @__PURE__ */ __name(async (value) => {
    try {
      await put(COMPONENT, `/pages/${page.id}/items/${item.id}/vote`, { value: item.myVote === value ? 0 : value });
      onProblem(null);
      refresh();
    } catch (error) {
      onProblem(error);
    }
  }, "vote");
  const ownblocked = isOwnBlocked(item, data, isModerator);
  const button = /* @__PURE__ */ __name((value) => {
    const label = value > 0 ? s.voteup : s.votedown;
    const left = value > 0 ? data.upvotesLeft : data.downvotesLeft;
    const pressed = item.myVote === value;
    return /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: `btn btn-sm ${pressed ? "btn-primary" : "btn-outline-primary"}`,
        title: ownblocked ? s.ownitem : label,
        "aria-label": `${label}: ${plainText(item.textHtml)}`,
        "aria-pressed": pressed,
        disabled: !page.submissionOpen || ownblocked || !pressed && left === 0,
        onClick: () => vote(value),
        children: /* @__PURE__ */ jsxDEV("i", { className: `icon fa ${value > 0 ? "fa-thumbs-up" : "fa-thumbs-down"}`, "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
          lineNumber: 85,
          columnNumber: 17
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
        lineNumber: 76,
        columnNumber: 13
      },
      this
    );
  }, "button");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    item.score !== null && /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-score", title: s.score, children: item.score }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
      lineNumber: 92,
      columnNumber: 37
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-buttons gap-1", children: [
      button(1),
      button(-1)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
      lineNumber: 93,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
    lineNumber: 91,
    columnNumber: 9
  }, this);
}
__name(VoteButtons, "VoteButtons");
function VotesLeft({ data }) {
  const s = useStrings(COMPONENT, ["upvotesleft", "downvotesleft"]);
  return /* @__PURE__ */ jsxDEV("p", { className: "small", "aria-live": "polite", "data-region": "votesleft", children: [
    data.upvotesLeft !== null && fill(s.upvotesleft, data.upvotesLeft),
    data.upvotesLeft !== null && data.downvotesLeft !== null && " \xB7 ",
    data.downvotesLeft !== null && fill(s.downvotesleft, data.downvotesLeft)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/votes.tsx",
    lineNumber: 114,
    columnNumber: 9
  }, this);
}
__name(VotesLeft, "VotesLeft");
export {
  VoteButtons,
  VotesLeft,
  isOwnBlocked
};
//# sourceMappingURL=votes.dev.js.map
