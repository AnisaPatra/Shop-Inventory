import { useEffect, useState } from 'react'
import { Mic, Search, Volume2 } from 'lucide-react'
import { findProductMatches } from '../db/products'
import type { Product } from '../db/schema'
import { parseIntent } from '../lib/intentParser'
import { formatINR, formatQuantity, moneyForQuantity, quantityForMoney } from '../lib/units'
import { speak, startRecognition } from '../lib/speech'

export default function AskPage() {
  const [query, setQuery] = useState('')
  const [language, setLanguage] = useState<'en-IN'|'hi-IN'>('hi-IN')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')
  const [matches, setMatches] = useState<Product[]>([])
  const [listening, setListening] = useState(false)
  const [micUnavailable, setMicUnavailable] = useState(false)

  useEffect(() => () => window.speechSynthesis?.cancel(), [])
  async function ask(text = query, chosen?: Product) {
    setQuery(text); setError(''); setAnswer(''); setMatches([])
    const parsed = parseIntent(text);
    if (parsed.type === 'unknown') { setError('Try: “price of sugar”, “how much rice for 50 rupees”, or “how much for 250 g oil”.'); return }
    const found = chosen ? [chosen] : await findProductMatches(parsed.product)
    if (found.length === 0) { setError(`No product matched “${parsed.product}”. Check its name or add it in Admin.`); return }
    if (found.length > 1) { setMatches(found); return }
    const p = found[0]
    try {
      let result = ''
      if (parsed.type === 'price') result = `${p.name}: ${formatINR(p.sellingPrice)} per ${p.unit}.`
      if (parsed.type === 'quantity_for_money') {
        const q = quantityForMoney(p, parsed.rupees)
      
        result = `${formatINR(parsed.rupees)} gets ${formatQuantity(q.quantity, q.unit)} of ${p.name}, at ${formatINR(p.sellingPrice)} per ${p.unit}.`
      
        if (p.quantityOnHand !== undefined) {
          const requestedBase = q.quantity * (
            p.unit === 'kg' || p.unit === 'l' ? 1000 : 1
          )
          const stockBase = p.quantityOnHand * (
            p.unit === 'kg' || p.unit === 'l' ? 1000 : 1
          )
      
          if (requestedBase > stockBase) {
            result += ` Warning: available stock is only ${formatQuantity(p.quantityOnHand, p.unit)}.`
          }
        }
      }
      
      if (parsed.type === 'money_for_quantity') {
        const q = parsed.quantity
        const unit = parsed.unit ?? p.unit
        const amount = moneyForQuantity(p, q, unit)
      
        result = `${formatQuantity(q, unit)} of ${p.name} costs ${formatINR(amount)}.`
      
        if (p.quantityOnHand !== undefined) {
          const requestedInBase = q * (
            unit === 'kg' || unit === 'l' ? 1000 : 1
          )
          const availableInBase = p.quantityOnHand * (
            p.unit === 'kg' || p.unit === 'l' ? 1000 : 1
          )
      
          if (requestedInBase > availableInBase) {
            result += ` Warning: only ${formatQuantity(p.quantityOnHand, p.unit)} is available in stock.`
          }
        }
      }
      setAnswer(result)
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not calculate this price.') }
  }

  function listen() {
    setMicUnavailable(false)
    setListening(true)
  
    const stop = startRecognition(
      language,
      text => {
        setListening(false)
        setQuery(text)
        void ask(text)
      },
      error => {
        setListening(false)
        setMicUnavailable(true)
  
        const messages: Record<string, string> = {
          unsupported: 'Speech recognition is not supported in this browser.',
          'permission-denied': 'Microphone permission denied. Allow microphone access in browser settings.',
          'no-speech': 'No speech detected. Please try again.',
          network: 'Speech recognition network service failed. You can type your question.',
          busy: 'Microphone is busy or unavailable.',
          unknown: 'Speech recognition failed. Please type your question.'
        }
  
        setError(messages[error] ?? messages.unknown)
      }
    )
  
    if (!stop) {
      setListening(false)
      setMicUnavailable(true)
      return
    }
  
    window.setTimeout(() => {
      stop()
      setListening(false)
    }, 12000)
  }
  

  return <section className="ask-layout">
    <div className="welcome"><div className="welcome-mark">₹</div><p className="eyebrow">SHOP COUNTER ASSISTANT</p><h2>Ask your shop.</h2><p>Quick prices and quantity calculations. Works offline after the first load.</p></div>
    <div className="panel ask-panel">
      <div className="language-toggle"><span>Voice language</span><div><button className={language==='en-IN'?'selected':''} onClick={() => setLanguage('en-IN')}>English</button><button className={language==='hi-IN'?'selected':''} onClick={() => setLanguage('hi-IN')}>हिन्दी</button></div></div>
      <form className="ask-form" onSubmit={e => { e.preventDefault(); void ask() }}>
        <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Ask: price of sugar / 50 रुपये में चावल..." aria-label="Ask a price question"/>
        <button className="mic-button" type="button" onClick={listen} aria-label="Speak question"><Mic size={20}/></button>
        <button type="submit" aria-label="Search"><Search size={20}/></button>
      </form>
      {listening && <p className="muted">Listening… speak now.</p>}
      {micUnavailable && <p className="muted">Speech input is unavailable here. You can always type your question.</p>}
      {error && <p className="error answer-box">{error}</p>}
      {matches.length > 1 && <div className="answer-box"><strong>Which product did you mean?</strong>{matches.map(p => <button className="match-option" key={p.id} onClick={() => void ask(query, p)}>{p.name} <span>{p.unit}</span></button>)}</div>}
      {answer && <div className="answer-box result"><span className="eyebrow">ANSWER</span><strong>{answer}</strong><button className="speak-button" onClick={() => speak(answer, language)}><Volume2 size={17}/> Speak answer</button></div>}
      <div className="examples"><span>TRY ASKING</span><button onClick={() => { setQuery('What is the price of sugar?'); void ask('What is the price of sugar?') }}>Price of sugar</button><button onClick={() => { setQuery('How much rice for 50 rupees?'); void ask('How much rice for 50 rupees?') }}>Rice for ₹50</button><button onClick={() => { setQuery('How much for 250 g oil?'); void ask('How much for 250 g oil?') }}>250 g oil</button></div>
    </div>
  </section>
}