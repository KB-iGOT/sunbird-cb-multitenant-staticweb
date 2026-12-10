import { TestBed } from '@angular/core/testing'
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing'
import { TenantService } from './tenant.service'

describe('TenantService', () => {
  let service: TenantService
  let http: HttpTestingController

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [HttpClientTestingModule] })
    service = TestBed.inject(TenantService)
    http = TestBed.inject(HttpTestingController)
  })

  afterEach(() => http.verify())

  describe('loadTenant', () => {
    it('loads the tenant file, publishes it and caches it', () => {
      const current: any[] = []
      service.getCurrentTenant().subscribe(tenant => current.push(tenant))
      let loaded: any

      service.loadTenant('tenant1').subscribe(tenant => loaded = tenant)
      http.expectOne('assets/tenants/tenant1.json').flush({ name: 'Tenant 1' })

      expect(loaded).toEqual({ name: 'Tenant 1' })
      expect(current).toEqual([null, { name: 'Tenant 1' }])

      // second load comes from the cache, without a request
      let cached: any
      service.loadTenant('tenant1').subscribe(tenant => cached = tenant)
      http.expectNone('assets/tenants/tenant1.json')
      expect(cached).toEqual({ name: 'Tenant 1' })
      expect(current.length).toBe(3)
    })

    it('publishes and returns null when the file cannot be loaded', () => {
      jest.spyOn(console, 'error').mockImplementation(() => {})
      const current: any[] = []
      service.getCurrentTenant().subscribe(tenant => current.push(tenant))
      let loaded: any = 'not set'

      service.loadTenant('missing').subscribe(tenant => loaded = tenant)
      http.expectOne('assets/tenants/missing.json').flush('', { status: 404, statusText: 'Not Found' })

      expect(loaded).toBeNull()
      expect(current).toEqual([null, null])
    })
  })

  describe('getTenantFromUrl', () => {
    const setLocation = (hostname: string, search = '') => {
      jest.spyOn(window, 'location', 'get').mockReturnValue({ hostname, search } as Location)
    }

    afterEach(() => jest.restoreAllMocks())

    it('prefers the tenant query parameter', () => {
      setLocation('acme.example.org', '?tenant=beta')
      expect(service.getTenantFromUrl()).toBe('beta')
    })

    it('uses the subdomain', () => {
      setLocation('acme.example.org')
      expect(service.getTenantFromUrl()).toBe('acme')
    })

    it.each(['localhost', 'www.example.org'])('falls back to tenant1 on %s', hostname => {
      setLocation(hostname)
      expect(service.getTenantFromUrl()).toBe('tenant1')
    })
  })

  it('applies the theme colours and mode classes', () => {
    document.body.classList.add('night-mode')

    service.applyTheme({ primaryColor: '#111', secondaryColor: '#222', backgroundColor: '#fff', textColor: '#000' })

    const root = document.documentElement.style
    expect(root.getPropertyValue('--primary-color')).toBe('#111')
    expect(root.getPropertyValue('--secondary-color')).toBe('#222')
    expect(root.getPropertyValue('--background-color')).toBe('#fff')
    expect(root.getPropertyValue('--text-color')).toBe('#000')
    expect(document.body.classList).toContain('theme-igot')
    expect(document.body.classList).toContain('day-mode')
    expect(document.body.classList).not.toContain('night-mode')

    service.applyTheme({ mode: 'night-mode' })
    expect(document.body.classList).toContain('night-mode')
    expect(document.body.classList).not.toContain('day-mode')
  })

  it('updates the favicon when there is one', () => {
    service.updateFavicon('no-favicon.ico')

    const link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
    service.updateFavicon('https://example.org/favicon.ico')

    expect(link.href).toBe('https://example.org/favicon.ico')
    link.remove()
  })

  it('updates the document title', () => {
    service.updateTitle('Karmayogi')
    expect(document.title).toBe('Karmayogi')
  })
})
