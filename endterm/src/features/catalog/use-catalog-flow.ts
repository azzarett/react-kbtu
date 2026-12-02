import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { getPrints, printQueryKeys, printResultWindow, type PrintSearch } from '@/common/api/requests/prints'
import { useDebouncedValue } from '@/common/hooks/use-debounced-value'
import { catalogFilters, parsePrintSearch, searchText, serializePrintSearch } from './catalog-search'

export function useCatalogFlow() {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const search = parsePrintSearch(params)
  const [draft, setDraft] = useState<{ key: string; text: string }>()
  if (draft && draft.key !== location.key) setDraft(undefined)

  const currentDraft = draft?.key === location.key ? draft : undefined
  const debouncedDraft = useDebouncedValue(currentDraft, 350)
  const draftText = searchText.catch('').parse(currentDraft?.text ?? search.q)
  const isSearchPending = draftText !== search.q

  const query = useQuery({
    queryKey: printQueryKeys.list(search),
    queryFn: ({ signal }) => getPrints(search, signal),
    refetchOnReconnect: (current) => current.state.data?.source === 'snapshot' ? 'always' : true,
  })

  const total = query.data?.pagination.total ?? 0
  const accessibleTotal = Math.min(total, printResultWindow)
  const pageCount = Math.max(1, Math.ceil(accessibleTotal / search.size))

  useEffect(() => {
    if (debouncedDraft && debouncedDraft === currentDraft && isSearchPending) {
      const committed = parsePrintSearch(params)
      setParams(serializePrintSearch({ ...committed, q: draftText, page: 1 }))
    }
  }, [currentDraft, debouncedDraft, draftText, isSearchPending, params, setParams])

  useEffect(() => {
    if (query.data && search.page > pageCount && !isSearchPending) {
      const committed = parsePrintSearch(params)
      setParams(serializePrintSearch({ ...committed, page: pageCount }), { replace: true })
    }
  }, [query.data, search.page, pageCount, isSearchPending, params, setParams])

  function update(changes: Partial<PrintSearch>) {
    const next = { ...search, page: 1, ...changes, q: draftText }
    if (isSearchPending) next.page = 1

    const nextParams = serializePrintSearch(next)
    if (nextParams.toString() !== params.toString()) setParams(nextParams)
    setDraft(undefined)
  }

  return {
    query,
    search,
    searchInput: currentDraft?.text ?? search.q,
    isSearchPending,
    setSearchInput: (text: string) => setDraft({ key: location.key, text }),
    applySearch: () => update({}),
    update,
    clear: () => {
      setDraft(undefined)
      const cleared = parsePrintSearch(new URLSearchParams())
      const nextParams = serializePrintSearch({ ...cleared, sort: search.sort, size: search.size })
      if (nextParams.toString() !== params.toString()) setParams(nextParams)
    },
    hasFilters: Boolean(currentDraft?.text ?? search.q) || catalogFilters.some(({ key }) => Boolean(search[key])),
    catalogSearch: location.search,
    total,
    accessibleTotal,
    pageCount,
  }
}
