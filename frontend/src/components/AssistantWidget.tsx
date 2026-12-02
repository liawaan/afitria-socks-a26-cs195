import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import { appendAnswer, appendError, nextMessages } from '../lib/chat'
import type { ChatMessage } from '../lib/chat'

function goToWholesaleForm() {
  const section = document.getElementById('form-partai-besar')
  if (!section) return
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  const nameInput = document.getElementById('lead-name')
  if (nameInput instanceof HTMLElement) nameInput.focus({ preventScroll: true })
}

export default function AssistantWidget() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const lastQuery = useRef('')

  async function ask(text: string, addUserMessage: boolean) {
    const question = text.trim()
    if (question.length === 0 || pending) return
    if (addUserMessage) setMessages((history) => nextMessages(history, question))
    setInput('')
    setPending(true)
    setFailed(false)
    lastQuery.current = question
    try {
      const answer = await api.ask(question)
      setMessages((history) => appendAnswer(history, answer))
    } catch {
      setMessages((history) => appendError(history, site.asisten.errorPrefix))
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void ask(input, true)
  }

  function fillSample(question: string) {
    setInput(question)
    inputRef.current?.focus()
  }

  function actionsFor(message: ChatMessage) {
    if (message.role !== 'assistant' || !message.action) return null
    const shopeeUrl = message.links?.shopee ?? site.links.shopee

    if (message.action === 'shopee') {
      return (
        <p className="mt-3">
          <a className="btn btn--secondary" href={shopeeUrl} target="_blank" rel="noopener noreferrer">
            {site.asisten.actionShopee}
          </a>
        </p>
      )
    }

    if (message.action === 'form') {
      return (
        <p className="mt-3">
          <button type="button" className="btn btn--primary" onClick={goToWholesaleForm}>
            {site.asisten.actionForm}
          </button>
        </p>
      )
    }

    if (message.action === 'decline') {
      return (
        <div className="mt-3">
          <p className="widget-muted">{site.asisten.declineLead}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => fillSample(site.asisten.sampleQuestions[0])}
            >
              {site.asisten.actionSpecs}
            </button>
            <a className="btn btn--secondary" href={shopeeUrl} target="_blank" rel="noopener noreferrer">
              {site.asisten.actionShopee}
            </a>
            <button type="button" className="btn btn--secondary" onClick={goToWholesaleForm}>
              {site.asisten.actionForm}
            </button>
          </div>
        </div>
      )
    }

    return null
  }

  return (
    <section id="asisten" className="section widget-section" aria-labelledby="asisten-h">
      <div className="wrap grid">
        <div className="span-5">
          <div className="section-head">
            <h2 id="asisten-h">{site.asisten.title}</h2>
          </div>
          <p className="widget-muted max-w-[48ch]">{site.asisten.hint}</p>
          <p className="mt-6 text-sm font-medium" id="asisten-contoh-label">
            {site.asisten.sampleLabel}
          </p>
          <div
            className="mt-2 flex flex-wrap items-center gap-2"
            role="group"
            aria-labelledby="asisten-contoh-label"
          >
            {site.asisten.sampleQuestions.map((question) => (
              <button
                key={question}
                type="button"
                className="widget-chip"
                onClick={() => fillSample(question)}
              >
                {question}
              </button>
            ))}
          </div>
        </div>

        <div className="span-7 start-6">
          <div
            className="widget-panel"
            role="log"
            aria-live="polite"
            aria-label={site.asisten.transcriptLabel}
          >
            {messages.length === 0 && !pending ? (
              <p className="widget-muted">{site.asisten.empty}</p>
            ) : (
              <ol className="widget-log">
                {messages.map((message, index) => (
                  <li key={`${message.role}-${index}`}>
                    <p className="widget-muted font-medium">
                      {message.role === 'user' ? site.asisten.youLabel : site.asisten.assistantLabel}
                    </p>
                    <p className="mt-1 whitespace-pre-line">{message.text}</p>
                    {actionsFor(message)}
                  </li>
                ))}
              </ol>
            )}
            {pending && (
              <p className="mt-4 widget-muted" role="status">
                {site.asisten.loading}
              </p>
            )}
          </div>

          {failed && (
            <button
              type="button"
              className="btn btn--secondary mt-3"
              onClick={() => void ask(lastQuery.current, false)}
            >
              {site.asisten.retry}
            </button>
          )}

          <form className="mt-4" onSubmit={onSubmit}>
            <label className="widget-field-label" htmlFor="asisten-input">
              {site.asisten.inputLabel}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <input
                id="asisten-input"
                ref={inputRef}
                className="widget-input"
                type="text"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={site.asisten.placeholder}
                autoComplete="off"
                maxLength={300}
              />
              <button
                className="btn btn--primary"
                type="submit"
                disabled={pending || input.trim().length === 0}
              >
                {pending ? site.asisten.loading : site.asisten.send}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
