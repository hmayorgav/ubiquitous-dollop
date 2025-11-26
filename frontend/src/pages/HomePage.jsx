import { Link } from 'react-router-dom'

function HomePage() {
  return (
    <div className="card">
      <div className="home-banner">
        <h1>Sistema de Certificados Digitales</h1>
        <p>
          Plataforma segura para la emision y verificacion de certificados 
          academicos utilizando firmas digitales criptograficas RSA-SHA256.
        </p>
      </div>

      <div className="home-cards">
        <div className="home-card">
          <div className="icon">📝</div>
          <h3>Emitir Certificados</h3>
          <p>
            Genera certificados digitales firmados criptograficamente 
            con la clave privada de la universidad.
          </p>
          <Link to="/emit" className="btn btn-primary">
            Emitir Ahora
          </Link>
        </div>

        <div className="home-card">
          <div className="icon">✅</div>
          <h3>Verificar Autenticidad</h3>
          <p>
            Cualquier persona puede verificar la autenticidad de un 
            certificado usando la clave publica.
          </p>
          <Link to="/verify" className="btn btn-primary">
            Verificar
          </Link>
        </div>

        <div className="home-card">
          <div className="icon">🔐</div>
          <h3>Seguridad RSA-SHA256</h3>
          <p>
            Utilizamos criptografia asimetrica para garantizar la integridad 
            y autenticidad de cada certificado.
          </p>
        </div>
      </div>

      <div className="info-box">
        <h4>Como funciona la firma digital?</h4>
        <ol>
          <li>
            <strong>Generacion de claves:</strong> Se genera un par de claves RSA (publica y privada). 
            La clave privada se mantiene segura en el servidor.
          </li>
          <li>
            <strong>Emision:</strong> Al emitir un certificado, se genera un hash SHA-256 del contenido 
            y se firma con la clave privada.
          </li>
          <li>
            <strong>Verificacion:</strong> Cualquiera puede verificar el certificado usando la clave 
            publica. Si los datos fueron alterados, la firma no coincidira.
          </li>
        </ol>
      </div>
    </div>
  )
}

export default HomePage
