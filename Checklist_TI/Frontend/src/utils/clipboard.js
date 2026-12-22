// Copies a text; returns whether it worked. navigator.clipboard only exists on HTTPS or
// localhost, so on plain HTTP (internal network) it falls back to selecting `element`,
// which shows that same text, and using the browser's copy command.
export async function copyText(text, element) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const selection = window.getSelection()
    selection.selectAllChildren(element)
    try {
      return document.execCommand('copy')
    } catch {
      return false // the text stays selected, ready for Ctrl+C
    }
  }
}
