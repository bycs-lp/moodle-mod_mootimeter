import{useStrings as n}from"@moodle/lms/mod_mootimeter/lib/hooks";import{displayError as r,showModalForm as m}from"@moodle/lms/mod_mootimeter/lib/moodle";import{COMPONENT as l}from"./types";import{jsx as c,jsxs as s}from"react/jsx-runtime";/**
 * Settings of the info page tool.
 *
 * @module     mootimetertool_info/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function a({page:o,refresh:e}){const t=n(l,["editcontent"]);return s("button",{type:"button",className:"mootimeter-btn mootimeter-btn-full",onClick:i=>{m("mootimetertool_info\\form\\edit_content",{pageid:o.id},t.editcontent,e,i.currentTarget).catch(r)},children:[c("i",{className:"icon fa fa-pencil fa-light","aria-hidden":"true"})," ",t.editcontent]})}export{a as default};
