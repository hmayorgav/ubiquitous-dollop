# 🎓 Sistema de Certificados Digitales Universitarios

Plataforma web para emitir y verificar certificados digitales utilizando firmas criptográficas RSA-SHA256.

## 📋 Características

- ✅ Emisión de certificados digitales (PDF + JSON)
- ✅ Firma digital con RSA-SHA256
- ✅ Verificación de autenticidad
- ✅ Base de datos SQLite
- ✅ Contenedorizado con Docker

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────────┐
│                         USUARIO                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                    FRONTEND (React + Vite)                      │
│                      Puerto: 3000                               │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │  Página Inicio  │  │ Emitir Certif.  │  │   Verificar    │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                  BACKEND (Node.js + Express)                    │
│                       Puerto: 3001                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    ENDPOINTS API                          │  │
│  │  POST /emit      → Emitir certificado                     │  │
│  │  POST /verify    → Verificar firma                        │  │
│  │  GET  /public-key → Obtener clave pública                 │  │
│  └──────────────────────────────────────────────────────────┘  │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │  CryptoService  │  │ CertificateServ │  │    PDFKit      │  │
│  │   (RSA-SHA256)  │  │    (SQLite)     │  │  (Generación)  │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      ALMACENAMIENTO                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌────────────────┐  │
│  │   SQLite DB     │  │   Claves RSA    │  │  PDFs Certif.  │  │
│  │  (certificates) │  │ (private.pem)   │  │  (generados)   │  │
│  └─────────────────┘  └─────────────────┘  └────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## 🔐 ¿Cómo Funciona la Firma Digital?

### Conceptos Clave

| Concepto | Descripción |
|----------|-------------|
| **Clave Privada** | Solo la universidad la posee. Se usa para **firmar** certificados. |
| **Clave Pública** | Disponible para todos. Se usa para **verificar** firmas. |
| **Hash SHA-256** | Función que convierte cualquier dato en un "resumen" de 256 bits. |
| **Firma RSA** | El hash cifrado con la clave privada. |

### Proceso de Emisión

```
1. Datos del certificado (JSON)
   │
   ▼
2. Se genera hash SHA-256 de los datos
   │
   ▼
3. El hash se cifra con la CLAVE PRIVADA (RSA)
   │
   ▼
4. Resultado = FIRMA DIGITAL
   │
   ▼
5. Se guarda: {datos, firma} + se genera PDF
```

### Proceso de Verificación

```
1. Se recibe: {datos del certificado, firma}
   │
   ├──────────────────────────────────┐
   ▼                                  ▼
2. Se genera hash SHA-256          3. Se descifra la firma
   de los datos recibidos             con CLAVE PÚBLICA
   │                                  │
   ▼                                  ▼
4. ¿Los hashes coinciden? ──────────────
   │
   ├── SÍ → ✅ Certificado VÁLIDO
   │
   └── NO → ❌ Certificado INVÁLIDO o ALTERADO
```

### ¿Por qué es seguro?

1. **Solo la universidad puede firmar**: La clave privada nunca sale del servidor.
2. **Cualquiera puede verificar**: La clave pública es accesible para todos.
3. **Inmutable**: Si se modifica cualquier dato, el hash cambia y la verificación falla.
4. **No repudiable**: La universidad no puede negar haber emitido un certificado válido.

## 🚀 Instalación y Uso

### Opción 1: Docker Compose (Recomendado)

```bash
# Clonar o descargar el proyecto
cd proyecto-cripto

# Levantar todos los servicios
docker-compose up --build

# Acceder a:
# - Frontend: http://localhost:3000
# - Backend API: http://localhost:3001
```

### Opción 2: Desarrollo Local

**Backend:**
```bash
cd backend
npm install
npm run dev
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

## 📡 API Endpoints

### POST /emit
Emite un nuevo certificado digital.

**Request:**
```json
{
  "studentName": "María García López",
  "studentId": "STU-2024-001",
  "courseName": "Criptografía y Seguridad"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "id": "uuid-del-certificado",
    "pdfUrl": "/certificates/uuid.pdf",
    "certificate": {
      "certificate": {
        "id": "uuid",
        "studentName": "María García López",
        "studentId": "STU-2024-001",
        "courseName": "Criptografía y Seguridad",
        "issueDate": "2024-01-15",
        "issuer": "Universidad Digital"
      },
      "signature": "base64-firma-rsa...",
      "publicKeyUrl": "/public-key"
    }
  }
}
```

### POST /verify
Verifica la autenticidad de un certificado.

**Request:**
```json
{
  "certificate": {
    "id": "uuid",
    "studentName": "María García López",
    ...
  },
  "signature": "base64-firma-rsa..."
}
```

**Response:**
```json
{
  "success": true,
  "message": "Certificado válido y registrado en el sistema",
  "certificate": { ... }
}
```

### GET /public-key
Obtiene la clave pública para verificación manual.

**Response:**
```json
{
  "publicKey": "-----BEGIN PUBLIC KEY-----\n...",
  "algorithm": "RSA-SHA256",
  "format": "PEM"
}
```

## 📁 Estructura del Proyecto

```
proyecto-cripto/
├── docker-compose.yml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── package.json
│   └── src/
│       ├── index.js              # Servidor Express
│       ├── cryptoService.js      # Firma y verificación RSA
│       ├── certificateService.js # Lógica de certificados
│       ├── database.js           # Conexión SQLite
│       └── generateKeys.js       # Generador de claves
└── frontend/
    ├── Dockerfile
    ├── nginx.conf
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── index.css
        └── pages/
            ├── HomePage.jsx
            ├── EmitPage.jsx
            └── VerifyPage.jsx
```

## 🔧 Tecnologías Utilizadas

| Componente | Tecnología |
|------------|------------|
| Backend | Node.js 18 + Express |
| Criptografía | crypto (nativo de Node.js) |
| Generación PDF | PDFKit |
| Base de datos | SQLite (better-sqlite3) |
| Frontend | React 18 + Vite |
| Routing | React Router DOM |
| HTTP Client | Axios |
| Contenedores | Docker + Docker Compose |
| Servidor Web | Nginx |

## ⚠️ Consideraciones de Seguridad

- **IMPORTANTE**: Las claves se generan automáticamente al iniciar. En producción, genéralas previamente y protege la clave privada.
- La clave privada (`keys/private.pem`) nunca debe exponerse ni compartirse.
- En un entorno real, usa HTTPS y variables de entorno para configuración sensible.
- Considera usar HSM (Hardware Security Module) para almacenar claves en producción.

## 📄 Licencia

MIT License - Uso educativo.
