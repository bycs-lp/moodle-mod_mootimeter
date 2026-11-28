import{useEffect as a,useRef as i}from"react";import{requireAsync as u}from"@moodle/lms/core/amd";/**
 * Charts drawn with the Chart.js of Moodle core, updated live without redrawing.
 *
 * @module     mod_mootimeter/lib/chart
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const o=await u("core/chartjs");o.defaults.font.size=25;function p(n,e){const r=i(null),s=JSON.stringify(e);a(()=>{if(!e||!n.current)return;const t=r.current;if(t&&t.canvas===n.current&&t.config.type===e.type){t.data=e.data,t.options=e.options,t.update("none");return}t?.destroy(),r.current=new o(n.current,e)},[s]),a(()=>()=>r.current?.destroy(),[])}export{p as useChart};
