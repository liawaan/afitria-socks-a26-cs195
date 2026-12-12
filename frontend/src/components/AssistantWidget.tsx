import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { site } from '../data/site'
import { api } from '../lib/api'
import { appendAnswer, appendError, nextMessages } from '../lib/chat'
import type { ChatMessage } from '../lib/chat'

function goToWholesaleForm(closePopup: () => void) {
  closePopup()
  const section = document.getElementById('form-partai-besar')
  if (!section) return
  const reduceMotion =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  section.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
  const nameInput = document.getElementById('lead-name')
  if (nameInput instanceof HTMLElement) nameInput.focus({ preventScroll: true })
}

interface AssistantWidgetProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

export default function AssistantWidget({ open: controlledOpen, onOpenChange }: AssistantWidgetProps = {}) {
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = useCallback(
    (next: boolean | ((current: boolean) => boolean)) => {
      const resolved = typeof next === 'function' ? next(open) : next
      if (onOpenChange) {
        onOpenChange(resolved)
      } else {
        setInternalOpen(resolved)
      }
    },
    [open, onOpenChange],
  )
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const lastQuery = useRef('')

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, setOpen])

  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight
    }
  }, [messages, pending, open])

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
        <div className="chat-bubble__actions">
          <a className="btn btn--secondary chat-mini-btn" href={shopeeUrl} target="_blank" rel="noopener noreferrer">
            {site.asisten.actionShopee}
          </a>
        </div>
      )
    }

    if (message.action === 'form') {
      return (
        <div className="chat-bubble__actions">
          <button
            type="button"
            className="btn btn--primary chat-mini-btn"
            onClick={() => goToWholesaleForm(() => setOpen(false))}
          >
            {site.asisten.actionForm}
          </button>
        </div>
      )
    }

    if (message.action === 'clarify') {
      return (
        <div className="chat-bubble__actions">
          <button
            type="button"
            className="btn btn--secondary chat-mini-btn"
            onClick={() => fillSample(site.asisten.sampleQuestions[0])}
          >
            Tanya Produk
          </button>
          <a className="btn btn--secondary chat-mini-btn" href={shopeeUrl} target="_blank" rel="noopener noreferrer">
            Beli Eceran (Shopee)
          </a>
          <button
            type="button"
            className="btn btn--primary chat-mini-btn"
            onClick={() => goToWholesaleForm(() => setOpen(false))}
          >
            Pesan Partai Besar
          </button>
        </div>
      )
    }

    if (message.action === 'handoff') {
      const waUrl = message.links?.whatsapp
      return (
        <div className="chat-bubble__actions">
          {waUrl ? (
            <a className="btn btn--primary chat-mini-btn" href={waUrl} target="_blank" rel="noopener noreferrer">
              Hubungi Admin via WhatsApp
            </a>
          ) : (
            <button
              type="button"
              className="btn btn--primary chat-mini-btn"
              onClick={() => goToWholesaleForm(() => setOpen(false))}
            >
              Isi Form Hubungi Pengelola
            </button>
          )}
          <span className="chat-handoff-hours">Jam layanan: Senin–Sabtu, 08.00–16.00 WIB</span>
        </div>
      )
    }

    if (message.action === 'decline') {
      return (
        <div className="chat-bubble__actions">
          <button
            type="button"
            className="btn btn--secondary chat-mini-btn"
            onClick={() => fillSample(site.asisten.sampleQuestions[0])}
          >
            {site.asisten.actionSpecs}
          </button>
          <a className="btn btn--secondary chat-mini-btn" href={shopeeUrl} target="_blank" rel="noopener noreferrer">
            {site.asisten.actionShopee}
          </a>
          <button
            type="button"
            className="btn btn--secondary chat-mini-btn"
            onClick={() => goToWholesaleForm(() => setOpen(false))}
          >
            {site.asisten.actionForm}
          </button>
        </div>
      )
    }

    return null
  }

  return (
    <div className="fab-root" aria-label="Akses cepat Afitria AI">
      {open && (
        <section
          className="chat-popup"
          role="dialog"
          aria-modal="false"
          aria-labelledby="afitria-ai-title"
        >
          <div className="chat-popup__header">
            <div className="chat-popup__brand">
              <span className="chat-popup__avatar" aria-hidden="true">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2l2.1 6.1L20 10l-5.9 1.9L12 18l-2.1-6.1L4 10l5.9-1.9L12 2z"
                    fill="currentColor"
                  />
                  <path
                    d="M19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z"
                    fill="currentColor"
                    opacity="0.85"
                  />
                </svg>
              </span>
              <div>
                <h2 id="afitria-ai-title" className="chat-popup__title">
                  Afitria AI
                </h2>
                <p className="chat-popup__sub">Asisten informasi produk</p>
              </div>
            </div>
            <button
              type="button"
              className="chat-popup__close"
              aria-label="Tutup chat Afitria AI"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </div>

          <div
            ref={bodyRef}
            className="chat-popup__body"
            role="log"
            aria-live="polite"
            aria-label={site.asisten.transcriptLabel}
          >
            {messages.length === 0 && !pending ? (
              <div className="chat-popup__welcome">
                <p className="chat-bubble chat-bubble--bot">
                  Halo! Saya Afitria AI. Tanya seputar bahan nilon, ukuran, harga eceran, atau
                  pesanan partai besar kaos kaki Afitria Socks.
                </p>
                <p className="chat-popup__sample-label">{site.asisten.sampleLabel}</p>
                <div className="chat-popup__chips">
                  {site.asisten.sampleQuestions.map((question) => (
                    <button
                      key={question}
                      type="button"
                      className="widget-chip chat-popup__chip"
                      onClick={() => fillSample(question)}
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ol className="chat-popup__list">
                {messages.map((message, index) => (
                  <li
                    key={`${message.role}-${index}`}
                    className={
                      message.role === 'user'
                        ? 'chat-popup__item chat-popup__item--user'
                        : 'chat-popup__item chat-popup__item--bot'
                    }
                  >
                    <div
                      className={
                        message.role === 'user'
                          ? 'chat-bubble chat-bubble--user'
                          : 'chat-bubble chat-bubble--bot'
                      }
                    >
                      <p className="whitespace-pre-line">{message.text}</p>
                      {actionsFor(message)}
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {pending && (
              <p className="chat-bubble chat-bubble--bot chat-bubble--typing" role="status">
                {site.asisten.loading}
              </p>
            )}

            {failed && (
              <button
                type="button"
                className="btn btn--secondary chat-mini-btn mt-2"
                onClick={() => void ask(lastQuery.current, false)}
              >
                {site.asisten.retry}
              </button>
            )}
          </div>

          <form className="chat-popup__footer" onSubmit={onSubmit}>
            <label className="sr-only" htmlFor="asisten-input">
              {site.asisten.inputLabel}
            </label>
            <input
              id="asisten-input"
              ref={inputRef}
              className="widget-input chat-popup__input"
              type="text"
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder={site.asisten.placeholder}
              autoComplete="off"
              maxLength={300}
            />
            <button
              className="btn btn--primary chat-popup__send"
              type="submit"
              disabled={pending || input.trim().length === 0}
            >
              {site.asisten.send}
            </button>
          </form>
        </section>
      )}

      <div className="fab-dock">
        <button
          type="button"
          className={open ? 'fab-circle fab-circle--ai fab-trigger--open' : 'fab-ai-unified'}
          aria-expanded={open}
          aria-label={open ? 'Sembunyikan chat Afitria AI' : 'Tanya Produk dengan Afitria AI'}
          title={open ? 'Sembunyikan chat Afitria AI' : 'Tanya Produk dengan Afitria AI'}
          onClick={() => setOpen((current) => !current)}
        >
          {open ? (
            <span className="fab-circle__x" aria-hidden="true">
              ×
            </span>
          ) : (
            <>
              <span className="fab-ai-unified__label">Punya pertanyaan? klik disini</span>
              <span className="fab-ai-unified__icon" aria-hidden="true">
                <svg
                  className="fab-ai-sparkle"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                >
                  <path
                    d="M12 2l2.1 6.1L20 10l-5.9 1.9L12 18l-2.1-6.1L4 10l5.9-1.9L12 2z"
                    fill="currentColor"
                  />
                  <path
                    d="M19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1 1-3z"
                    fill="currentColor"
                    opacity="0.85"
                  />
                </svg>
              </span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
