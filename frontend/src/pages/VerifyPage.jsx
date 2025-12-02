import { useState } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

function VerifyPage() {
  const [file, setFile] = useState(null)
  const [jsonInput, setJsonInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const [mode, setMode] = useState('file')

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0]
    if (selectedFile) {
      setFile(selectedFile)
      setError(null)
      setResult(null)
    }
  }

  const handleVerify = async () => {
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      let response

      if (mode === 'file' && file) {
        const formData = new FormData()
        formData.append('file', file)
        response = await axios.post(`${API_URL}/verify`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        })
      } else if (mode === 'json' && jsonInput) {
        const parsed = JSON.parse(jsonInput)
        response = await axios.post(`${API_URL}/verify`, parsed)
      } else {
        throw new Error('Por favor proporcione un archivo o datos JSON')
      }

      setResult(response.data)
    } catch (err) {
      if (err.name === 'SyntaxError') {
        setError('JSON invalido. Por favor verifique el formato.')
      } else {
        setError(err.response?.data?.error || err.message || 'Error al verificar certificado')
      }
    } finally {
      setLoading(false)
    }
  }

  const getFileTypeLabel = () => {
    if (!file) return ''
    if (file.name.endsWith('.pdf')) return '📄 PDF'
    if (file.name.endsWith('.json')) return '📋 JSON'
    return '📁 Archivo'
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>✅ Verificar Certificado</h2>
        <p className="subtitle">Suba el archivo del certificado (PDF o JSON) o pegue el contenido JSON para verificar su autenticidad.</p>
      </div>

      <div className="card-body">
        <div className="tabs">
          <button
            className={`tab-btn ${mode === 'file' ? 'active' : ''}`}
            onClick={() => { setMode('file'); setError(null); setResult(null); }}
          >
            📁 Subir Archivo (PDF/JSON)
          </button>
          <button
            className={`tab-btn ${mode === 'json' ? 'active' : ''}`}
            onClick={() => { setMode('json'); setError(null); setResult(null); }}
          >
            📝 Pegar JSON
          </button>
        </div>

        {mode === 'file' ? (
          <div style={{ marginTop: 10 }}>
            <label style={{ display: 'block', marginBottom: 8, fontWeight: 600 }}>Seleccionar archivo (PDF o JSON)</label>
            <input type="file" accept=".json,.pdf" onChange={handleFileChange} />
            {file && (
              <div style={{ marginTop: 8 }}>
                <strong>{getFileTypeLabel()} - {file.name}</strong>
                <p style={{ margin: 6 }}>Archivo listo para verificar</p>
              </div>
            )}
            <p style={{ marginTop: 8, color: 'var(--text-muted)' }}>Nota: el selector de archivos reemplaza el recuadro de arrastrar y soltar por estabilidad.</p>
          </div>
        ) : (
          <div className="form-group" style={{ marginTop: '10px' }}>
            <label>Pegue el contenido JSON del certificado firmado:</label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder={`{
  "content": {
    "id": "...",
    "studentName": "...",
    "courseName": "..."
  },
  "digitalSignature": {
    "algorithm": "RSA-SHA256",
    "signatureValue": "...",
    ...
  }
}`}
              style={{
                height: '220px',
                fontFamily: 'Consolas, Monaco, monospace',
                fontSize: '0.85rem',
                resize: 'vertical',
                lineHeight: '1.5'
              }}
            />
          </div>
        )}

        <button
          onClick={handleVerify}
          className="btn btn-primary"
          disabled={loading || (mode === 'file' && !file) || (mode === 'json' && !jsonInput)}
          style={{ marginTop: '20px', width: '100%', justifyContent: 'center', padding: '15px' }}
        >
          {loading && <span className="loading"></span>}
          {loading ? 'Verificando...' : '🔍 Verificar Certificado'}
        </button>

        {error && (
          <div className="result error">
            <h3>❌ Error</h3>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div className={`verification-status ${result.success ? 'valid' : 'invalid'}`}>
            <div className="icon">{result.success ? '✅' : '❌'}</div>
            <div>
              <h3>{result.success ? 'Certificado Valido' : 'Certificado Invalido'}</h3>
              <p>{result.message}</p>
            </div>
          </div>
        )}

        {result?.success && result.certificate && (
          <>
            <div className="certificate-info">
              <h4>📋 Informacion del Certificado</h4>
              <p><strong>ID:</strong> {result.certificate.id}</p>
              <p><strong>Estudiante:</strong> {result.certificate.studentName}</p>
              <p><strong>ID Estudiante:</strong> {result.certificate.studentId}</p>
              <p><strong>Curso:</strong> {result.certificate.courseName}</p>
              <p><strong>Fecha de Emision:</strong> {result.certificate.issueDate}</p>
              <p><strong>Emisor:</strong> {result.certificate.issuer?.name || result.certificate.issuer}</p>
            </div>

            {result.verificationDetails && (
              <div className="certificate-info signature">
                <h4>🔐 Detalles de Verificacion de Firma</h4>
                <p><strong>Algoritmo de Firma:</strong> {result.verificationDetails.signatureAlgorithm}</p>
                <p><strong>Algoritmo de Hash:</strong> {result.verificationDetails.hashAlgorithm}</p>
                <p><strong>Hash del Contenido:</strong> <code>{result.verificationDetails.contentHash}</code></p>
                <p><strong>Firmado por:</strong> {result.verificationDetails.signer}</p>
                <p><strong>Fecha/Hora de Firma:</strong> {new Date(result.verificationDetails.signingTime).toLocaleString()}</p>
                <p><strong>Registrado en BD:</strong> {result.verificationDetails.registeredInDatabase ? '✅ Si' : '⚠️ No encontrado'}</p>
              </div>
            )}
          </>
        )}

        <div className="info-box" style={{ margin: '25px 0 0 0' }}>
          <h4>📌 Tipos de archivo soportados</h4>
          <ul style={{ paddingLeft: '20px', marginTop: '10px' }}>
            <li><strong>JSON (.json):</strong> Documento firmado completo con firma digital embebida</li>
            <li><strong>PDF (.pdf):</strong> Certificado PDF con metadatos de firma (extraccion automatica)</li>
          </ul>
          <p style={{ marginTop: '15px' }}>
            El sistema verifica que el <strong>hash SHA-256</strong> del contenido coincida 
            con la firma RSA embebida en el documento.
          </p>
        </div>
      </div>
    </div>
  )
}

export default VerifyPage
