import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api'
import { getSocket } from '../socket'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { formatDateTime } from '../utils/format'
import Icon from './Icon'

// Event ka live chat room (Socket.IO)
export default function EventChat({ eventId }) {
  const { user } = useAuth()
  const toast = useToast()
  const [messages, setMessages] = useState([])
  const [count, setCount] = useState(0)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)

  // Purani history (sirf login users ke liye)
  useEffect(() => {
    if (!user) {
      setMessages([])
      return
    }
    api
      .get(`/events/${eventId}/messages`)
      .then(({ data }) => setMessages(data))
      .catch(() => {})
  }, [eventId, user])

  // Room join + live listeners
  useEffect(() => {
    const socket = getSocket()
    const join = () => socket.emit('room:join', eventId, () => {})

    const onMessage = (msg) => {
      if (String(msg.event) !== String(eventId)) return
      setMessages((prev) => (prev.some((m) => m._id === msg._id) ? prev : [...prev, msg]))
    }
    const onCount = (payload) => {
      if (payload.eventId === String(eventId)) setCount(payload.count)
    }

    socket.on('connect', join)
    socket.on('chat:message', onMessage)
    socket.on('room:count', onCount)
    if (socket.connected) join()

    return () => {
      socket.off('connect', join)
      socket.off('chat:message', onMessage)
      socket.off('room:count', onCount)
      socket.emit('room:leave', eventId)
    }
  }, [eventId, user?._id])

  // Naya message aane par list ke andar neeche scroll karo
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const send = (e) => {
    e.preventDefault()
    const clean = text.trim()
    if (!clean || sending) return
    setSending(true)
    getSocket().emit('chat:send', { eventId, text: clean }, (res) => {
      setSending(false)
      if (res?.ok) setText('')
      else toast.error(res?.reason || 'Message could not be sent')
    })
  }

  return (
    <section className="chat" aria-label="Event chat">
      <header className="chat-head">
        <h3>
          <Icon name="chat" size={18} /> Event chat
        </h3>
        <span className="live-dot">{count > 0 ? `${count} here now` : 'Be the first here'}</span>
      </header>

      <div className="chat-list" ref={listRef}>
        {messages.length === 0 && (
          <p className="chat-empty">No messages yet. Ask something about the show or find people to go with.</p>
        )}
        {messages.map((m) => (
          <div key={m._id} className={`chat-msg ${m.user === user?._id ? 'is-mine' : ''}`}>
            <div className="chat-meta">
              <strong>{m.name}</strong>
              {m.role === 'organizer' && <span className="chip chip-tiny">Organizer</span>}
              <time>{formatDateTime(m.createdAt)}</time>
            </div>
            <p>{m.text}</p>
          </div>
        ))}
      </div>

      {user ? (
        <form className="chat-form" onSubmit={send}>
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message"
            maxLength={300}
            aria-label="Message"
          />
          <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !text.trim()}>
            Send
          </button>
        </form>
      ) : (
        <p className="chat-login">
          <Link to="/login" state={{ from: `/events/${eventId}` }}>
            Log in
          </Link>{' '}
          to read and join the chat.
        </p>
      )}
    </section>
  )
}
