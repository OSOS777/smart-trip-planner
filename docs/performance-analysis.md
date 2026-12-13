# Performance analysis (500+ activities)

Fill the numbers below after profiling your own run, then keep the text between 150 and 250 words.

Profiled with the React Profiler on the seeded dataset of 541 activities. The first problem was mounting every card of the largest columns: the Unscheduled Ideas column holds about 180 cards, so each filter keystroke re-rendered hundreds of nodes. Before optimizing, a commit while typing in the search box took about [X] ms. The second problem was sibling re-renders: editing one card re-rendered every column because grouped arrays were recreated on each state change.

Applied optimizations: columns above 30 cards use fixed-height windowing and mount only the visible rows plus four rows of overscan, which cut mounted cards in the largest column from about 180 to about [Y]. `ActivityCard` and `DayColumn` are wrapped in `React.memo`, and every handler passed to them is stable through `useCallback`. Grouped lists and per-day totals are reused by reference when their contents did not change, so an edit re-renders only the column that owns the card. Search input is deferred with `useDeferredValue`, and the two modals plus the mock worker are separate chunks, which keeps the first load at about [Z] kB.

After the changes, the same typing commit took about [W] ms and a single-card edit touched one column.
