var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });
import { Fragment, jsxDEV } from "react/jsx-dev-runtime";
/**
 * List whose entries are reordered by drag and drop or with buttons, which also work with the keyboard.
 *
 * @module     mootimetertool_ranking/sortable
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import { useState } from "react";
import { useStrings } from "@moodle/lms/mod_mootimeter/lib/hooks";
import { COMPONENT, move } from "./types";
function Sortable(props) {
  const { items, keyOf, labelOf, render, onChange, disabled = false } = props;
  const s = useStrings(COMPONENT, ["moveup", "movedown", "movedto"]);
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(null);
  const [announcement, setAnnouncement] = useState("");
  const moveTo = /* @__PURE__ */ __name((from, to) => {
    if (to < 0 || to >= items.length || from === to) {
      return;
    }
    onChange(move(items, from, to));
    setAnnouncement(s.movedto.replace("{$a->item}", labelOf(items[from])).replace("{$a->position}", String(to + 1)));
  }, "moveTo");
  const classesOf = /* @__PURE__ */ __name((index) => {
    const classes = ["mootimetertool-ranking-entry"];
    if (over === index && dragged !== index) {
      classes.push("mootimetertool-ranking-over");
    }
    if (dragged === index) {
      classes.push("mootimetertool-ranking-dragged");
    }
    return classes.join(" ");
  }, "classesOf");
  const drop = /* @__PURE__ */ __name((index) => {
    if (dragged !== null) {
      moveTo(dragged, index);
    }
    setDragged(null);
    setOver(null);
  }, "drop");
  return /* @__PURE__ */ jsxDEV(Fragment, { children: [
    /* @__PURE__ */ jsxDEV("ol", { className: "mootimetertool-ranking-list list-unstyled", "data-region": "sortable", children: items.map((item, index) => /* @__PURE__ */ jsxDEV(
      "li",
      {
        className: classesOf(index),
        draggable: !disabled,
        onDragStart: (e) => {
          e.dataTransfer.effectAllowed = "move";
          setDragged(index);
        },
        onDragOver: (e) => {
          if (dragged !== null) {
            e.preventDefault();
            setOver(index);
          }
        },
        onDragEnd: () => {
          setDragged(null);
          setOver(null);
        },
        onDrop: (e) => {
          e.preventDefault();
          drop(index);
        },
        children: [
          /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-place", "aria-hidden": "true", children: index + 1 }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 103,
            columnNumber: 25
          }, this),
          !disabled && /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-grip-vertical fa-light mootimetertool-ranking-handle", "aria-hidden": "true" }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 105,
            columnNumber: 29
          }, this),
          /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-text", children: render(item, index) }, void 0, false, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 107,
            columnNumber: 25
          }, this),
          !disabled && /* @__PURE__ */ jsxDEV("span", { className: "mootimetertool-ranking-buttons", children: [
            /* @__PURE__ */ jsxDEV(
              "button",
              {
                type: "button",
                className: "btn btn-link p-1",
                title: s.moveup,
                "aria-label": `${s.moveup}: ${labelOf(item)}`,
                disabled: index === 0,
                onClick: () => moveTo(index, index - 1),
                children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-up fa-light", "aria-hidden": "true" }, void 0, false, {
                  fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                  lineNumber: 118,
                  columnNumber: 37
                }, this)
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                lineNumber: 110,
                columnNumber: 33
              },
              this
            ),
            /* @__PURE__ */ jsxDEV(
              "button",
              {
                type: "button",
                className: "btn btn-link p-1",
                title: s.movedown,
                "aria-label": `${s.movedown}: ${labelOf(item)}`,
                disabled: index === items.length - 1,
                onClick: () => moveTo(index, index + 1),
                children: /* @__PURE__ */ jsxDEV("i", { className: "icon fa fa-arrow-down fa-light", "aria-hidden": "true" }, void 0, false, {
                  fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                  lineNumber: 128,
                  columnNumber: 37
                }, this)
              },
              void 0,
              false,
              {
                fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
                lineNumber: 120,
                columnNumber: 33
              },
              this
            )
          ] }, void 0, true, {
            fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
            lineNumber: 109,
            columnNumber: 29
          }, this)
        ]
      },
      keyOf(item),
      true,
      {
        fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
        lineNumber: 80,
        columnNumber: 21
      },
      this
    )) }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
      lineNumber: 78,
      columnNumber: 13
    }, this),
    /* @__PURE__ */ jsxDEV("span", { className: "visually-hidden", "aria-live": "polite", children: announcement }, void 0, false, {
      fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
      lineNumber: 135,
      columnNumber: 13
    }, this)
  ] }, void 0, true, {
    fileName: "public/mod/mootimeter/tools/ranking/js/esm/src/sortable.tsx",
    lineNumber: 77,
    columnNumber: 9
  }, this);
}
__name(Sortable, "Sortable");
export {
  Sortable as default
};
//# sourceMappingURL=sortable.dev.js.map
