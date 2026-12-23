import{useEffect as c,useRef as p}from"react";import{requireAsync as d}from"@moodle/lms/core/amd";/**
 * Charts drawn with the Chart.js of Moodle core, updated live without redrawing.
 *
 * @module     mod_mootimeter/lib/chart
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const C=await d("core/chartjs"),g=25,l=(n,e)=>{const r={size:g},{color:o}=window.getComputedStyle(e),t=n.options,s=t.plugins??{},u=Object.fromEntries(["x","y",...Object.keys(t.scales??{})].map(a=>{const i=t.scales?.[a]??{};return[a,{...i,ticks:{...i.ticks??{},font:r,color:o}}]}));return{...n,options:{...n.options,...n.type==="pie"?{}:{scales:u},plugins:{...s,legend:{...s.legend,labels:{...s.legend?.labels??{},font:r,color:o}},tooltip:{...s.tooltip,titleFont:r,bodyFont:r}}}}};function f(n,e){const r=p(null),o=JSON.stringify(e);c(()=>{if(!e||!n.current)return;const t=r.current;if(t&&t.canvas===n.current&&t.config.type===e.type){t.data=e.data,t.options=l(e,n.current).options,t.update("none");return}t?.destroy(),r.current=new C(n.current,l(e,n.current))},[o]),c(()=>()=>r.current?.destroy(),[])}export{f as useChart};
