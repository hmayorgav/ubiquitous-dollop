import { useState } from 'react'

function SettingsPage() {
  const [form, setForm] = useState({ issuerName: 'Universidad Digital', contactEmail: '' })

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSave = (e) => {
    e.preventDefault()
    alert('Guardado no implementado en backend. Valores actuales:\n' + JSON.stringify(form, null, 2))
  }

  return (
    <div className="card">
      <h2>Configuración</h2>
      <form onSubmit={onSave} style={{ maxWidth: 640 }}>
        <div className="form-group">
          <label>Nombre del Emisor</label>
          <input name="issuerName" value={form.issuerName} onChange={onChange} />
        </div>

        <div className="form-group">
          <label>Correo de Contacto</label>
          <input name="contactEmail" value={form.contactEmail} onChange={onChange} />
        </div>

        <div style={{ marginTop: 8 }}>
          <button className="btn" type="submit">Guardar</button>
        </div>
      </form>
      <p style={{ marginTop: 12 }} className="muted">Nota: Guardar requiere endpoints en backend (no implementado).</p>
    </div>
  )
}

export default SettingsPage
