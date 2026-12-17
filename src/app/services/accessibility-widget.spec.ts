import { SHOW_ACCESSIBILITY_ICON_CLASS, applyAccessibilityIconConfig } from './accessibility-widget'

describe('applyAccessibilityIconConfig', () => {
  const hasClass = () => document.body.classList.contains(SHOW_ACCESSIBILITY_ICON_CLASS)

  afterEach(() => document.body.classList.remove(SHOW_ACCESSIBILITY_ICON_CLASS))

  it('shows the floating icon when showFloatingIcon is true', () => {
    applyAccessibilityIconConfig({ accessibilityWidget: { showFloatingIcon: true } })
    expect(hasClass()).toBe(true)
  })

  it('shows the floating icon when showFloatingIcon is the string "true"', () => {
    applyAccessibilityIconConfig({ accessibilityWidget: { showFloatingIcon: ' TRUE ' } })
    expect(hasClass()).toBe(true)
  })

  it.each([
    ['false', { accessibilityWidget: { showFloatingIcon: false } }],
    ['the string "false"', { accessibilityWidget: { showFloatingIcon: 'false' } }],
    ['an empty string', { accessibilityWidget: { showFloatingIcon: '' } }],
    ['missing', { accessibilityWidget: {} }],
    ['a missing accessibilityWidget', {}],
    ['undefined config', undefined],
    ['null config', null],
  ])('hides the floating icon when the flag is %s', (_name, config) => {
    applyAccessibilityIconConfig(config)
    expect(hasClass()).toBe(false)
  })

  it('removes the class left by an earlier call when the flag turns false', () => {
    applyAccessibilityIconConfig({ accessibilityWidget: { showFloatingIcon: true } })
    applyAccessibilityIconConfig({ accessibilityWidget: { showFloatingIcon: false } })
    expect(hasClass()).toBe(false)
  })
})
