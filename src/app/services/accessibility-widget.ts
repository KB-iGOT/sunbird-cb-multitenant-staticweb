/**
 * UserWay accessibility widget. `widget.js` is attached once by src/index.html; its floating icon
 * is hidden by a global rule in src/styles/styles.scss unless <body> has SHOW_ACCESSIBILITY_ICON_CLASS.
 */

/** Body class that shows UserWay's floating icon (#userwayAccessibilityIcon). */
export const SHOW_ACCESSIBILITY_ICON_CLASS = 'show-accessibility-icon'

/**
 * Shows the floating icon when the page configuration sets `accessibilityWidget.showFloatingIcon`
 * to true (boolean or the string "true", as form configuration values may come as strings).
 */
export function applyAccessibilityIconConfig(config: any): void {
  const flag = config?.accessibilityWidget?.showFloatingIcon
  const show = String(flag).trim().toLowerCase() === 'true'
  document.body.classList.toggle(SHOW_ACCESSIBILITY_ICON_CLASS, show)
}
