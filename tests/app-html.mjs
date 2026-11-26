import {createReportRenderer,reportPrintCss,prepareReportTables} from '../report-renderer.js';
export function appHtml(source){
 const match=source.match(/const PAGE_TEMPLATE = (".*?");\n/);
 if(!match)throw Error('PAGE_TEMPLATE ontbreekt');
 const helper='const __name=(fn,name)=>Object.defineProperty(fn,"name",{value:name,configurable:true});\n';
 return JSON.parse(match[1]).replace('/*PB_SHARED_REPORT*/',helper+[createReportRenderer,reportPrintCss,prepareReportTables].map(fn=>fn.toString()).join('\n'));
}
