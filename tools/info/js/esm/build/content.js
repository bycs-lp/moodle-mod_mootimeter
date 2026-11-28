import{FormattedHtml as m,Loading as l}from"@moodle/lms/mod_mootimeter/lib/components";import{useResource as s,useStrings as a}from"@moodle/lms/mod_mootimeter/lib/hooks";import{COMPONENT as n}from"./types";import{jsx as t,jsxs as f}from"react/jsx-runtime";/**
 * Content view of the info page tool.
 *
 * @module     mootimetertool_info/content
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function c({page:o,settingsVersion:i}){const r=a(n,["nocontent"]),e=s(n,`/pages/${o.id}`,[i]);return e?f("div",{className:"mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto mootimetertool-info",children:[o.questionHtml&&t(m,{tag:"h4",html:o.questionHtml,className:"mootimetertool-info-title"}),e.hasContent?t(m,{tag:"div",html:e.contentHtml,className:"mootimetertool-info-content no-overflow"}):t("p",{className:"text-body-secondary",children:r.nocontent})]}):t(l,{})}export{c as default};
