import { useEffect, useState } from 'react'

function PublicKeyPage() {
  const [publicKey, setPublicKey] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    const fetchKey = async () => {
      try {
        setLoading(true)
        const res = await fetch('http://localhost:3001/public-key')
        if (!res.ok) throw new Error('Error al obtener la clave pública')
        const data = await res.json()
        setPublicKey(data.publicKey || '')
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    fetchKey()
  }, [])

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(publicKey)
      alert('Clave pública copiada al portapapeles')
    } catch (e) {
      alert('No se pudo copiar: ' + e.message)
    }
  }

  const downloadKey = () => {
    const blob = new Blob([publicKey], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'public_key.pem'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <h2>Clave Pública</h2>
      {loading && <p>Cargando...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && (
        <>
          <p>Algoritmo: <strong>RSA-SHA256</strong></p>
          <div style={{ marginTop: 8 }}>
            <pre style={{ whiteSpace: 'pre-wrap', background: '#f7fafc', padding: 12 }}>{publicKey}</pre>
          </div>
          <div style={{ marginTop: 8 }}>
            <button className="btn" onClick={copyToClipboard}>Copiar</button>
            <button className="btn" onClick={downloadKey} style={{ marginLeft: 8 }}>Descargar PEM</button>
          </div>
        </>
      )}
    </div>
  )
}

export default PublicKeyPage
