import { getFullSlug } from "../../util/path"

const activeItemKey = (slug: string) => `${slug}-active-ol-item`
const timestampKey = (slug: string) => `${slug}-active-ol-item-timestamp`

// 24 hours in milliseconds
const TWENTY_FOUR_HOURS = 24 * 60 * 60 * 1000

const safeGetItem = (key: string): string | null => {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

const safeSetItem = (key: string, value: string): void => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Ignore storage errors (e.g. quota exceeded or restricted storage)
  }
}

const safeRemoveItem = (key: string): void => {
  try {
    localStorage.removeItem(key)
  } catch {
    // Ignore storage errors
  }
}

const isStorageExpired = (slug: string): boolean => {
  const timestamp = safeGetItem(timestampKey(slug))
  if (!timestamp) return true

  const savedTime = parseInt(timestamp, 10)
  if (Number.isNaN(savedTime)) return true

  return Date.now() - savedTime > TWENTY_FOUR_HOURS
}

const clearActiveItem = (slug: string): void => {
  safeRemoveItem(activeItemKey(slug))
  safeRemoveItem(timestampKey(slug))
}

const setActiveItem = (slug: string, index: number): void => {
  safeSetItem(activeItemKey(slug), index.toString())
  safeSetItem(timestampKey(slug), Date.now().toString())
}

const getRecipeSteps = (): HTMLLIElement[] => {
  return Array.from(document.querySelectorAll("article ol li")) as HTMLLIElement[]
}

const restoreActiveStep = (): void => {
  const slug = getFullSlug(window)
  const orderedListItems = getRecipeSteps()
  if (orderedListItems.length === 0) return

  orderedListItems.forEach((item) => item.classList.remove("clicked"))

  if (isStorageExpired(slug)) {
    clearActiveItem(slug)
    return
  }

  const activeIndex = safeGetItem(activeItemKey(slug))
  if (activeIndex !== null) {
    const parsedIndex = parseInt(activeIndex, 10)
    const activeItem = orderedListItems[parsedIndex]
    if (activeItem) {
      activeItem.classList.add("clicked")
    }
  }
}

const win = window as Window & { __orderedListDelegated?: boolean }

if (!win.__orderedListDelegated) {
  win.__orderedListDelegated = true

  document.addEventListener("click", (e: Event) => {
    const target = e.target as HTMLElement | null
    if (!target) return

    // Allow clicking links inside recipe steps (e.g. internal recipe references)
    if (target.closest("a")) return

    const li = target.closest("article ol li") as HTMLLIElement | null
    if (!li) return

    const orderedListItems = getRecipeSteps()
    const index = orderedListItems.indexOf(li)
    if (index === -1) return

    const slug = getFullSlug(window)
    const isClicked = li.classList.contains("clicked")

    orderedListItems.forEach((item) => item.classList.remove("clicked"))

    if (!isClicked) {
      li.classList.add("clicked")
      setActiveItem(slug, index)
    } else {
      clearActiveItem(slug)
    }
  })

  document.addEventListener("nav", restoreActiveStep)
  window.addEventListener("pageshow", restoreActiveStep)
}
