import{patch as v}from"@moodle/lms/mod_mootimeter/lib/api";import{AnonymousModeSetting as c,CheckboxSetting as d,Loading as g,NumberSetting as a}from"@moodle/lms/mod_mootimeter/lib/components";import{useResource as S,useStrings as m}from"@moodle/lms/mod_mootimeter/lib/hooks";import{COMPONENT as l}from"./types";import{Fragment as w,jsx as o,jsxs as f}from"react/jsx-runtime";/**
 * Settings of the Q&A wall tool.
 *
 * @module     mootimetertool_qanda/settings
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */function b({page:r,settingsVersion:u,refresh:i}){const s=m(l,["votesperuser","votesperquestion","allowownvotes","questionsperuser","maxlength"]),p=m("core",["settings"]),t=S(l,`/pages/${r.id}`,[u]);if(!t)return o(g,{});const n=e=>v(l,`/pages/${r.id}`,e).then(i);return f(w,{children:[o("p",{className:"text-bold",children:p.settings}),o(a,{value:t.votesPerUser,label:s.votesperuser,onSave:e=>n({votesPerUser:e})}),o(a,{value:t.votesPerQuestion,min:1,max:10,label:s.votesperquestion,onSave:e=>n({votesPerQuestion:e})}),o(d,{value:t.allowOwnVotes,label:s.allowownvotes,onSave:e=>n({allowOwnVotes:e})}),o(a,{value:t.questionsPerUser,label:s.questionsperuser,onSave:e=>n({questionsPerUser:e})}),o(a,{value:t.maxLength,min:1,max:1e3,label:s.maxlength,onSave:e=>n({maxLength:e})}),o(c,{page:r,onStored:i})]})}export{b as default};
