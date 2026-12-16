// Phase 2/3 extension points. Rendered but intentionally empty: nothing visible, nothing to refactor later.
export function InsightSlot({ area }: { area: 'overview' | 'worker' | 'ticket-list' }) {
  return <div data-slot="insight" data-area={area} hidden aria-hidden />
}
export function ActionSlot({ itemKind }: { itemKind: string }) {
  return <span data-slot="action" data-kind={itemKind} hidden aria-hidden />
}
