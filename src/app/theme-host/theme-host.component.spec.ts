import { Component } from '@angular/core'
import { ComponentFixture, TestBed } from '@angular/core/testing'
import { InitService } from '../services/init.service'
import { ThemeHostComponent } from './theme-host.component'

@Component({ selector: 'app-default-theme', template: '<div class="default-theme-stub"></div>' })
class DefaultThemeStubComponent {}

@Component({ selector: 'app-dpi-theme', template: '<div class="dpi-theme-stub"></div>' })
class DpiThemeStubComponent {}

@Component({ selector: 'app-mybharat-theme', template: '<div class="mybharat-theme-stub"></div>' })
class MybharatThemeStubComponent {}

describe('ThemeHostComponent', () => {
  let fixture: ComponentFixture<ThemeHostComponent>

  const create = (themeConfig: any): ThemeHostComponent => {
    TestBed.configureTestingModule({
      declarations: [ThemeHostComponent, DefaultThemeStubComponent, DpiThemeStubComponent, MybharatThemeStubComponent],
      providers: [{ provide: InitService, useValue: { configDetails: themeConfig } }],
    })
    fixture = TestBed.createComponent(ThemeHostComponent)
    fixture.detectChanges()
    return fixture.componentInstance
  }

  const rendersDefaultTheme = () =>
    fixture.nativeElement.querySelector('.default-theme-stub') !== null

  const rendersDpiTheme = () =>
    fixture.nativeElement.querySelector('.dpi-theme-stub') !== null

  it('renders the dpi theme when the configuration names it', () => {
    const component = create({ themeName: 'dpi' })

    expect(component.themeName).toBe('dpi')
    expect(rendersDpiTheme()).toBe(true)
    expect(rendersDefaultTheme()).toBe(false)
  })

  it('renders only the mybharat theme when the configuration names it', () => {
    create({ themeName: 'mybharat' })

    expect(fixture.nativeElement.querySelector('.mybharat-theme-stub')).not.toBeNull()
    expect(rendersDefaultTheme()).toBe(false)
    expect(rendersDpiTheme()).toBe(false)
  })

  it('renders the mybharat theme named inside the theme block', () => {
    create({ theme: { themeName: 'mybharat' } })

    expect(fixture.nativeElement.querySelector('.mybharat-theme-stub')).not.toBeNull()
    expect(rendersDefaultTheme()).toBe(false)
  })

  it('prefers the root level theme name over the theme block', () => {
    create({ themeName: 'dpi', theme: { themeName: 'mybharat' } })

    expect(rendersDpiTheme()).toBe(true)
    expect(fixture.nativeElement.querySelector('.mybharat-theme-stub')).toBeNull()
  })

  it('keeps the default theme when the theme block only names a colour class', () => {
    create({ theme: { themeName: 'theme-teal' } })

    expect(rendersDefaultTheme()).toBe(true)
  })

  it('stores the resolved configuration and renders the default theme by name', () => {
    const config = { themeName: 'default' }
    const component = create(config)

    expect(component.themeConfig).toBe(config)
    expect(component.themeName).toBe('default')
    expect(rendersDefaultTheme()).toBe(true)
  })

  it('falls back to the default theme when no theme is named', () => {
    const component = create({})

    expect(component.themeName).toBe('')
    expect(rendersDefaultTheme()).toBe(true)
  })

  it('falls back to the default theme for an unknown theme', () => {
    const component = create({ themeName: 'unknown' })

    expect(component.themeName).toBe('unknown')
    expect(rendersDefaultTheme()).toBe(true)
  })

  it('handles a missing configuration', () => {
    const component = create(undefined)

    expect(component.themeConfig).toBeNull()
    expect(rendersDefaultTheme()).toBe(true)
  })
})
