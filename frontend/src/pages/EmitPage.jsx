import { useState } from 'react'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001'

function EmitPage() {
  const [formData, setFormData] = useState({
    studentName: '',
    studentId: '',
    courseName: ''
  })
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setResult(null)

    try {
      const response = await axios.post(`${API_URL}/emit`, formData)
      setResult(response.data)
    } catch (err) {
      setError(err.response?.data?.error || 'Error al emitir certificado')
    } finally {
      setLoading(false)
    }
  }

  const downloadJson = () => {
    if (!result) return
    const blob = new Blob([JSON.stringify(result.data.signedDocument, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `certificado-firmado-${result.data.id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2>📝 Emitir Certificado Digital</h2>
        <p className="subtitle">Complete los datos del estudiante y curso para generar un certificado firmado digitalmente.</p>
      </div>

      <div className="card-body">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="studentName">Nombre del Estudiante</label>
            <input
              type="text"
              id="studentName"
              name="studentName"
              value={formData.studentName}
              onChange={handleChange}
              placeholder="Ej: Maria Garcia Lopez"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="studentId">ID del Estudiante</label>
            <input
              type="text"
              id="studentId"
              name="studentId"
              value={formData.studentId}
              onChange={handleChange}
              placeholder="Ej: STU-2024-001"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="courseName">Nombre del Curso</label>
            <input
              type="text"
              id="courseName"
              name="courseName"
              value={formData.courseName}
              onChange={handleChange}
              placeholder="Ej: Criptografia y Seguridad Informatica"
              required
            />
          </div>

          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading && <span className="loading"></span>}
            {loading ? 'Generando...' : 'Emitir Certificado'}
          </button>
        </form>

        {error && (
          <div className="result error">
            <h3>Error</h3>
            <p>{error}</p>
          </div>
        )}

        {result && (
          <div className="result success">
            <h3>Certificado Emitido Exitosamente</h3>
            
            <div className="certificate-info">
              <h4>📋 Datos del Certificado</h4>
              <p><strong>ID:</strong> {result.data.id}</p>
              <p><strong>Estudiante:</strong> {result.data.signedDocument.content.studentName}</p>
              <p><strong>Curso:</strong> {result.data.signedDocument.content.courseName}</p>
              <p><strong>Fecha:</strong> {result.data.signedDocument.content.issueDate}</p>
            </div>

            <div className="certificate-info signature">
              <h4>🔐 Firma Digital Embebida</h4>
              <p><strong>Algoritmo:</strong> {result.data.signedDocument.digitalSignature.algorithm}</p>
              <p><strong>Hash del contenido:</strong> <code>{result.data.signedDocument.digitalSignature.contentHash.value.substring(0, 40)}...</code></p>
              <p><strong>Firmante:</strong> {result.data.signedDocument.digitalSignature.signerCertificate.commonName}</p>
              <p><strong>Fecha de firma:</strong> {new Date(result.data.signedDocument.digitalSignature.signingTime).toLocaleString()}</p>
            </div>

            <div className="download-links">
              <a href={`${API_URL}${result.data.pdfUrl}`} target="_blank" rel="noopener noreferrer">
                📄 Descargar PDF
              </a>
              <button onClick={downloadJson}>
                📋 Descargar JSON Firmado
              </button>
            </div>

            <h4 style={{ marginTop: '25px', marginBottom: '10px', color: '#6d1c32' }}>
              📄 Documento Firmado Completo (JSON)
            </h4>
            <div className="json-preview">
              {JSON.stringify(result.data.signedDocument, null, 2)}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default EmitPage
