/**
 * Synchronous pre-paint script injected at the top of <body> in _document.tsx.
 *
 * Reads the persisted Redux theme from `localStorage['persist:root']` before
 * React hydrates so the correct `data-theme` attribute is applied to `<html>`
 * and `<body>` on first paint (preventing OS dark-mode flashes when Light or
 * Sepia is persisted) without injecting localStorage state into Redux's initial
 * preloadedState (which caused React hydration errors #418/#423).
 *
 * NOTE: Keep `'persist:root'` in sync with `persistConfig.key` in `src/redux/store.ts`
 * and allowed values in sync with `ThemeType` in `src/redux/types/ThemeType.ts`.
 */
const THEME_BOOTSTRAP_SCRIPT = [
  '(function(){',
  'try{',
  'var raw=window.localStorage.getItem("persist:root");',
  'if(!raw)return;',
  'var root=JSON.parse(raw);',
  'if(!root||!root.theme)return;',
  'var theme=typeof root.theme==="string"?JSON.parse(root.theme):root.theme;',
  'var type=theme&&theme.type;',
  'if(type==="auto"||type==="light"||type==="dark"||type==="sepia"){',
  'document.documentElement.setAttribute("data-theme",type);',
  'if(document.body){document.body.setAttribute("data-theme",type);}',
  '}',
  '}catch(e){}',
  '})();',
].join('');

export default THEME_BOOTSTRAP_SCRIPT;
