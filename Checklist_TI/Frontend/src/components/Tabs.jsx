import { useLayoutEffect, useRef } from 'react'
import '../styles/tabs.css'

// Tabs with the underline from the documentation: fixed under the active tab, sliding
// when the tab changes, and lighter on hover.
//
// tabs: [{ value, label, count? }]. `children` is the content of the active tab: it goes
// in the tab panel, tied to the active tab for screen readers. Arrow keys, Home and End
// move between tabs (the ARIA tabs pattern). panelRef, panelClassName and panelBusy
// go to the panel.
export function Tabs({ label, tabs, value, onChange, idPrefix, panelRef, panelClassName, panelBusy, children }) {
  const tabId = (tabValue) => `${idPrefix}-tab-${tabValue}`
  const panelId = `${idPrefix}-panel`
  const listRef = useRef(null)
  const indicatorRef = useRef(null)

  // The underline is one element that moves to the active tab. It is placed by
  // measuring the tab, so it follows any label width (and the counts as they load).
  useLayoutEffect(() => {
    const list = listRef.current
    const indicator = indicatorRef.current
    if (!list || !indicator) return undefined

    const place = () => {
      const active = list.querySelector('[aria-selected="true"]')
      if (!active) return
      indicator.style.width = `${active.offsetWidth}px`
      const top = active.offsetTop + active.offsetHeight - indicator.offsetHeight
      indicator.style.transform = `translate(${active.offsetLeft}px, ${top}px)`
    }
    place()
    // Slide only after the first placement, so it doesn't fly in when the page opens.
    const frame = requestAnimationFrame(() => {
      indicator.dataset.ready = 'true'
    })
    const observer = new ResizeObserver(place)
    observer.observe(list)
    for (const tab of list.querySelectorAll('[role="tab"]')) observer.observe(tab)
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
    }
  }, [value, tabs])

  // If the tabs don't fit, they scroll sideways: keep the active one in view.
  useLayoutEffect(() => {
    const list = listRef.current
    const active = list?.querySelector('[aria-selected="true"]')
    if (!list || !active || list.scrollWidth <= list.clientWidth) return
    const left = active.offsetLeft - list.clientWidth / 2 + active.offsetWidth / 2
    list.scrollTo({ left, behavior: 'smooth' })
  }, [value])

  function handleKeyDown(event) {
    const index = tabs.findIndex((t) => t.value === value)
    const moves = {
      ArrowRight: (index + 1) % tabs.length,
      ArrowLeft: (index - 1 + tabs.length) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }
    if (!(event.key in moves)) return
    event.preventDefault()
    const next = tabs[moves[event.key]]
    onChange(next.value)
    document.getElementById(tabId(next.value))?.focus()
  }

  return (
    <>
      <div className="tabs">
        <div ref={listRef} className="tabs__list" role="tablist" aria-label={label} onKeyDown={handleKeyDown}>
          {tabs.map((tab) => {
            const selected = tab.value === value
            return (
              <button
                key={tab.value}
                id={tabId(tab.value)}
                type="button"
                role="tab"
                className={selected ? 'tabs__tab tabs__tab--active' : 'tabs__tab'}
                aria-selected={selected}
                aria-controls={panelId}
                tabIndex={selected ? 0 : -1}
                onClick={() => onChange(tab.value)}
              >
                {tab.label}
                {tab.count !== undefined && <span className="tabs__count">{tab.count}</span>}
              </button>
            )
          })}
          <span ref={indicatorRef} className="tabs__indicator" aria-hidden="true" />
        </div>
      </div>

      <div
        ref={panelRef}
        id={panelId}
        role="tabpanel"
        aria-labelledby={tabId(value)}
        aria-busy={panelBusy || undefined}
        className={panelClassName}
      >
        {children}
      </div>
    </>
  )
}
