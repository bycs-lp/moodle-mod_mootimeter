import c from"react";import{FormattedHtml as g,Loading as f}from"@moodle/lms/mod_mootimeter/lib/components";import{useResource as h,useStrings as w}from"@moodle/lms/mod_mootimeter/lib/hooks";import v,{AnsweredSeparator as q,startsAnswered as y}from"./card";import{COMPONENT as i}from"./types";import{jsx as e,jsxs as m}from"react/jsx-runtime";/**
 * Projection of the Q&A wall: the most voted open questions in large cards.
 *
 * @module     mootimetertool_qanda/results
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function R(a){const{page:o,isModerator:l,settingsVersion:n,answersVersion:d,refresh:u}=a,s=w(i,["noquestions","resultsnotpublished"]),t=h(i,`/pages/${o.id}/results`,[n,d]);return t?t.available?m("div",{className:"mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-height-auto",children:[e(g,{tag:"h4",html:o.questionHtml}),!t.questions.length&&e("p",{className:"text-body-secondary",children:s.noquestions}),e("ol",{className:"mootimetertool-qanda-list list-unstyled","data-region":"results",children:t.questions.map((r,p)=>m(c.Fragment,{children:[y(t.questions,p)&&e(q,{}),e(v,{pageId:o.id,question:r,isModerator:l,onChanged:u,large:!0})]},r.id))})]}):e("div",{className:"mootimeterfullwidth mootimeter-colcontent-preview mootimeter-width-xl mootimeter-vertical-align",children:s.resultsnotpublished}):e(f,{})}export{R as default};
