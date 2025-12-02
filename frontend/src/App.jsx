import { Routes, Route, Link, useLocation } from 'react-router-dom'
import EmitPage from './pages/EmitPage'
import VerifyPage from './pages/VerifyPage'
import HomePage from './pages/HomePage'
import PublicKeyPage from './pages/PublicKeyPage'
import HistoryPage from './pages/HistoryPage'

function App() {
  const location = useLocation()

  return (
    <div>
      {/* Header estilo UNAL */}
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">🎓</div>
          <div className="logo-text">
            <span className="universidad">Universidad</span>
            <span className="nacional">Nacional</span>
            <span className="de-colombia">de Colombia</span>
          </div>
        </div>
        <div className="header-title">
          Portal de Certificados Digitales
        </div>
        <div className="header-user">
          <span>Admin</span>
          <span>👤</span>
        </div>
      </header>

      {/* Layout con sidebar */}
      <div className="app-layout">
        <nav className="sidebar">
          <Link to="/" className={`sidebar-item ${location.pathname === '/' ? 'active' : ''}`}>
            <span className="icon">🏠</span>
            Inicio
          </Link>
          <Link to="/emit" className={`sidebar-item ${location.pathname === '/emit' ? 'active' : ''}`}>
            <span className="icon">📝</span>
            Emitir Certificado
          </Link>
          <Link to="/verify" className={`sidebar-item ${location.pathname === '/verify' ? 'active' : ''}`}>
            <span className="icon">✅</span>
            Verificar Certificado
          </Link>
          <Link to="/public-key" className={`sidebar-item ${location.pathname === '/public-key' ? 'active' : ''}`}>
            <span className="icon">🔑</span>
            Clave Pública
          </Link>
          <Link to="/history" className={`sidebar-item ${location.pathname === '/history' ? 'active' : ''}`}>
            <span className="icon">📋</span>
            Historial
          </Link>
        </nav>

        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/emit" element={<EmitPage />} />
            <Route path="/verify" element={<VerifyPage />} />
            <Route path="/public-key" element={<PublicKeyPage />} />
            <Route path="/history" element={<HistoryPage />} />
          </Routes>
        </main>
      </div>
    </div>
  )
}

export default App
