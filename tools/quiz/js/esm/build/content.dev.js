var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Question view of the quiz and poll tool.
 *
 * @module     mootimetertool_quiz/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useEffect, useRef, useState } from "react";
import { post } from "@moodle/lms/mod_mootimeter/lib/api";
import {
  AnonymityHint,
  Choice,
  FormattedHtml,
  Loading,
  Notification,
  QuestionHeader,
  SubmitButton
} from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings, useSubmission } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { componentOf } from "./types";
const sameSelection = /* @__PURE__ */ __name((a, b) => a.length === b.length && a.every((id) => b.includes(id)), "sameSelection");
function Content({ page, isModerator, settingsVersion, refresh }) {
  const s = useStrings("mootimetertool_quiz", [
    "submit_answer",
    "sendbutton_context_one_answers_possible",
    "sendbutton_context_more_answers_possible",
    "sendbutton_context_max_answers",
    "enter_answeroption"
  ]);
  const m = useStrings("mod_mootimeter", ["notification_success_store_answer"]);
  const data = useResource(componentOf(page), `/pages/${page.id}`, [settingsVersion]);
  const [selected, setSelected] = useState([]);
  const [stored, setStored] = useState(false);
  const submission = useSubmission(page.submissionOpen, page.closesAt);
  const base = useRef(null);
  useEffect(() => {
    if (!data) {
      return;
    }
    const before = base.current;
    const latest = data.selectedOptionIds;
    base.current = latest;
    setSelected((current) => before === null || sameSelection(current, before) ? latest : current);
    if (before !== null && !sameSelection(before, latest) && !latest.length) {
      setStored(false);
    }
  }, [data]);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
      lineNumber: 80,
      columnNumber: 16
    }, this);
  }
  const single = data.maxAnswers === 1;
  const optionids = data.options.map((option) => option.id);
  const toggle = /* @__PURE__ */ __name((optionid, checked) => {
    setStored(false);
    submission.setProblem("");
    if (single) {
      setSelected(checked ? [optionid] : []);
    } else {
      setSelected((old) => checked ? [...old, optionid] : old.filter((id) => id !== optionid));
    }
  }, "toggle");
  const submit = /* @__PURE__ */ __name(async () => {
    const sent = await submission.run(() => post(componentOf(page), `/pages/${page.id}/responses`, {
      optionIds: selected.filter((id) => optionids.includes(id))
    }));
    setStored(sent);
    if (sent) {
      refresh();
    }
  }, "submit");
  let context = single ? s.sendbutton_context_one_answers_possible : s.sendbutton_context_more_answers_possible;
  if (data.maxAnswers > 1) {
    context = s.sendbutton_context_max_answers.replace("{$a}", String(data.maxAnswers));
  }
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview mootimeter-width-s", children: [
    /* @__PURE__ */ jsxDEV(QuestionHeader, { page, children: [
      stored && /* @__PURE__ */ jsxDEV(Notification, { type: "success", icon: "fa-check", text: m.notification_success_store_answer }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 113,
        columnNumber: 28
      }, this),
      submission.problem && /* @__PURE__ */ jsxDEV(Notification, { type: "warning", icon: "fa-exclamation", text: submission.problem }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 114,
        columnNumber: 40
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
      lineNumber: 112,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview-options filter_mathjaxloader_equation", children: data.options.map((option) => /* @__PURE__ */ jsxDEV(
      Choice,
      {
        type: single ? "radio" : "checkbox",
        name: `mtmt_quiz_${page.id}`,
        checked: selected.includes(option.id),
        disabled: !page.submissionOpen,
        wrapperclass: (data.correctionShown ? "mootimeter-highlighter" : "") + (data.correctionShown && option.isCorrect ? " mootimeter-success" : ""),
        label: option.textHtml || !isModerator ? /* @__PURE__ */ jsxDEV(FormattedHtml, { html: option.textHtml }, void 0, false, {
          fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
          lineNumber: 130,
          columnNumber: 31
        }, this) : s.enter_answeroption,
        onChange: (checked) => toggle(option.id, checked)
      },
      option.id,
      false,
      {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 119,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
      lineNumber: 117,
      columnNumber: 13
    }, this),
    page.submissionOpen && /* @__PURE__ */ jsxDEV("div", { className: "mootimeter-colcontent-preview-send", children: [
      /* @__PURE__ */ jsxDEV(SubmitButton, { label: s.submit_answer, busy: submission.busy, onClick: submit }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 139,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV("small", { children: context }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 140,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(AnonymityHint, { page, isModerator }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
        lineNumber: 141,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
      lineNumber: 138,
      columnNumber: 17
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/quiz/js/esm/src/content.tsx",
    lineNumber: 111,
    columnNumber: 9
  }, this);
}
__name(Content, "Content");
export {
  Content as default
};
//# sourceMappingURL=content.dev.js.map
