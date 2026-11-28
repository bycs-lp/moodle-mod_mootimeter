var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Card of a question with votes and moderation.
 *
 * @module     mootimetertool_qanda/card
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { patch, remove } from "@moodle/lms/mod_mootimeter/lib/api";
import { TransparentButton } from "@moodle/lms/mod_mootimeter/lib/components";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { confirmDelete, displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT } from "./types";
const STRINGS = [
  "answered",
  "pinned",
  "hidden",
  "yourquestion",
  "votes",
  "vote",
  "unvote",
  "addvote",
  "removevote",
  "markanswered",
  "markopen",
  "pin",
  "unpin",
  "hide",
  "show",
  "deletequestion",
  "deletequestion_confirm",
  "ownquestion",
  "questionclosed",
  "novotesleft"
];
const blockedReason = /* @__PURE__ */ __name((question, s, canVote, allowOwnVotes) => {
  if (question.isOwn && !allowOwnVotes) {
    return s.ownquestion;
  }
  if (question.answered) {
    return s.questionclosed;
  }
  return canVote ? "" : s.novotesleft;
}, "blockedReason");
function Votes({ question, s, votable, votesPerQuestion, canVote, allowOwnVotes, onVote }) {
  const multiple = votable && votesPerQuestion > 1;
  const blocked = blockedReason(question, s, canVote, allowOwnVotes);
  const closed = question.isOwn && !allowOwnVotes || question.answered;
  let toggleTitle = question.myWeight ? s.unvote : s.vote;
  if (blocked && (closed || !question.myWeight)) {
    toggleTitle = blocked;
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-qanda-votes", "aria-label": `${question.votes} ${s.votes}`, children: [
    multiple && /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: "btn btn-link p-0",
        title: blocked || s.addvote,
        "aria-label": `${s.addvote}: ${question.text}`,
        disabled: Boolean(blocked) || question.myWeight >= votesPerQuestion,
        onClick: () => onVote?.(question, question.myWeight + 1),
        children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-caret-up fa-light", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 96,
          columnNumber: 21
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 88,
        columnNumber: 17
      },
      this
    ),
    votable && !multiple && /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: `btn btn-sm ${question.myWeight ? "btn-primary" : "btn-outline-primary"}`,
        title: toggleTitle,
        "aria-label": `${s.vote}: ${question.text}`,
        "aria-pressed": question.myWeight > 0,
        disabled: closed || Boolean(blocked) && question.myWeight === 0,
        onClick: () => onVote?.(question, question.myWeight ? 0 : 1),
        children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-thumbs-up fa-light", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 109,
          columnNumber: 21
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 100,
        columnNumber: 17
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-qanda-votecount", "data-region": "votes", children: question.votes }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 112,
      columnNumber: 13
    }, this),
    multiple && /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: "btn btn-link p-0",
        title: s.removevote,
        "aria-label": `${s.removevote}: ${question.text}`,
        disabled: closed || question.myWeight === 0,
        onClick: () => onVote?.(question, question.myWeight - 1),
        children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-caret-down fa-light", "aria-hidden": "true" }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 122,
          columnNumber: 21
        }, this)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 114,
        columnNumber: 17
      },
      this
    ),
    multiple && question.myWeight > 0 && /* @__PURE__ */ jsxDEV("span", { className: "small text-body-secondary", "data-region": "myweight", children: [
      "+",
      question.myWeight
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 126,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
    lineNumber: 86,
    columnNumber: 9
  }, this);
}
__name(Votes, "Votes");
function Actions({ pageId, question, s, isModerator, onChanged }) {
  const path = `/pages/${pageId}/questions/${question.id}`;
  const change = /* @__PURE__ */ __name((body) => {
    patch(COMPONENT, path, body).then(() => onChanged?.()).catch(displayError);
  }, "change");
  const deleteQuestion = /* @__PURE__ */ __name(async () => {
    if (await confirmDelete(s.deletequestion, s.deletequestion_confirm)) {
      remove(COMPONENT, path).then(() => onChanged?.()).catch(displayError);
    }
  }, "deleteQuestion");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-qanda-actions", children: [
    isModerator && /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(
        TransparentButton,
        {
          icon: question.answered ? "fa-undo" : "fa-check",
          title: question.answered ? s.markopen : s.markanswered,
          className: "text-body",
          onClick: () => change({ answered: !question.answered })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 161,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        TransparentButton,
        {
          icon: "fa-thumb-tack",
          title: question.pinned ? s.unpin : s.pin,
          className: question.pinned ? "text-warning" : "text-body",
          onClick: () => change({ pinned: !question.pinned })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 167,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        TransparentButton,
        {
          icon: question.hidden ? "fa-eye" : "fa-eye-slash",
          title: question.hidden ? s.show : s.hide,
          className: "text-body",
          onClick: () => change({ hidden: !question.hidden })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 173,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 160,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(TransparentButton, { icon: "fa-trash", title: s.deletequestion, className: "text-body", onClick: deleteQuestion }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 181,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
    lineNumber: 158,
    columnNumber: 9
  }, this);
}
__name(Actions, "Actions");
const startsAnswered = /* @__PURE__ */ __name((questions, index) => index > 0 && questions[index].answered && !questions[index - 1].answered, "startsAnswered");
function AnsweredSeparator() {
  return /* @__PURE__ */ jsxDEV("li", { className: "mootimetertool-qanda-separator", role: "separator", "aria-hidden": "true" }, void 0, false, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
    lineNumber: 202,
    columnNumber: 12
  }, this);
}
__name(AnsweredSeparator, "AnsweredSeparator");
function QuestionCard(props) {
  const { pageId, question, isModerator = false, canDeleteOwn = false, votesPerQuestion = 1, canVote = false } = props;
  const { allowOwnVotes = false } = props;
  const { onVote, onChanged, large = false } = props;
  const s = useStrings(COMPONENT, STRINGS);
  const classes = ["mootimetertool-qanda-card"];
  if (large) {
    classes.push("mootimetertool-qanda-card-large");
  }
  if (question.pinned) {
    classes.push("mootimetertool-qanda-pinned");
  }
  if (question.hidden) {
    classes.push("mootimetertool-qanda-hidden");
  }
  if (question.answered) {
    classes.push("mootimetertool-qanda-isanswered");
  }
  return /* @__PURE__ */ jsxDEV("li", { className: classes.join(" "), "data-region": "question", "data-questionid": question.id, children: [
    /* @__PURE__ */ jsxDEV(
      Votes,
      {
        question,
        s,
        votable: Boolean(onVote),
        votesPerQuestion,
        canVote,
        allowOwnVotes,
        onVote
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 246,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-qanda-body", children: [
      /* @__PURE__ */ jsxDEV("p", { className: "mootimetertool-qanda-text", children: question.text }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 256,
        columnNumber: 17
      }, this),
      /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-qanda-meta", children: [
        question.pinned && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-warning", children: s.pinned }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 258,
          columnNumber: 41
        }, this),
        question.answered && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-success", children: s.answered }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 259,
          columnNumber: 43
        }, this),
        question.hidden && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-secondary", children: s.hidden }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 260,
          columnNumber: 41
        }, this),
        question.isOwn && /* @__PURE__ */ jsxDEV("span", { className: "badge text-bg-info", children: s.yourquestion }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 261,
          columnNumber: 40
        }, this),
        !large && /* @__PURE__ */ jsxDEV("span", { className: "small text-body-secondary", children: question.fullName }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
          lineNumber: 262,
          columnNumber: 32
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
        lineNumber: 257,
        columnNumber: 17
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 255,
      columnNumber: 13
    }, this),
    (isModerator || canDeleteOwn && question.isOwn) && /* @__PURE__ */ jsxDEV(Actions, { pageId, question, s, isModerator, onChanged }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
      lineNumber: 266,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/card.tsx",
    lineNumber: 245,
    columnNumber: 9
  }, this);
}
__name(QuestionCard, "QuestionCard");
export {
  AnsweredSeparator,
  STRINGS,
  QuestionCard as default,
  startsAnswered
};
//# sourceMappingURL=card.dev.js.map
