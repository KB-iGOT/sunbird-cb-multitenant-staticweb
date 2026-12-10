import { ComponentFixture, TestBed, fakeAsync, tick, flush } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { ChatbotComponent } from './chatbot.component';
import { ChatbotService } from './chatbot.service';
import { CHATBOT_ERROR_MESSAGE } from './chatbot.constants';
import { AppTelemetryService } from '../services/telemetry.service';

describe('ChatbotComponent', () => {
  let fixture: ComponentFixture<ChatbotComponent>
  let component: ChatbotComponent
  let chatbotSvc: { sendMessage: jest.Mock }
  let telemetrySvc: { raiseInteract: jest.Mock, raiseImpression: jest.Mock, raiseEvents: jest.Mock }

  beforeEach(() => {
    chatbotSvc = { sendMessage: jest.fn() }
    telemetrySvc = { raiseInteract: jest.fn(), raiseImpression: jest.fn(), raiseEvents: jest.fn() }
    TestBed.configureTestingModule({
      imports: [ChatbotComponent],
      providers: [
        { provide: ChatbotService, useValue: chatbotSvc },
        { provide: AppTelemetryService, useValue: telemetrySvc },
      ],
    })
    fixture = TestBed.createComponent(ChatbotComponent)
    component = fixture.componentInstance
    fixture.detectChanges()
  })

  it('opens the panel from the launcher and closes it again', () => {
    const host: HTMLElement = fixture.nativeElement
    host.querySelector<HTMLButtonElement>('.floating-chat-btn')!.click()
    fixture.detectChanges()
    expect(component.isOpen).toBe(true)
    expect(host.querySelector('.chatbot-panel')!.classList).toContain('open')
    expect(host.querySelector('.floating-chat-btn')).toBeNull()

    component.close()
    fixture.detectChanges()
    expect(host.querySelector('.chatbot-panel')!.classList).not.toContain('open')
  })

  it('raises the chatbot-open interact and impression together, once per open', () => {
    component.open()
    component.open()

    // One call, so both events share a single START/END pair.
    expect(telemetrySvc.raiseEvents).toHaveBeenCalledTimes(1)
    expect(telemetrySvc.raiseEvents).toHaveBeenCalledWith([
      { eid: 'INTERACT', edata: { type: 'click', subtype: 'Jago', id: 'chatbot-open' } },
      { eid: 'IMPRESSION', edata: { subtype: 'chatbot-open' } },
    ])
    expect(telemetrySvc.raiseInteract).not.toHaveBeenCalled()
    expect(telemetrySvc.raiseImpression).not.toHaveBeenCalled()

    component.close()
    component.open()
    expect(telemetrySvc.raiseEvents).toHaveBeenCalledTimes(2)
  })

  it('raises language-change-existing with the current language when the language menu opens', () => {
    const host: HTMLElement = fixture.nativeElement
    component.open()
    fixture.detectChanges()
    telemetrySvc.raiseInteract.mockClear()

    host.querySelector<HTMLButtonElement>('.lang-pill-btn')!.click()
    fixture.detectChanges()

    expect(component.isLangMenuOpen).toBe(true)
    expect(telemetrySvc.raiseInteract).toHaveBeenCalledTimes(1)
    expect(telemetrySvc.raiseInteract).toHaveBeenCalledWith({
      type: 'click', subtype: 'English', id: 'language-change-existing',
    })

    // Closing the menu with the same button is not a language-change click.
    host.querySelector<HTMLButtonElement>('.lang-pill-btn')!.click()
    expect(component.isLangMenuOpen).toBe(false)
    expect(telemetrySvc.raiseInteract).toHaveBeenCalledTimes(1)
  })

  it('raises language-change-target with the chosen language, by its English name', () => {
    const host: HTMLElement = fixture.nativeElement
    component.open()
    fixture.detectChanges()
    host.querySelector<HTMLButtonElement>('.lang-pill-btn')!.click()
    fixture.detectChanges()
    telemetrySvc.raiseInteract.mockClear()

    // Hindi is labelled in Devanagari; telemetry still gets "Hindi".
    host.querySelectorAll<HTMLButtonElement>('.lang-item')[1].click()
    fixture.detectChanges()

    expect(component.selectedLanguage.code).toBe('hin')
    expect(component.isLangMenuOpen).toBe(false)
    expect(telemetrySvc.raiseInteract).toHaveBeenCalledTimes(1)
    expect(telemetrySvc.raiseInteract).toHaveBeenCalledWith({
      type: 'click', subtype: 'Hindi', id: 'language-change-target',
    })

    // Reopening the menu now reports Hindi as the existing language.
    host.querySelector<HTMLButtonElement>('.lang-pill-btn')!.click()
    expect(telemetrySvc.raiseInteract).toHaveBeenLastCalledWith({
      type: 'click', subtype: 'Hindi', id: 'language-change-existing',
    })
  })

  it('gives every language an English name for telemetry', () => {
    component.languages.forEach(lang => expect(lang.name).toMatch(/^[A-Za-z]+$/))
  })

  it('sends the query with history and language, then types out the formatted answer', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(of({ answer: 'Hello **there**\nfriend' }))
    component.selectLanguage(component.languages[1])
    component.inputText = 'Hi'
    component.sendMessage()

    expect(chatbotSvc.sendMessage).toHaveBeenCalledWith('Hi', [{ role: 'user', content: 'Hi' }], 'hin')
    expect(component.showSuggestions).toBe(false)
    expect(component.inputText).toBe('')

    flush()
    const bot = component.messages[1]
    expect(bot.typing).toBe(false)
    expect(bot.html).toBe('Hello <strong>there</strong><br>friend')
  }))

  it('escapes HTML in bot answers', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(of({ answer: '<img src=x onerror=alert(1)>' }))
    component.inputText = 'x'
    component.sendMessage()
    flush()
    expect(component.messages[1].html).toBe('&lt;img src=x onerror=alert(1)&gt;')
  }))

  it('shows an error message when the request fails and leaves it out of the history', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(throwError(() => new Error('down')))
    jest.spyOn(console, 'error').mockImplementation(() => {})
    component.inputText = 'first'
    component.sendMessage()
    tick()
    expect(component.messages[1]).toEqual(expect.objectContaining({ text: CHATBOT_ERROR_MESSAGE, isError: true }))
    expect(component.isWaiting).toBe(false)

    chatbotSvc.sendMessage.mockReturnValue(of({ answer: 'ok' }))
    component.inputText = 'second'
    component.sendMessage()
    expect(chatbotSvc.sendMessage).toHaveBeenLastCalledWith('second', [
      { role: 'user', content: 'first' },
      { role: 'user', content: 'second' },
    ], 'eng')
    flush()
  }))

  it('ignores empty input and sends while a reply is pending', () => {
    component.inputText = '   '
    component.sendMessage()
    expect(chatbotSvc.sendMessage).not.toHaveBeenCalled()

    chatbotSvc.sendMessage.mockReturnValue(of())
    component.inputText = 'one'
    component.sendMessage()
    component.inputText = 'two'
    component.sendMessage()
    expect(chatbotSvc.sendMessage).toHaveBeenCalledTimes(1)
  })

  it('allows only one feedback choice per message', () => {
    const message: any = { sender: 'bot', text: 'a' }
    component.setFeedback(message, 'up')
    component.setFeedback(message, 'down')
    expect(message.feedback).toBe('up')
  })

  describe('panel', () => {
    it('focuses the input after opening', fakeAsync(() => {
      component.open()
      fixture.detectChanges()
      const input: HTMLInputElement = fixture.nativeElement.querySelector('.chat-input')
      const focus = jest.spyOn(input, 'focus')

      tick()

      expect(focus).toHaveBeenCalled()
    }))

    it('toggles the expanded view', () => {
      component.toggleExpand()
      expect(component.isExpanded).toBe(true)
      component.toggleExpand()
      expect(component.isExpanded).toBe(false)
    })

    it('closes the language menu with the panel', () => {
      component.isLangMenuOpen = true
      component.close()
      expect(component.isLangMenuOpen).toBe(false)
    })
  })

  describe('language menu outside clicks', () => {
    beforeEach(() => {
      component.open()
      fixture.detectChanges()
      component.isLangMenuOpen = true
    })

    it('closes on a click outside the menu', () => {
      document.body.click()
      expect(component.isLangMenuOpen).toBe(false)
    })

    it('stays open on a click inside the menu', () => {
      fixture.nativeElement.querySelector('.lang-menu-header').click()
      expect(component.isLangMenuOpen).toBe(true)
    })

    it('ignores clicks while closed', () => {
      component.isLangMenuOpen = false
      component.onDocumentClick({ target: document.body } as any)
      expect(component.isLangMenuOpen).toBe(false)
    })
  })

  it('uses the placeholder of the selected language, or English for one without', () => {
    expect(component.placeholder).toBe('Ask about schemes, scholarships, eligibility...')
    component.selectedLanguage = { ...component.languages[0], code: 'xyz' }
    expect(component.placeholder).toBe('Ask about schemes, scholarships, eligibility...')
    component.selectedLanguage = component.languages[1]
    expect(component.placeholder).toBe('योजनाओं, छात्रवृत्ति, पात्रता के बारे में पूछें...')
  })

  it('sends a suggestion as the query', () => {
    chatbotSvc.sendMessage.mockReturnValue(of())
    component.sendSuggestion('What schemes exist?')
    expect(chatbotSvc.sendMessage).toHaveBeenCalledWith('What schemes exist?', expect.any(Array), 'eng')
  })

  it('shows the error message for a reply without an answer', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(of({ answer: '' }))
    component.inputText = 'x'
    component.sendMessage()
    flush()
    expect(component.messages[1]).toEqual(expect.objectContaining({ text: CHATBOT_ERROR_MESSAGE, isError: true }))
  }))

  it('scrolls the messages to the bottom', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(of())
    const area: HTMLElement = fixture.nativeElement.querySelector('.chat-body')
    Object.defineProperty(area, 'scrollHeight', { value: 500, configurable: true })
    component.inputText = 'x'
    component.sendMessage()

    tick()

    expect(area.scrollTop).toBe(500)
  }))

  it('tracks messages by index', () => {
    expect(component.trackByIndex(3)).toBe(3)
  })

  describe('copy', () => {
    const originalClipboard = navigator.clipboard

    afterEach(() => {
      Object.defineProperty(navigator, 'clipboard', { value: originalClipboard, configurable: true })
    })

    it('copies the text without bold markers and marks it copied for 2 seconds', fakeAsync(() => {
      const writeText = jest.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
      const message: any = { sender: 'bot', text: 'Use **this** scheme' }

      component.copyMessage(message)
      flush()

      expect(writeText).toHaveBeenCalledWith('Use this scheme')
      expect(message.copied).toBe(false)
    }))

    it('shows the copied state until the timer runs', fakeAsync(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: { writeText: jest.fn().mockResolvedValue(undefined) }, configurable: true,
      })
      const message: any = { sender: 'bot', text: 'a' }

      component.copyMessage(message)
      tick()
      expect(message.copied).toBe(true)
      tick(2000)
      expect(message.copied).toBe(false)
    }))

    it('does nothing without clipboard support', () => {
      Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
      const message: any = { sender: 'bot', text: 'a' }

      component.copyMessage(message)

      expect(message.copied).toBeUndefined()
    })
  })

  describe('voice input', () => {
    let recognition: any
    let alertSpy: jest.SpyInstance

    beforeEach(() => {
      recognition = { start: jest.fn(), abort: jest.fn() }
      ;(window as any).SpeechRecognition = jest.fn(() => recognition)
      alertSpy = jest.spyOn(window, 'alert').mockImplementation(() => {})
    })

    afterEach(() => {
      delete (window as any).SpeechRecognition
      delete (window as any).webkitSpeechRecognition
      alertSpy.mockRestore()
    })

    it('alerts when the browser has no speech recognition', () => {
      delete (window as any).SpeechRecognition

      component.startVoiceInput()

      expect(alertSpy).toHaveBeenCalledWith('Voice recognition is not supported in your browser.')
    })

    it('listens in the locale of the selected language and fills the input', () => {
      component.selectedLanguage = component.languages[1]
      component.startVoiceInput()

      expect(recognition.lang).toBe('hi-IN')
      expect(recognition.interimResults).toBe(false)
      expect(recognition.start).toHaveBeenCalled()

      recognition.onstart()
      expect(component.isListening).toBe(true)
      recognition.onresult({ results: [[{ transcript: 'scholarship' }]] })
      expect(component.inputText).toBe('scholarship')
      recognition.onend()
      expect(component.isListening).toBe(false)
    })

    it('uses the webkit prefixed api and en-IN for a language without a locale', () => {
      delete (window as any).SpeechRecognition
      ;(window as any).webkitSpeechRecognition = jest.fn(() => recognition)
      component.selectedLanguage = { ...component.languages[0], code: 'xyz' }

      component.startVoiceInput()

      expect(recognition.lang).toBe('en-IN')
    })

    it('alerts and stops listening when recognition fails', () => {
      component.startVoiceInput()
      recognition.onstart()

      recognition.onerror()

      expect(component.isListening).toBe(false)
      expect(alertSpy).toHaveBeenCalledWith('Voice recognition failed. Please try again.')
    })

    it('does not start a second recognition while listening', () => {
      component.isListening = true

      component.startVoiceInput()

      expect((window as any).SpeechRecognition).not.toHaveBeenCalled()
    })

    it('aborts recognition on destroy', () => {
      component.startVoiceInput()

      fixture.destroy()

      expect(recognition.abort).toHaveBeenCalled()
      expect(recognition.onend).toBeNull()
      expect(recognition.onerror).toBeNull()
    })
  })

  it('stops typing out an answer once destroyed', fakeAsync(() => {
    chatbotSvc.sendMessage.mockReturnValue(of({ answer: 'one two three' }))
    component.inputText = 'x'
    component.sendMessage()
    const bot = component.messages[1]

    fixture.destroy()
    flush()

    expect(bot.typing).toBe(true)
    expect(bot.html).toBe('one')
  }))
})
