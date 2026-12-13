import { useState } from 'react'
import { BookOpen, Package, Wifi } from 'lucide-react'
import AskPage from './pages/AskPage'
import AdminPage from './pages/AdminPage'

export default function App() {
  const [tab, setTab] = useState<'ask'|'admin'>('ask')
  return <main className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-icon">₹</div><div><strong>Shop Inventory</strong><small>COUNTER + STOCK</small></div></div><div className="offline-label"><Wifi size={15}/> Offline ready</div></header>
    <nav className="tabs"><button className={tab==='ask'?'active':''} onClick={() => setTab('ask')}><BookOpen size={17}/> Ask counter</button><button className={tab==='admin'?'active':''} onClick={() => setTab('admin')}><Package size={17}/> Admin</button></nav>
    {tab === 'ask' ? <AskPage/> : <AdminPage/>}
    <footer>Private shop data stays on this device.</footer>
  </main>
}