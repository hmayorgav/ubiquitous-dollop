const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const certificateService = require('./certificateService');
const cryptoService = require('./cryptoService');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Configurar multer para subida de archivos
const upload = multer({ dest: 'uploads/' });

// Servir certificados PDF
app.use('/certificates', express.static(path.join(__dirname, '..', 'certificates')));

/**
 * POST /emit
 * Emite un nuevo certificado digital
 * Body: { studentName, studentId, courseName }
 */
app.post('/emit', async (req, res) => {
  try {
    const { studentName, studentId, courseName } = req.body;

    // Validación
    if (!studentName || !studentId || !courseName) {
      return res.status(400).json({
        error: 'Faltan campos requeridos: studentName, studentId, courseName'
      });
    }

    // Emitir certificado
    const result = await certificateService.emit(studentName, studentId, courseName);

    res.json({
      success: true,
      message: 'Certificado emitido exitosamente',
      data: {
        id: result.id,
        pdfUrl: `/certificates/${result.id}.pdf`,
        jsonUrl: `/certificates/${result.id}.json`,
        // Documento completo con firma embebida
        signedDocument: result.signedDocument
      }
    });
  } catch (error) {
    console.error('Error emitiendo certificado:', error);
    res.status(500).json({
      error: 'Error interno al emitir certificado',
      details: error.message
    });
  }
});

/**
 * POST /verify
 * Verifica un certificado digital con firma embebida
 * Acepta JSON directo, archivo JSON o archivo PDF
 */
app.post('/verify', upload.single('file'), async (req, res) => {
  try {
    let documentToVerify;

    // Si se envió un archivo
    if (req.file) {
      const filePath = req.file.path;
      const originalName = req.file.originalname || '';
      
      // Detectar tipo de archivo por extensión y contenido
      const extensionIsPDF = originalName.toLowerCase().endsWith('.pdf');
      const pdfBuffer = fs.readFileSync(filePath);
      const contentIsPDF = pdfBuffer.slice(0, 5).toString() === '%PDF-';
      const isPDF = extensionIsPDF || contentIsPDF;

      console.log(`Archivo recibido: ${originalName}, Extension PDF: ${extensionIsPDF}, Contenido PDF: ${contentIsPDF}`);

      if (isPDF) {
        // Leer archivo PDF y extraer metadatos
        const pdfContent = pdfBuffer.toString('latin1');
        
        // Buscar el JSON embebido en el PDF
        // Formato: <!--SIGNATURE_DATA:base64:END_SIGNATURE-->
        const signatureMatch = pdfContent.match(/<!--SIGNATURE_DATA:([A-Za-z0-9+/=]+):END_SIGNATURE-->/);
        
        if (signatureMatch) {
          try {
            // Decodificar el JSON de base64
            const base64Data = signatureMatch[1];
            const jsonString = Buffer.from(base64Data, 'base64').toString('utf8');
            documentToVerify = JSON.parse(jsonString);
            console.log('Firma extraída exitosamente del PDF');
          } catch (e) {
            console.error('Error decodificando firma del PDF:', e.message);
            fs.unlinkSync(filePath);
            return res.status(400).json({
              error: 'No se pudo extraer la firma del PDF',
              details: 'El PDF no contiene metadatos de firma válidos: ' + e.message
            });
          }
        } else {
          // Intentar buscar el certificado por nombre de archivo (UUID)
          const idMatch = originalName.match(/^([a-f0-9-]{36})\.pdf$/i);
          if (idMatch) {
            const certId = idMatch[1];
            const jsonPath = path.join(__dirname, '..', 'certificates', `${certId}.json`);
            console.log(`Buscando JSON asociado en: ${jsonPath}`);
            if (fs.existsSync(jsonPath)) {
              const jsonContent = fs.readFileSync(jsonPath, 'utf8');
              documentToVerify = JSON.parse(jsonContent);
              console.log('JSON asociado encontrado');
            }
          }
          
          if (!documentToVerify) {
            fs.unlinkSync(filePath);
            return res.status(400).json({
              error: 'PDF sin firma embebida',
              details: 'Este PDF no contiene datos de firma digital embebidos. Por favor use el archivo JSON del certificado para verificar, o asegúrese de que el PDF fue generado por este sistema.'
            });
          }
        }
      } else {
        // Es un archivo JSON
        const fileContent = fs.readFileSync(filePath, 'utf8');
        documentToVerify = JSON.parse(fileContent);
      }
      
      // Limpiar archivo temporal
      fs.unlinkSync(filePath);
    } else {
      // Si se envió en el body directamente
      documentToVerify = req.body;
    }

    if (!documentToVerify) {
      return res.status(400).json({
        error: 'Se requiere un documento para verificar'
      });
    }

    // Verificar documento (soporta ambos formatos)
    const result = certificateService.verify(documentToVerify);

    res.json({
      success: result.valid,
      message: result.message,
      certificate: result.certificate,
      verificationDetails: result.verificationDetails || null
    });
  } catch (error) {
    console.error('Error verificando certificado:', error);
    res.status(500).json({
      error: 'Error al verificar certificado',
      details: error.message
    });
  }
});

/**
 * GET /public-key
 * Devuelve la clave pública para verificación
 */
app.get('/public-key', (req, res) => {
  res.json({
    publicKey: cryptoService.getPublicKey(),
    algorithm: 'RSA-SHA256',
    format: 'PEM'
  });
});

/**
 * GET /certificates
 * Lista todos los certificados emitidos
 */
app.get('/certificates-list', (req, res) => {
  try {
    const certificates = certificateService.getAll();
    res.json({ certificates });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /certificate/:id
 * Obtiene un certificado específico
 */
app.get('/certificate/:id', (req, res) => {
  try {
    const cert = certificateService.getById(req.params.id);
    if (!cert) {
      return res.status(404).json({ error: 'Certificado no encontrado' });
    }
    res.json({ certificate: cert });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║     🎓 Sistema de Certificados Digitales               ║
║     Universidad Digital                                ║
╠════════════════════════════════════════════════════════╣
║  Servidor corriendo en: http://localhost:${PORT}          ║
║                                                        ║
║  Endpoints:                                            ║
║    POST /emit        - Emitir certificado              ║
║    POST /verify      - Verificar certificado           ║
║    GET  /public-key  - Obtener clave pública           ║
╚════════════════════════════════════════════════════════╝
  `);
});
