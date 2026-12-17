import { Injector } from '@angular/core'
import { of, throwError } from 'rxjs'
import { SbUiResolverService } from '@sunbird-cb/resolver-v2'
import { environment } from 'src/environments/environment'
import { InitService } from './init.service'
import { SHOW_ACCESSIBILITY_ICON_CLASS } from './accessibility-widget'

describe('InitService', () => {
  let service: InitService
  let http: { post: jest.Mock }
  let tenantService: { getTenantFromUrl: jest.Mock, loadTenant: jest.Mock }
  let injector: { get: jest.Mock }
  let resolver: { initialize: jest.Mock }
  let translate: { use: jest.Mock, setDefaultLang: jest.Mock }

  const formResponse = (data: any) => of({ result: { form: { data } } })

  beforeEach(() => {
    http = { post: jest.fn() }
    tenantService = { getTenantFromUrl: jest.fn(() => 'tenant1'), loadTenant: jest.fn() }
    resolver = { initialize: jest.fn() }
    injector = { get: jest.fn(() => resolver) }
    translate = { use: jest.fn(), setDefaultLang: jest.fn() }
    service = new InitService(http as any, tenantService as any, injector as unknown as Injector, translate as any)
    localStorage.clear()
    jest.spyOn(console, 'log').mockImplementation(() => {})
    jest.spyOn(console, 'warn').mockImplementation(() => {})
    jest.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    jest.restoreAllMocks()
    document.body.classList.remove(SHOW_ACCESSIBILITY_ICON_CLASS)
  })

  it('posts form read requests to the form api', () => {
    http.post.mockReturnValue(of('response'))
    let result: any

    service.formReadData({ request: {} }).subscribe(r => result = r)

    expect(http.post).toHaveBeenCalledWith('/apis/v1/form/read', { request: {} })
    expect(result).toBe('response')
  })

  describe('appConfig', () => {
    it('falls back to the environment before any configuration is loaded', () => {
      expect(service.appConfig).toEqual({
        contentBucket: environment.contentBucket,
        contentHost: environment.contentHost,
        baseUrl: environment.baseUrl,
        portalURL: environment.portalURL,
        learnerPortalURL: environment.learnerPortalURL,
        telmetryUrl: environment.telmetryUrl,
      })
    })

    it('uses the appConfig block of the loaded configuration', async () => {
      const appConfig = {
        contentBucket: 'bucket',
        contentHost: 'https://content.org',
        baseUrl: 'https://base.org',
        portalURL: 'https://portal.org',
        learnerPortalURL: 'https://learner.org',
        telmetryUrl: 'https://telemetry.org',
      }
      http.post.mockReturnValue(formResponse({ appConfig }))

      await service.init()

      expect(service.appConfig).toEqual(appConfig)
      expect(service.baseUrl).toBe('https://base.org')
      expect(service.configDetails).toEqual({ appConfig })
    })

    it('uses the portal url as the learner portal url when that is not set', async () => {
      http.post.mockReturnValue(formResponse({ appConfig: { portalURL: 'https://portal.org' } }))

      await service.init()

      expect(service.appConfig.learnerPortalURL).toBe('https://portal.org')
    })

    it('uses empty strings when neither the configuration nor the environment sets a value', async () => {
      const saved = { ...environment }
      Object.assign(environment, {
        contentBucket: '', contentHost: '', baseUrl: '', portalURL: '', learnerPortalURL: '', telmetryUrl: '',
      })
      http.post.mockReturnValue(formResponse({}))

      await service.init()

      Object.assign(environment, saved)
      expect(service.appConfig).toEqual({
        contentBucket: '', contentHost: '', baseUrl: '', portalURL: '', learnerPortalURL: '', telmetryUrl: '',
      })
    })
  })

  describe('init', () => {
    beforeEach(() => http.post.mockReturnValue(formResponse({})))

    it('uses the saved website language', async () => {
      localStorage.setItem('websiteLanguage', 'hi')

      await service.init()

      expect(translate.use).toHaveBeenCalledWith('hi')
      expect(translate.setDefaultLang).not.toHaveBeenCalled()
    })

    it('defaults to English and saves it when no language is saved', async () => {
      await service.init()

      expect(translate.setDefaultLang).toHaveBeenCalledWith('en')
      expect(localStorage.getItem('websiteLanguage')).toBe('en')
      expect(translate.use).not.toHaveBeenCalled()
    })

    it('reads the page configuration of the multitenant portal', async () => {
      await service.init()

      expect(http.post).toHaveBeenCalledWith('/apis/v1/form/read', {
        request: {
          type: 'page',
          subType: expect.any(String),
          action: 'page-configuration',
          component: 'multitenant-portal',
          rootOrgId: '*',
        },
      })
    })

    it('initialises the widget resolver without restrictions', async () => {
      await service.init()

      expect(injector.get).toHaveBeenCalledWith(SbUiResolverService)
      expect(resolver.initialize).toHaveBeenCalledWith(null, null, null, null)
    })

    it('carries on when the widget resolver is not available', async () => {
      injector.get.mockImplementation(() => { throw new Error('no provider') })

      await expect(service.init()).resolves.toBeUndefined()
      expect(console.warn).toHaveBeenCalled()
    })
  })

  describe('page sub type', () => {
    const subTypeFor = async (pathname: string, hostname: string): Promise<string> => {
      jest.spyOn(window, 'location', 'get').mockReturnValue({ pathname, hostname } as Location)
      http.post.mockReturnValue(formResponse({}))

      await service.init()

      return http.post.mock.calls[0][1].request.subType
    }

    it('is the first path segment', async () => {
      expect(await subTypeFor('/experience/about', 'acme.example.org')).toBe('experience')
    })

    it('is the subdomain when the path has no segment', async () => {
      expect(await subTypeFor('/', 'acme.example.org')).toBe('acme')
    })

    it('is the tenant id in front of a page path', async () => {
      expect(await subTypeFor('/iiidem/partner-with-us', 'acme.example.org')).toBe('iiidem')
    })

    it('is the tenant id in front of a sub-page', async () => {
      expect(await subTypeFor('/igot-global/helpcenter', 'acme.example.org')).toBe('igot-global')
    })

    it.each(['/helpcenter', '/partner-with-us'])('is the subdomain when the path %s is a page, not a tenant id', async pathname => {
      expect(await subTypeFor(pathname, 'acme.example.org')).toBe('acme')
    })

    it('falls back to adikarmayogi on a sub-page of localhost', async () => {
      expect(await subTypeFor('/helpcenter', 'localhost')).toBe('adikarmayogi')
    })

    it.each([
      ['localhost', 'localhost'],
      ['www', 'www.example.org'],
      ['an empty host', ''],
    ])('falls back to adikarmayogi on %s', async (_case, hostname) => {
      expect(await subTypeFor('/', hostname)).toBe('adikarmayogi')
    })
  })

  describe('configuration fallbacks', () => {
    it('loads the tenant file when the form api fails', async () => {
      http.post.mockReturnValue(throwError(new Error('form api down')))
      const tenant = { appConfig: { baseUrl: 'https://tenant.org' } }
      tenantService.loadTenant.mockReturnValue(of(tenant))

      await service.init()

      expect(tenantService.loadTenant).toHaveBeenCalledWith('tenant1')
      expect(service.configDetails).toEqual(tenant)
      expect(service.baseUrl).toBe('https://tenant.org')
    })

    it('resolves with no configuration when the tenant file fails too', async () => {
      http.post.mockReturnValue(throwError(new Error('form api down')))
      tenantService.loadTenant.mockReturnValue(throwError(new Error('no tenant file')))

      await expect((service as any).setConfiDetails()).resolves.toBeNull()
      expect(console.error).toHaveBeenCalledWith('ERROR LOADING TENANT CONFIGURATION >', expect.any(Error))
    })

    it('keeps an empty configuration when the form response has no data', async () => {
      http.post.mockReturnValue(of(null))

      await service.init()

      expect(service.configDetails).toEqual({})
      expect(service.baseUrl).toBe(environment.baseUrl)
    })

    it('loads the tenant file when the form response is malformed', async () => {
      http.post.mockReturnValue(of({ result: null }))
      tenantService.loadTenant.mockReturnValue(of({ name: 'tenant' }))

      await service.init()

      expect(service.configDetails).toEqual({ name: 'tenant' })
    })

    it('fails with a clear error when the fallback cannot even start', async () => {
      http.post.mockReturnValue(throwError(new Error('form api down')))
      tenantService.getTenantFromUrl.mockImplementation(() => { throw new Error('bad url') })

      await expect(service.init()).rejects.toThrow('could not fetch configurations')
    })

    it('applies configuration passed in directly without calling the api', async () => {
      await (service as any).setConfiDetails({ appConfig: { baseUrl: 'https://direct.org' } })

      expect(http.post).not.toHaveBeenCalled()
      expect(service.baseUrl).toBe('https://direct.org')
    })
  })

  describe('accessibility widget', () => {
    const iconShown = () => document.body.classList.contains(SHOW_ACCESSIBILITY_ICON_CLASS)

    it('shows the floating icon when the loaded configuration asks for it', async () => {
      http.post.mockReturnValue(formResponse({ accessibilityWidget: { showFloatingIcon: true } }))

      await service.init()

      expect(iconShown()).toBe(true)
    })

    it('keeps the floating icon hidden when the configuration does not set it', async () => {
      http.post.mockReturnValue(formResponse({ name: 'tenant' }))

      await service.init()

      expect(iconShown()).toBe(false)
    })

    it('hides the floating icon again when a later configuration turns it off', async () => {
      await (service as any).setConfiDetails({ accessibilityWidget: { showFloatingIcon: true } })
      expect(iconShown()).toBe(true)

      await (service as any).setConfiDetails({ accessibilityWidget: { showFloatingIcon: false } })
      expect(iconShown()).toBe(false)
    })

    it('applies the flag from the tenant file when the form api fails', async () => {
      http.post.mockReturnValue(throwError(new Error('form api down')))
      tenantService.loadTenant.mockReturnValue(of({ accessibilityWidget: { showFloatingIcon: 'true' } }))

      await service.init()

      expect(iconShown()).toBe(true)
    })
  })
})
