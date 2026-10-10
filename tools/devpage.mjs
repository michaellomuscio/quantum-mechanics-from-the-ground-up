// The dev page: loads every source file directly (no inlining). Shared by build.mjs and test.mjs.
import { CSS, VENDOR_JS, ENGINE_JS, SIM_JS, CONTENT_JS, NARRATION_JS, TITLE } from './files.mjs';

export const ERR_HOOK = "window.QM=window.QM||{};window.QM.loadErrors=window.QM.loadErrors||[];window.addEventListener('error',function(e){try{window.QM.loadErrors.push({file:String(e.filename||'').split('/').slice(-2).join('/'),line:e.lineno,message:String(e.message)})}catch(_){}});";
export const BOOT = "if(!/[?&]test/.test(location.search)){QM.start();}";

export function devHtml() {
  const css = CSS.map(f => `<link rel="stylesheet" href="${f}">`).join('\n');
  const js = [...VENDOR_JS, ...ENGINE_JS, ...SIM_JS, ...CONTENT_JS].map(f => `<script src="${f}"></script>`).join('\n');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${TITLE}</title>
${css}
<script>${ERR_HOOK}</script>
</head><body>
<div id="app"></div>
${js}
<script src="${NARRATION_JS}"></script>
<script>${BOOT}</script>
</body></html>
`;
}
