var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { jsxDEV } from "react/jsx-dev-runtime";
/**
 * Switching the phase of a ranking page with statements of the participants: a toggle on the page, a button in the
 * settings.
 *
 * @module     mootimetertool_ranking/phase
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { Switch } from "@moodlehq/design-system";
import { patch } from "@moodle/lms/mod_mootimeter/lib/api";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { displayError } from "@moodle/lms/mod_mootimeter/lib/moodle";
import { COMPONENT } from "./types";
const canSwitch = /* @__PURE__ */ __name(({ page, data }) => !page.hasAnswers && (data.phase === "rank" || data.items.length > 1), "canSwitch");
const switchPhase = /* @__PURE__ */ __name(({ page, data, refresh }) => {
  patch(COMPONENT, `/pages/${page.id}`, { phase: data.phase === "collect" ? "rank" : "collect" }).then(refresh).catch(displayError);
}, "switchPhase");
function PhaseToggle(props) {
  const s = useStrings(COMPONENT, ["phasetoggle", "phasetoggle_collect", "phasetoggle_rank"]);
  if (props.data.source !== "participants") {
    return null;
  }
  const ranking = props.data.phase === "rank";
  return /* @__PURE__ */ jsxDEV("div", { className: "mootimetertool-ranking-phasetoggle", "data-region": "phasetoggle", children: [
    /* @__PURE__ */ jsxDEV("span", { className: ranking ? "" : "active", "aria-hidden": "true", children: s.phasetoggle_collect }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
      lineNumber: 74,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV(
      Switch,
      {
        label: s.phasetoggle,
        hideLabel: true,
        checked: ranking,
        disabled: !canSwitch(props),
        onChange: () => switchPhase(props)
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
        lineNumber: 75,
        columnNumber: 13
      },
      this
    ),
    /* @__PURE__ */ jsxDEV("span", { className: ranking ? "active" : "", "aria-hidden": "true", children: s.phasetoggle_rank }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
      lineNumber: 82,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
    lineNumber: 73,
    columnNumber: 9
  }, this);
}
__name(PhaseToggle, "PhaseToggle");
function PhaseButton(props) {
  const s = useStrings(COMPONENT, ["phase_collect", "phase_rank", "startranking", "startcollecting"]);
  const collecting = props.data.phase === "collect";
  return /* @__PURE__ */ jsxDEV("div", { "data-region": "phase", children: [
    /* @__PURE__ */ jsxDEV("p", { className: "mb-2", children: collecting ? s.phase_collect : s.phase_rank }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
      lineNumber: 98,
      columnNumber: 13
    }, this),
    !props.page.hasAnswers && /* @__PURE__ */ jsxDEV(
      "button",
      {
        type: "button",
        className: "mootimeter-btn mootimeter-btn-full",
        disabled: !canSwitch(props),
        onClick: () => switchPhase(props),
        children: collecting ? s.startranking : s.startcollecting
      },
      void 0,
      false,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
        lineNumber: 100,
        columnNumber: 17
      },
      this
    )
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/phase.tsx",
    lineNumber: 97,
    columnNumber: 9
  }, this);
}
__name(PhaseButton, "PhaseButton");
export {
  PhaseButton,
  PhaseToggle
};
//# sourceMappingURL=phase.dev.js.map
