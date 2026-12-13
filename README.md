# Smart Trip & Itinerary Planner

An offline-first trip planner built with React, Vite and Tailwind CSS. Days are columns, activities are cards, and every change updates budget and time rollups instantly.

## Setup

```bash
npm install
npx msw init public/ --save
npm run dev
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`, `npm run format`.

## Seeding the 500+ activity dataset

Open the page, expand **Sync simulator and demo data** under the toolbar and press **Load 500+ activities**. It writes 541 activities across six days into storage. A JSON copy can be generated with `node scripts/seedData.js`, which writes `docs/seed-data.json`.

## Testing the sync behaviour

In the same panel, change **Server response** to HTTP 500 or HTTP 409, then edit an activity. With 500 the change is reverted and a toast appears. With 409 the conflict modal opens. Use the browser's network panel to go offline and watch changes queue until the connection returns.

## Architecture & Engineering Trade-offs

**Component hierarchy.** `App` owns UI preferences (theme, currency), toasts and the live region, and wraps everything in `ErrorBoundary` and `TripProvider`. Inside, `Workspace` reads global state, derives filtered and grouped data, and renders `Header`, `Toolbar` and `ItineraryBoard`. The board renders one memoized `DayColumn` per day and each column renders memoized `ActivityCard` components. Modals sit at workspace level and are lazy loaded, so opening one never re-renders the board.

**State and URL synchronization.** Trip data lives in a single `useReducer` behind context. Action creators build the complete next entity, including the incremented version and timestamp, so reducers stay pure. History is a past/present/future structure inside the same reducer, which makes undo and redo ordinary actions. Search text and tags live in a small hook that initializes from `URLSearchParams`, writes back with `replaceState`, and listens to `popstate`. Filters are never stored in trip state, so a shared link filters the view without changing data.

**Optimistic UI and rollback.** Every mutation dispatches immediately, so rollups update before the network answers. The mutation is also queued in the persisted outbox. MSW answers after a delay. A success removes the queue entry. A 500 restores the snapshot taken before the change, removes the entry, and shows a toast. A 409 stores the conflict and opens the comparison modal, where either side can win. Offline changes stay queued in localStorage together with the trip, so a refresh never loses them, and they flush on the `online` event and every 30 seconds. Day columns and activities both carry `version` and `lastModifiedAt`, which is what the conflict comparison displays. The trade-off is that snapshot rollback also discards any edit made during the same latency window. Per-entity inverse operations would fix that at the cost of more code.

**Performance.** Cards are `React.memo` with stable callbacks, so editing one card does not re-render sibling columns. Grouped lists and totals are reused by reference when their contents are unchanged. Search uses `useDeferredValue` so typing stays responsive. Columns with more than 30 cards use fixed-height windowing: only visible rows plus a small overscan are mounted. The two modals and the mock worker are separate chunks.

**A UI debugging challenge.** While dragging, the highlight flickered whenever the pointer crossed a card inside a column, because `dragleave` fires for every child boundary. The fix was to ignore `dragleave` when `relatedTarget` is still inside the column. A second issue appeared with virtualization: drop positions were wrong because only rendered rows exist in the DOM. Each row now carries its absolute index and the column derives the drop index from those attributes.
