import{useStrings as n}from"@moodle/lms/mod_mootimeter/lib/hooks";import{displayError as r,showModalForm as m}from"@moodle/lms/mod_mootimeter/lib/moodle";import{COMPONENT as c}from"./types";import{jsx as a,jsxs as s}from"react/jsx-runtime";/**
 * Settings of the info page tool.
 *
 * @module     mootimetertool_info/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function l({page:o,refresh:e}){const t=n(c,["editcontent"]);return s("button",{type:"button",className:"mootimeter-btn mootimeter-btn-full",onClick:i=>{m("mootimetertool_info\\form\\edit_content",{pageid:o.id},t.editcontent,e,i.currentTarget).catch(r)},children:[a("i",{className:"icon fa fa-pencil","aria-hidden":"true"})," ",t.editcontent]})}export{l as default};
