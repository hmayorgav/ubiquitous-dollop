import { useEffect, useState } from 'react'

function HistoryPage() {
  const [list, setList] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [details, setDetails] = useState(null)

  useEffect(() => {
    const fetchList = async () => {
      try {
        setLoading(true)
        const res = await fetch('http://localhost:3001/certificates-list')
        if (!res.ok) throw new Error('Error obteniendo historial')
        const data = await res.json()
        setList(data.certificates || [])
      } catch (e) {
        setError(e.message)
      } finally {
        setLoading(false)
      }
    }
    fetchList()
  }, [])

  const viewDetails = async (id) => {
    try {
      setDetails({ loading: true })
      const res = await fetch(`http://localhost:3001/certificate/${id}`)
      if (!res.ok) throw new Error('No se pudo obtener detalle')
      const data = await res.json()
      setDetails({ loading: false, data: data.certificate })
    } catch (e) {
      setDetails({ loading: false, error: e.message })
    }
  }

  return (
    <div className="card">
      <h2>Historial de Certificados</h2>
      {loading && <p>Cargando historial...</p>}
      {error && <p className="error">{error}</p>}

      {!loading && !error && (
        <div>
          {list.length === 0 && <p>No hay certificados emitidos todavía.</p>}
          {list.length > 0 && (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Estudiante</th>
                  <th>Curso</th>
                  <th>Fecha</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td style={{ maxWidth: 220, wordBreak: 'break-all' }}>{c.id}</td>
                    <td>{c.student_name}</td>
                    <td>{c.course_name}</td>
                    <td>{c.issue_date}</td>
                    <td>
                      <a className="btn btn-sm" href={`/certificates/${c.id}.pdf`} target="_blank" rel="noreferrer">PDF</a>
                      <a className="btn btn-sm" href={`/certificates/${c.id}.json`} target="_blank" rel="noreferrer" style={{ marginLeft: 6 }}>JSON</a>
                      <button className="btn btn-sm" onClick={() => viewDetails(c.id)} style={{ marginLeft: 6 }}>Ver detalles</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {details && (
            <div style={{ marginTop: 12 }} className="card">
              {details.loading && <p>Cargando detalles...</p>}
              {details.error && <p className="error">{details.error}</p>}
              {details.data && (
                <div>
                  <h4>Detalle (DB)</h4>
                  <pre style={{ whiteSpace: 'pre-wrap' }}>{JSON.stringify(details.data, null, 2)}</pre>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default HistoryPage
