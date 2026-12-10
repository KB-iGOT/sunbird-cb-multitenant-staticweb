import { EventService } from './event.service'

describe('EventService', () => {
  it('passes chatbot events to its subscribers', () => {
    const service = new EventService()
    const received: any[] = []
    jest.spyOn(console, 'log').mockImplementation(() => {})
    service.chatbotEvents$.subscribe(event => received.push(event))
    const event: any = { eventType: 'click', data: { id: 'chatbot-open' } }

    service.dispatchChatbotEvent(event)

    expect(received).toEqual([event])
  })

  it('exposes the general events stream', () => {
    expect(new EventService().events$).toBeDefined()
  })
})
