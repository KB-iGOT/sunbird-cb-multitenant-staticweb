import { Component } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { InitService } from '../../services/init.service'
import { PipePublicURL } from './pipe-public-URL.pipe'
import { PipePublicURLModule } from './pipe-public-URL.module'

describe('PipePublicURL', () => {
  let pipe: PipePublicURL

  beforeEach(() => {
    const initSvc = { appConfig: { portalURL: 'https://portal.org', contentBucket: 'bucket' } }
    pipe = new PipePublicURL(initSvc as unknown as InitService)
  })

  it('rewrites a content url to the public portal bucket', () => {
    expect(pipe.transform('https://storage.org/old-bucket/content/do_123/image.png'))
      .toBe('https://portal.org/bucket/content/do_123/image.png')
  })

  it('keeps the path after the last /content segment', () => {
    expect(pipe.transform('https://storage.org/content/a/content/b.png'))
      .toBe('https://portal.org/bucket/content/b.png')
  })

  it('appends a path without /content as it is', () => {
    expect(pipe.transform('/images/logo.png')).toBe('https://portal.org/bucket/content/images/logo.png')
  })

  it.each([[''], [null], [undefined]])('returns an empty string for %p', value => {
    expect(pipe.transform(value as any)).toBe('')
  })

  it('is usable in templates through its module', () => {
    @Component({ template: `{{ url | pipePublicURL }}`, standalone: true, imports: [PipePublicURLModule] })
    class HostComponent { url = '/content/a.png' }

    TestBed.configureTestingModule({
      imports: [HostComponent],
      providers: [{ provide: InitService, useValue: { appConfig: { portalURL: 'https://portal.org', contentBucket: 'b' } } }],
    })
    const fixture = TestBed.createComponent(HostComponent)
    fixture.detectChanges()

    expect(fixture.nativeElement.textContent).toBe('https://portal.org/b/content/a.png')
  })
})
