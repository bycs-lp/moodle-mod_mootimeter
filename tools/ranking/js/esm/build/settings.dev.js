var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * Settings of the ranking tool, in the order a teacher decides: method, source, limits, correct order and phase.
 *
 * The statements themselves are managed on the page, the list can get long with suggestions of participants.
 *
 * @module     mootimetertool_ranking/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { patch } from "@moodle/lms/mod_mootimeter/lib/api";
import {
  AnonymousModeSetting,
  CheckboxSetting,
  Choice,
  Loading,
  Notification,
  NumberSetting
} from "@moodle/lms/mod_mootimeter/lib/components";
import { useResource, useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { PhaseButton } from "./phase";
import { COMPONENT, fill } from "./types";
function Radios({ legend, name, value, options, disabled, onChange }) {
  return /* @__PURE__ */ jsxDEV("fieldset", { className: "mb-3", disabled, children: [
    /* @__PURE__ */ jsxDEV("legend", { className: "fs-6", children: legend }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 56,
      columnNumber: 13
    }, this),
    options.map((option) => /* @__PURE__ */ jsxDEV(
      Choice,
      {
        type: "radio",
        name,
        checked: value === option.value,
        label: option.label,
        disabled,
        onChange: () => onChange(option.value)
      },
      option.value,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 58,
        columnNumber: 17
      },
      this
    ))
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
    lineNumber: 55,
    columnNumber: 9
  }, this);
}
__name(Radios, "Radios");
function Settings({ page, settingsVersion, refresh }) {
  const s = useStrings(COMPONENT, [
    "method",
    "method_order",
    "method_votes",
    "source",
    "source_teacher",
    "source_participants",
    "itemcount",
    "itemsperuser",
    "upvotesperuser",
    "downvotesperuser",
    "showscores",
    "hascorrectorder",
    "correctorder_help",
    "itemslocked",
    "phase",
    "allowownvotes"
  ]);
  const c = useStrings("core", ["settings"]);
  const data = useResource(COMPONENT, `/pages/${page.id}`, [settingsVersion]);
  if (!data) {
    return /* @__PURE__ */ jsxDEV(Loading, {}, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 88,
      columnNumber: 16
    }, this);
  }
  const save = /* @__PURE__ */ __name((body) => patch(COMPONENT, `/pages/${page.id}`, body).then(refresh), "save");
  const locked = page.hasAnswers;
  const participants = data.source === "participants";
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("p", { className: "text-bold", children: c.settings }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 97,
      columnNumber: 13
    }, this),
    locked && /* @__PURE__ */ jsxDEV(Notification, { type: "info", icon: "fa-lock", text: s.itemslocked }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 98,
      columnNumber: 24
    }, this),
    /* @__PURE__ */ jsxDEV(
      Radios,
      {
        legend: s.method,
        name: `mootimetertool-ranking-method-${page.id}`,
        value: data.method,
        options: [{ value: "order", label: s.method_order }, { value: "votes", label: s.method_votes }],
        disabled: locked,
        onChange: (method) => save({ method }).catch(displayError)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 99,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV(
      Radios,
      {
        legend: s.source,
        name: `mootimetertool-ranking-source-${page.id}`,
        value: data.source,
        options: [{ value: "teacher", label: s.source_teacher }, { value: "participants", label: s.source_participants }],
        disabled: locked,
        onChange: (source) => save({ source }).catch(displayError)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 107,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("p", { className: "small", "data-region": "itemcount", children: fill(s.itemcount, data.items.length) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 115,
      columnNumber: 13
    }, this),
    participants && /* @__PURE__ */ jsxDEV(NumberSetting, { value: data.itemsPerUser, label: s.itemsperuser, onSave: (itemsPerUser) => save({ itemsPerUser }) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 118,
      columnNumber: 17
    }, this),
    data.method === "votes" ? /* @__PURE__ */ jsxDEV(Fragment, { children: [
      /* @__PURE__ */ jsxDEV(
        NumberSetting,
        {
          value: data.upvotesPerUser,
          label: s.upvotesperuser,
          onSave: (upvotesPerUser) => save({ upvotesPerUser })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
          lineNumber: 122,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(
        NumberSetting,
        {
          value: data.downvotesPerUser,
          label: s.downvotesperuser,
          onSave: (downvotesPerUser) => save({ downvotesPerUser })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
          lineNumber: 127,
          columnNumber: 21
        },
        this
      ),
      /* @__PURE__ */ jsxDEV(CheckboxSetting, { value: data.showScores, label: s.showscores, onSave: (showScores) => save({ showScores }) }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 132,
        columnNumber: 21
      }, this),
      participants && /* @__PURE__ */ jsxDEV(
        CheckboxSetting,
        {
          value: data.allowOwnVotes,
          label: s.allowownvotes,
          onSave: (allowOwnVotes) => save({ allowOwnVotes })
        },
        void 0,
        false,
        {
          fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
          lineNumber: 134,
          columnNumber: 25
        },
        this
      )
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 121,
      columnNumber: 17
    }, this) : /* @__PURE__ */ jsxDEV(
      CheckboxSetting,
      {
        value: data.useCorrectOrder,
        label: `${s.hascorrectorder}. ${s.correctorder_help}`,
        onSave: (useCorrectOrder) => save({ useCorrectOrder })
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 142,
        columnNumber: 17
      },
      this
    ),
    participants && /* @__PURE__ */ jsxDEV("div", { className: "mt-2 mb-3", children: [
      /* @__PURE__ */ jsxDEV("p", { className: "text-bold mb-1", children: s.phase }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 151,
        columnNumber: 21
      }, this),
      /* @__PURE__ */ jsxDEV(PhaseButton, { page, data, refresh }, void 0, false, {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
        lineNumber: 152,
        columnNumber: 21
      }, this)
    ] }, void 0, true, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 150,
      columnNumber: 17
    }, this),
    /* @__PURE__ */ jsxDEV(AnonymousModeSetting, { page, onStored: refresh }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
      lineNumber: 156,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/settings.tsx",
    lineNumber: 96,
    columnNumber: 9
  }, this);
}
__name(Settings, "Settings");
export {
  Settings as default
};
//# sourceMappingURL=settings.dev.js.map
