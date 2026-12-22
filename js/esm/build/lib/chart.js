import{useEffect as i,useRef as l}from"react";import{requireAsync as u}from"@moodle/lms/core/amd";/**
 * Charts drawn with the Chart.js of Moodle core, updated live without redrawing.
 *
 * @module     mod_mootimeter/lib/chart
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const p=await u("core/chartjs"),d=25,c=e=>{const t={size:d},o=e.options,r=o.plugins??{},n=Object.fromEntries(["x","y",...Object.keys(o.scales??{})].map(s=>{const a=o.scales?.[s]??{};return[s,{...a,ticks:{...a.ticks??{},font:t}}]}));return{...e,options:{...e.options,...e.type==="pie"?{}:{scales:n},plugins:{...r,legend:{...r.legend,labels:{...r.legend?.labels??{},font:t}},tooltip:{...r.tooltip,titleFont:t,bodyFont:t}}}}};function y(e,t){const o=l(null),r=JSON.stringify(t);i(()=>{if(!t||!e.current)return;const n=o.current;if(n&&n.canvas===e.current&&n.config.type===t.type){n.data=t.data,n.options=c(t).options,n.update("none");return}n?.destroy(),o.current=new p(e.current,c(t))},[r]),i(()=>()=>o.current?.destroy(),[])}export{y as useChart};
