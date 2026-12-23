/**
 * Types of the ranking tool, mirroring mootimetertool_ranking\route\schema.
 *
 * @module     mootimetertool_ranking/types
 * @copyright  2026 ISB Bayern
 * @author     Dr. Peter Mayer
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */const u="mootimetertool_ranking",s=255;function l(e,n,r){const t=[...e],[o]=t.splice(n,1);return t.splice(r,0,o),t}const m=(e,n)=>e.replace("{$a}",String(n));export{u as COMPONENT,s as MAX_LENGTH,m as fill,l as move};
