var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Question view of the Q&A wall: ask questions and vote for the questions of others.
 *
 * @module     mootimetertool_qanda/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import React, { useEffect, useState } from "react";
import { ApiError, post, put } from "@moodle/lms/mod_mootimeter/lib/api";
import { AnonymityHint, Loading, Notification, QuestionHeader, SubmitButton } from "@moodle/lms/mod_mootimeter/lib/components";
import {
  useCollection,
  useFocusFallback,
  useResource,
  useStrings,
  useSubmission
} from "@moodle/lms/mod_mootimeter/lib/hooks";
import { displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import QuestionCard, { AnsweredSeparator, startsAnswered } from "./card";
import { COMPONENT } from "./types";
const PAGE_SIZE = 100;
function QuestionList({ page, isModerator, answersVersion, refresh, data, order, onProblem }) {
  const s = useStrings(COMPONENT, ["noquestions"]);
  const c = useStrings("core", ["previous", "next"]);
  const status = isModerator ? "all" : "visible";
  const path = `/pages/${page.id}/questions?status=${status}&order=${order}&pagesize=${PAGE_SIZE}`;
  const questions = useCollection(COMPONENT, path, [answersVersion]);
  const [pending, setPending] = useState({});
  const key = JSON.stringify(questions?.items.map((q) => [q.id, q.votes, q.myWeight]));
  useEffect(() => setPending({}), [key]);
  if (!questions) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 65,
      columnNumber: 16
    }, this);
  }
  const vote = /* @__PURE__ */ __name(async (question, weight) => {
    setPending((current) => ({ ...current, [question.id]: weight }));
    try {
      await put(COMPONENT, `/pages/${page.id}/questions/${question.id}/vote`, { weight });
      onProblem("");
      refresh();
    } catch (error) {
      setPending((current) => Object.fromEntries(Object.entries(current).filter(([id]) => Number(id) !== question.id)));
      if (error instanceof ApiError && [409, 422].includes(error.status)) {
        onProblem(error.message);
      } else {
        displayError(error);
      }
    }
  }, "vote");
  const shown = questions.items.map((question) => question.id in pending ? { ...question, myWeight: pending[question.id], votes: question.votes + pending[question.id] - question.myWeight } : question);
  const canvote = page.submissionOpen && (data.votesLeft === null || data.votesLeft > 0);
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    !shown.length && /* @__PURE__ */ jsxDEV("p", { className: "text-body-secondary", children: s.noquestions }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 90,
      columnNumber: 31
    }, this),
    /* @__PURE__ */ jsxDEV("ul", { className: "mootimetertool-qanda-list list-unstyled", "data-region": "questions", children: shown.map((question, index) => /* @__PURE__ */ jsxDEV(React.Fragment, { children: [
      startsAnswered(shown, index) && /* @__PURE__ */ jsxDEV(AnsweredSeparator, {}, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 94,
        columnNumber: 58
      }, this),
      /* @__PURE__ */ jsxDEV(
        QuestionCard,
        {
          pageId: page.id,
          question,
          isModerator,
          canDeleteOwn: page.submissionOpen,
          votesPerQuestion: data.votesPerQuestion,
          canVote: canvote,
          allowOwnVotes: data.allowOwnVotes || isModerator,
          onVote: page.submissionOpen ? vote : void 0,
          onChanged: refresh
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 95,
          columnNumber: 25
        },
        this
      )
    ] }, question.id, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 93,
      columnNumber: 21
    }, this)) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 91,
      columnNumber: 13
    }, this),
    questions.totalPages > 1 && /* @__PURE__ */ jsxDEV("div", { className: "d-flex gap-2 justify-content-center", children: [
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          disabled: questions.page <= 1,
          onClick: () => questions.setPage(questions.page - 1),
          children: c.previous
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 112,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("span", { children: [
        questions.page,
        " / ",
        questions.totalPages
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 114,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: "btn btn-secondary btn-sm",
          disabled: questions.page >= questions.totalPages,
          onClick: () => questions.setPage(questions.page + 1),
          children: c.next
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 115,
          columnNumber: 21
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 111,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
    lineNumber: 89,
    columnNumber: 9
  }, this);
}
__name(QuestionList, "QuestionList");
function Content(props) {
  const { page, isModerator, settingsVersion, answersVersion, refresh } = props;
  const s = useStrings(COMPONENT, [
    "ask",
    "askquestion",
    "charactersleft",
    "order",
    "order_top",
    "order_new",
    "votesleft",
    "questionsleft",
    "namevisible"
  ]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion, answersVersion]);
  const [text, setText] = useState("");
  const submission = useSubmission(page.submissionOpen, page.closesAt);
  const [order, setOrder] = useState("top");
  const canask = page.submissionOpen && data !== null && (data.questionsLeft === null || data.questionsLeft > 0);
  const toolbar = useFocusFallback(canask);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 142,
      columnNumber: 16
    }, this);
  }
  const ask = /* @__PURE__ */ __name(async (e) => {
    e.preventDefault();
    if (await submission.run(() => post(COMPONENT, `/pages/${page.id}/questions`, { text }))) {
      setText("");
      refresh();
    }
  }, "ask");
  const fill = /* @__PURE__ */ __name((template, value) => template.replace("{$a}", String(value)), "fill");
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-m mootimetertool-qanda", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, children: submission.problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: submission.problem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 157,
      columnNumber: 40
    }, this) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 156,
      columnNumber: 13
    }, this),
    canask && /* @__PURE__ */ jsxDEV("form", { onSubmit: ask, className: "mootimetertool-qanda-ask", children: [
      /* @__PURE__ */ jsxDEV(
        "textarea",
        {
          className: "form-control",
          rows: 2,
          maxLength: data.maxLength,
          "aria-label": s.askquestion,
          placeholder: s.askquestion,
          value: text,
          onChange: (e) => {
            setText(e.target.value);
            submission.setProblem("");
          }
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 162,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV("div", { className: "d-flex justify-content-between align-items-center", children: [
        /* @__PURE__ */ jsxDEV("span", { className: "small text-body-secondary", "aria-live": "polite", children: [
          fill(s.charactersleft, data.maxLength - text.length),
          data.questionsLeft !== null && ` \xB7 ${fill(s.questionsleft, data.questionsLeft)}`
        ] }, void 0, true, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 175,
          columnNumber: 25
        }, this),
        /* @__PURE__ */ jsxDEV(SubmitButton, { label: s.ask, busy: submission.busy, disabled: !text.trim(), className: "mootimeter-btn" }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 179,
          columnNumber: 25
        }, this)
      ] }, void 0, true, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 174,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator, named: s.namevisible }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 181,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 161,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-qanda-toolbar", ref: toolbar, tabIndex: -1, children: [
      !page.anonymousMode && /* @__PURE__ */ jsxDEV("div", { className: "btn-group btn-group-sm", role: "group", "aria-label": s.order, children: ["top", "new"].map((value) => /* @__PURE__ */ jsxDEV(
        "button",
        {
          type: "button",
          className: `btn ${order === value ? "btn-primary" : "btn-outline-primary"}`,
          "aria-pressed": order === value,
          onClick: () => setOrder(value),
          children: s[`order_${value}`]
        },
        value,
        false,
        {
          fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
          lineNumber: 190,
          columnNumber: 29
        },
        this
      )) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 188,
        columnNumber: 21
      }, this),
      data.votesLeft !== null && /* @__PURE__ */ jsxDEV("span", { className: "small", "data-region": "votesleft", "aria-live": "polite", children: fill(s.votesleft, data.votesLeft) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
        lineNumber: 203,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 185,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(QuestionList, { ...props, data, order, onProblem: submission.setProblem }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
      lineNumber: 207,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/qanda/js/esm/src/content.tsx",
    lineNumber: 155,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
