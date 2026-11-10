# Configuration, cameras and PDF

All Player operations are exposed by `useThreekit()` in `src/context/ThreekitContext`. Configuration changes, history, snapshots, PDF exports and persistence run in a single queue. Await returned promises; inspect/recover errors in your UI. The example displays the latest error from the context. Use the context API instead of the former store mutation setters (`setAttribute`, `setAttributes`, `setLoaded`, `setNestedPath`, etc.). The store now holds synchronized state; pending operations and baseline/history writes are owned by the service. Do not call Player mutations directly in UI components: that bypasses the queue, synchronization and history.

## Project settings

Edit `src/lib/configuratorSettings.ts`. No camera or nested asset is required to start the template. PDF defaults to all root display attributes; an explicit empty `attributes: []` produces no parameter rows.

```ts
export const configuratorSettings = {
    nestedPaths: [['Artwork']],
    cameras: [
        { key: 'thumbnail', cameraName: 'Front', width: 600, height: 600 },
        { key: 'side', cameraId: 'YOUR_CAMERA_NODE_ID', width: 600, height: 600 },
    ],
    pdf: {
        title: 'Специфікація',
        filename: 'specification.pdf',
        attributes: [
            { name: 'Finish', label: 'Колір' },
            { path: ['Artwork'], name: 'Text', label: 'Напис' },
        ],
    },
    shareBaseUrl: 'https://example.com/products/configurator',
};
```

Use the typed settings declaration in the existing file so tuple paths and MIME types remain type checked. Replace example names/IDs with your scene's values. Camera names must match exactly and uniquely; specify either a name or an ID, not both. PNG and JPEG are supported; dimensions must be integers in 1–8192 (default 1200 × 1200). Named camera lookup uses the scene's `filterNodes` API and explicit `cameraId` snapshots: [Scene API](https://developer.threekit.com/reference/scene), [Snapshot API](https://developer.threekit.com/reference/snapshot).

The share URL defaults to the current page URL, preserving pathname, other query parameters and hash, and setting `tkConfigId`. For iframe/embed integrations, set `shareBaseUrl` to the actual host page containing the configurator. Do not assume the iframe's own URL is the desired landing page.

## History and full configuration

```tsx
const {
    setAttribute,
    setNestedAttribute,
    setNestedAttributes,
    getConfigurationSnapshot,
    restoreConfiguration,
    resetConfiguration,
} = useThreekit();

await setAttribute('Finish', { assetId: 'SELECTED_OPTION_ID' });
const snapshot = getConfigurationSnapshot();
await setNestedAttributes([
    { path: ['Artwork'], name: 'Text', value: 'Привіт' },
    { path: ['Artwork'], name: 'Scale', value: 2 },
]);
await restoreConfiguration(snapshot);
await resetConfiguration();
```

`getConfigurationSnapshot()` returns an independent full configuration copy and rejects while the Player is loading or has pending operations. Restore is one undoable change. Reset restores the configuration loaded at startup, including a recipe restored by Treble through `tkConfigId`, then clears history. Nested batches run with one evaluation and one history entry. A failed batch rolls back to the preceding full configuration. If both the change and its recovery fail, the error reports both failures, history is cleared, and further operations are disabled until the Player is reinitialized/reloaded.

`useConfiguration()` provides the three snapshot/restore/reset methods. `useUndoRedo()` returns asynchronous `undo` / `redo` plus reactive `canUndo` / `canRedo`. Disable buttons during `isProcessing` and catch rejected actions. Shortcuts support Ctrl/Cmd+Z, Ctrl/Cmd+Shift+Z and Ctrl+Y without intercepting text fields, contenteditable or IME input. Only successful changes enter history; no-op edits, loading and processing changes do not. The limit is 50 steps.

## Nested subscriptions

Project `nestedPaths` are registered by the context provider. `useNestedAttributes(path)` and `useNestedAttribute(path, name)` also register their path automatically while mounted. Nested keys use JSON-encoded tuples so `['a.b']`, `['a', 'b']`, `['items', 1]` and `['items', '1']` stay distinct. Do not construct store keys with `path.join('.')`.

For an imperative subscription, call `registerNestedPath(path)` and invoke its returned cleanup when no longer needed. Registrations are reference counted. Unavailable optional paths read as an empty list; asset swaps clear stale attributes. Writes to unavailable paths reject. Root/nested changes, history, restore and reset refresh registered nested values.

## Local camera/PDF export

```tsx
const { takeSnapshots, exportPdf } = useThreekit();
const files = await takeSnapshots(); // settings.cameras; Record<string, File>
const pdf = await exportPdf();      // settings.pdf + settings.cameras
const pdfWithoutCameras = await exportPdf({ title: 'Configuration' }, []);
```

`useCamera()` exposes `takeSnapshots`. Snapshot batches are serialized with edits and do not enter history. Each result is a PNG/JPEG File suitable for downloads and recipe attachments. A failed view rejects the batch with its key; a partial batch is never returned as complete success.

PDF generation needs no server persistence. Its table contains current selected values, asset/enum option labels, arrays of selected assets, booleans, numbers and RGB colors. Missing/empty values render as `—`; `false` and `0` remain meaningful. Missing asset labels fall back to the asset ID; unsupported shapes render `[Unsupported value]`. Long rows wrap across pages. Optional camera files, recipe ID and clickable share URL can be included. QR codes and product-specific zone diagrams are outside the basic template.

The PDF renderer and jsPDF load on demand in the regular build. The single-file IIFE embed includes their code and the font in its bundle. Noto Sans is bundled with its SIL Open Font License in `src/assets/fonts/pdf/`; it supports Ukrainian text and is embedded into the PDF. Font URLs come from Vite imports, including inlined data URLs in the IIFE embed build; there is no dependency on `/assets` at the embedding host.

`ConfigurationTools` in the demo form provides snapshot/restore/reset, share, PDF download, camera previews/downloads and final save. Camera capture is disabled until views are configured. Object URLs for previews and downloads are released.

## Persistence and partial failures

```tsx
const { saveConfiguration, saveFinalConfiguration } = useThreekit();
const shareUrl = await saveConfiguration({ source: 'share' }); // Promise<string> remains compatible
const result = await saveFinalConfiguration({ metadata: { source: 'export' } });
// result: { shortId, shareUrl, configurationUrl, snapshotUrls, pdfUrl }
```

`useSaveConfig()` retains its original `Promise<string>` contract. It waits for the actual persistence response, including the Player's deferred `res`, and does not require cameras, PDF or standalone Files API access. `useSaveFinalConfig()` exposes the new complete export.

Final save renders camera files, captures printable attribute values, saves ONE recipe with metadata and the same files as attachments, waits for persisted attachment references, builds the PDF with that recipe ID and uploads it as a standalone Threekit file. No separate thumbnail recipe is created. Edits remain queued until the entire export finishes. PDF data, images and recipe therefore describe the same state. The PDF is a separate file, not an attachment patched onto the saved recipe.

Configure `VITE_TK_ENV`, `VITE_TK_PUBLIC_TOKEN` and `VITE_TK_ORG_ID` for the target environment. The public browser token needs the appropriate configuration-save and Files API upload access, and its allowed domains must include the configurator page. Do not use a private token in the browser. Files API upload errors (including 403) are exposed; no backend or Shopify integration is supplied.

Catch `ArtifactSaveError` from `src/services/threekit/artifactService`. It exposes `stage` (`snapshots`, `configuration`, `attachments`, `pdf`, `upload`), `cause`, and `partial` results. After recipe persistence succeeds, later errors preserve the recipe ID/URLs and any verified attachment URLs. If PDF upload fails, `partial.pdfFile` allows local download. The demo exposes these partial results. Retry intentionally starts a fresh final save; there is no automatic retry that silently creates extra recipes, and a failed persistence response cannot guarantee the server did not save a recipe.

Public file links are intended for publicly accessible artifacts; validate that access policy in your Threekit environment. Attachment references support absolute HTTP(S) URLs, host-relative paths and file hashes. A missing configured attachment is an error, even if the recipe itself was saved.

## Validation

Use Node 22 as specified by `.nvmrc`, and npm >= 10.9. Run:

```sh
npm ci
npm run test
npm run tsc
npm run lint
npm run build
npm run build:embed
```

Behavioral tests use a mutable mock Player for changes/evaluation, nested swaps, history/rollback, queues, cameras and persistence. PDF tests generate real documents, embed the Cyrillic font, include an image/link and check multiple pages; they do not replace visual inspection.

With a configured live asset, check:

1. Change root and nested values, then undo/redo. The scene and form agree. A new edit after undo removes redo; typing in a text field retains native undo.
2. Save a recipe, open its `tkConfigId` URL, edit, and reset. Reset returns to the recipe loaded on that page, not catalog defaults.
3. Replace a nested asset with an empty/different asset. Old nested fields disappear; undo restores them.
4. Capture every configured camera after rotating the navigation camera. Exported views match their configured cameras; the navigation view and history remain unchanged. A missing/duplicate camera reports an error and releases processing.
5. Download a PDF without cameras, then with cameras. Inspect Ukrainian text, long values, page boundaries, selected labels, `false` and `0`, and optional share links.
6. Save all artifacts. Reopen the recipe, camera links and PDF; verify the same configuration/ID. Simulate upload rejection and confirm the saved recipe and local PDF remain accessible.
7. Repeat the font download, PDF and share checks with `build:embed` served on a different host page and a configured `shareBaseUrl`.
