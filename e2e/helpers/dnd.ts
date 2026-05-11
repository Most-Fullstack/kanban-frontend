import type { Locator, Page } from '@playwright/test'

// HTML5 native drag in Playwright is brittle: `locator.dragTo()` uses mouse
// events (mousedown/mousemove/mouseup) which do NOT fire `dragstart`/
// `dragover`/`drop`. The board (src/components/ProjectBoard.vue) relies on
// those events plus a populated `DataTransfer` payload.
//
// The accepted workaround is to dispatch DragEvents manually and pass a shared
// DataTransfer object handle so the dragstart-set payload survives into drop.
// Playwright's `dispatchEvent` accepts an `eventInit` whose values can include
// JSHandles — `dataTransfer: dt` is wired through correctly.
//
// The board's `handleDragOver` reads `event.clientY` to compute the drop
// index via card-midpoint comparison. We pass `clientY` in the event init for
// the over/drop dispatches so callers can place the cursor explicitly.

export interface DragOpts {
  // clientY for the dragover/drop dispatch. If omitted, defaults to 0 which
  // means "above all cards" → drop index 0 in the target column.
  clientY?: number
}

// nativeDragTo drives a full HTML5 drag-and-drop on `source` ending on
// `target` via dispatched DragEvents sharing a single DataTransfer handle.
//
// The board's dragstart handler calls `e.dataTransfer.setData('text/plain', …)`
// — that mutation persists on the shared handle and is what proves to the
// drop handler that this was a real drag (the handler does not actually
// inspect the payload, but the API contract makes the test more truthful).
export async function nativeDragTo(
  page: Page,
  source: Locator,
  target: Locator,
  opts: DragOpts = {},
): Promise<void> {
  const clientY = opts.clientY ?? 0

  // Pre-scroll both into view; without this clientY math against the column
  // can be off-screen and the test still "passes" by accident.
  await source.scrollIntoViewIfNeeded()
  await target.scrollIntoViewIfNeeded()

  const dataTransfer = await page.evaluateHandle(() => new DataTransfer())

  await source.dispatchEvent('dragstart', { dataTransfer })
  // A `dragover` is required before `drop` for the Vue handler to set up the
  // drop indicator and dropEffect. We dispatch on the target and pass clientY
  // so the within-column reorder math picks the correct insert index.
  await target.dispatchEvent('dragover', { dataTransfer, clientY })
  await target.dispatchEvent('drop', { dataTransfer, clientY })
  await source.dispatchEvent('dragend', { dataTransfer })

  // Dispose the JSHandle so the page isn't holding a stray DataTransfer ref
  // across many drag operations within one spec.
  await dataTransfer.dispose()
}
