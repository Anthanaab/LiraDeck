export const rigLibrary = import(/* @vite-ignore */ new URL('deck/rig-library.js', document.baseURI).href)
export function listenToRigs() {
  const api = window.api.starCitizen
  return api.onRig(async ({ id, views, name }) => {
    let ok = false
    try {
      const library = await rigLibrary
      library.applyViews(views)
      ok = true
    } catch {}
    const message = await api.rigDone(id, ok)
    window.dispatchEvent(new CustomEvent('lira-rig', { detail: { name, message, ok } }))
  })
}
