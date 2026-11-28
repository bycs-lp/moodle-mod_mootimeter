import{remove as c}from"@moodle/lms/mod_mootimeter/lib/api";import{FormattedHtml as f,Loading as w,OverviewTable as P}from"@moodle/lms/mod_mootimeter/lib/components";import{useCollection as v,useResource as y,useStrings as d}from"@moodle/lms/mod_mootimeter/lib/hooks";import{COMPONENT as l}from"./types";import{jsx as o,jsxs as $}from"react/jsx-runtime";/**
 * Answer overview of the scale tool.
 *
 * @module     mootimetertool_scale/overview
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function R({page:i,settingsVersion:p,answersVersion:g,refresh:_}){const m=d("mod_mootimeter",["delete_single_answer_dialog_title","delete_single_answer_dialog_question"]),u=d(l,["statement"]),r=y(l,`/pages/${i.id}`,[p]),t=v(l,`/pages/${i.id}/responses?sort=id`,[g]);if(!r||!t)return o(w,{});const n=Object.fromEntries(r.statements.map((s,e)=>[s.id,e]));return o(P,{rows:t.items,offset:(t.page-1)*t.pageSize,totalPages:t.totalPages,currentPage:t.page,onPageChange:t.setPage,deleteTitle:m.delete_single_answer_dialog_title,deleteQuestion:m.delete_single_answer_dialog_question,onDelete:s=>c(l,`/pages/${i.id}/responses/${s.id}`).then(_),renderAnswer:s=>o("ul",{className:"list-unstyled mb-0",children:[...s.values].sort((e,a)=>n[e.statementId]-n[a.statementId]).map(e=>{const a=r.statements[n[e.statementId]];return $("li",{children:[a.textHtml?o(f,{html:a.textHtml}):`${u.statement} ${n[e.statementId]+1}`,": ",o("strong",{children:e.value})]},e.statementId)})})})}export{R as default};
