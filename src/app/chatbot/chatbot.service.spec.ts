import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ChatbotService } from './chatbot.service';
import { InitService } from '../services/init.service';
import { environment } from 'src/environments/environment';

describe('ChatbotService', () => {
  let service: ChatbotService;
  let http: HttpTestingController;
  let initSvc: { configDetails: any };

  const configure = (jagochatbot: any) => {
    initSvc.configDetails = { jagochatbot };
  };

  beforeEach(() => {
    initSvc = { configDetails: null };
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [{ provide: InitService, useValue: initSvc }],
    });
    service = TestBed.inject(ChatbotService);
    http = TestBed.inject(HttpTestingController);
    configure({ apiUrl: 'https://chat.example.com/api/v1', apiKey: 'tenant-key' });
  });

  afterEach(() => http.verify());

  it('posts the query, history, language and top_k to the configured url', () => {
    let response: any;
    service.sendMessage('Hi', [{ role: 'assistant', content: 'Welcome' }], 'hin').subscribe(r => response = r);

    const request = http.expectOne('https://chat.example.com/api/v1/chat');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      query: 'Hi',
      messages: [{ role: 'assistant', content: 'Welcome' }, { role: 'user', content: 'Hi' }],
      language: 'hin',
      top_k: 10,
    });
    request.flush({ answer: 'Hello' });
    expect(response).toEqual({ answer: 'Hello' });
  });

  it('does not repeat the query when it is already the last user turn', () => {
    service.sendMessage('Hi', [{ role: 'user', content: 'Hi' }]).subscribe();

    const request = http.expectOne('https://chat.example.com/api/v1/chat');
    expect(request.request.body.messages).toEqual([{ role: 'user', content: 'Hi' }]);
    expect(request.request.body.language).toBe('eng');
    request.flush({});
  });

  it.each([
    ['an assistant turn with the same text', [{ role: 'assistant', content: 'Hi' }]],
    ['a different user turn', [{ role: 'user', content: 'Hello' }]],
  ])('appends the query after %s', (_case, history: any) => {
    service.sendMessage('Hi', history).subscribe();

    const request = http.expectOne('https://chat.example.com/api/v1/chat');
    expect(request.request.body.messages).toEqual([...history, { role: 'user', content: 'Hi' }]);
    request.flush({});
  });

  it('sends the api key as x-api-key and bearer token', () => {
    service.sendMessage('Hi').subscribe();

    const request = http.expectOne('https://chat.example.com/api/v1/chat');
    expect(request.request.headers.get('Content-Type')).toBe('application/json');
    expect(request.request.headers.get('x-api-key')).toBe('tenant-key');
    expect(request.request.headers.get('Authorization')).toBe('Bearer tenant-key');
    request.flush({});
  });

  it('sends no auth headers without an api key', () => {
    const originalKey = environment.chatbotApiKey;
    environment.chatbotApiKey = '';
    configure({ apiUrl: 'https://chat.example.com/api/v1', apiKey: '' });

    service.sendMessage('Hi').subscribe();

    const request = http.expectOne('https://chat.example.com/api/v1/chat');
    expect(request.request.headers.has('x-api-key')).toBe(false);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
    environment.chatbotApiKey = originalKey;
  });

  it('fails when the backend does not answer within 45 seconds', fakeAsync(() => {
    let error: any;
    service.sendMessage('Hi').subscribe({ error: e => error = e });
    const request = http.expectOne('https://chat.example.com/api/v1/chat');

    tick(45000);

    expect(error).toBeDefined();
    expect(error.name).toBe('TimeoutError');
    expect(request.cancelled).toBe(true);
  }));
});
