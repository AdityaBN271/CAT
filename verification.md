# Verification Notes

## Preview observation

On 2026-08-12, the managed preview URL responded with the correct OmniSight document title but rendered a blank white viewport. Browser inspection found no interactive elements and no browser console output. The server-side health endpoint and WebSocket smoke test were successful, so the remaining issue is isolated to client-side document loading or rendering and requires HTML/runtime inspection.

## Reproduced blank preview

At 2026-08-12 16:21, the managed preview still rendered a white viewport with the correct page title but no interactive elements. A local request to `/` returned the expected HTML (root element, OmniSight title, Vite client, and `/src/main.tsx`), so the failure occurs after document delivery during client runtime or preview proxy execution.

The managed browser console reports `readyState: complete`, but `bodyHtmlLength: 108`, `rootHtmlLength: -1`, and zero script sources. This means the browser is not receiving the local Vite document observed through localhost; it is showing a minimal proxy/fallback document before React can run. The blank screen is therefore a preview-serving/proxy issue rather than a React component mount error.

After restarting the managed dev server at 16:23, localhost again served the valid OmniSight HTML and initialized all three engines. The managed browser still returned `Too many requests. Please try again later.` with no app DOM. This confirms the visible blank page is caused by the managed preview proxy's rate limit; restarting the application process does not clear that external proxy throttle.

An alternate listener on port 3001 was exposed. Direct HTTP validation of `https://3001-...` returned the full 368 KB OmniSight HTML with the root element and title, but the managed browser still showed a blank viewport and no interactive elements at that URL. This suggests the browser session itself is holding a cached/throttled preview fallback, not that the application server or port 3000 response is empty.

On the alternate URL, the browser now receives the full HTML (`htmlLength: 368424`, root present, six scripts, correct title), but `bodyText` remains empty. The browser console produced no exception. This isolates the remaining blank state to script execution or the React mount path in that browser context rather than the HTTP proxy response.

The alternate browser's performance entries show `/src/main.tsx`, `/src/App.tsx`, `/src/index.css`, and `/src/lib/trpc.ts` transferring exactly 300 bytes, while the root HTML is complete. Direct HTTP requests from the sandbox to those same module URLs return the full JavaScript/CSS payloads. The managed browser session is therefore receiving throttled module responses, which prevents React from executing even though `/` itself is valid. Closing the browser session is the next recovery attempt.

A fresh browser session confirms the exact failure: `fetch('/src/main.tsx', {cache: 'no-store'})` returns HTTP 429 with `Too many requests. Please try again later.` The browser cannot load the app modules, so React never mounts. This is definitively the preview proxy's module-request throttle, not an OmniSight code defect.
