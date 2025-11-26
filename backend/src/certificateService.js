const PDFDocument = require('pdfkit');
const { v4: uuidv4 } = require('uuid');
const crypto = require('crypto');
const cryptoService = require('./cryptoService');
const db = require('./database');
const fs = require('fs');
const path = require('path');

class CertificateService {
  constructor() {
    this.certsDir = path.join(__dirname, '..', 'certificates');
    if (!fs.existsSync(this.certsDir)) {
      fs.mkdirSync(this.certsDir, { recursive: true });
    }
  }

  /**
   * Genera el hash SHA-256 del contenido
   */
  generateHash(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  /**
   * Crea la estructura completa del documento firmado
   * Similar a como Adobe Sign estructura sus PDFs firmados
   */
  createSignedDocument(studentName, studentId, courseName, issueDate, certId) {
    // 1. Datos del certificado (contenido a firmar)
    const certificateContent = {
      id: certId,
      studentName,
      studentId,
      courseName,
      issueDate,
      issuer: {
        name: 'Universidad Digital',
        country: 'ES',
        organization: 'Universidad Digital de Tecnología'
      },
      version: '1.0'
    };

    // 2. Generar hash del contenido
    const contentString = JSON.stringify(certificateContent);
    const contentHash = this.generateHash(contentString);

    // 3. Información del firmante (certificado del firmante)
    const signerInfo = {
      commonName: 'Universidad Digital - Autoridad Certificadora',
      organization: 'Universidad Digital',
      organizationalUnit: 'Departamento de Certificaciones',
      country: 'ES',
      validFrom: new Date().toISOString(),
      validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 año
      serialNumber: certId
    };

    // 4. Crear firma digital del hash
    const signature = cryptoService.sign(contentHash);

    // 5. Timestamp de la firma
    const signatureTimestamp = new Date().toISOString();

    // 6. Documento completo con firma embebida (estructura tipo Adobe Sign)
    const signedDocument = {
      // Contenido visible del certificado
      content: certificateContent,
      
      // Bloque de firma digital embebida
      digitalSignature: {
        // Algoritmo usado
        algorithm: 'RSA-SHA256',
        
        // Hash del contenido original
        contentHash: {
          algorithm: 'SHA-256',
          value: contentHash
        },
        
        // Firma digital (hash cifrado con clave privada)
        signatureValue: signature,
        
        // Timestamp de cuándo se firmó
        signingTime: signatureTimestamp,
        
        // Información del firmante/certificado
        signerCertificate: signerInfo,
        
        // Clave pública para verificación
        publicKey: cryptoService.getPublicKey(),
        
        // Política de firma
        signaturePolicy: {
          identifier: 'urn:universidad-digital:policy:certificate:1.0',
          description: 'Política de firma para certificados académicos'
        }
      },
      
      // Metadatos del documento
      metadata: {
        version: '2.0',
        format: 'SignedCertificate',
        createdAt: signatureTimestamp,
        producer: 'Universidad Digital - Sistema de Certificados v2.0'
      }
    };

    return signedDocument;
  }

  // Emite un nuevo certificado con firma embebida
  async emit(studentName, studentId, courseName) {
    const certId = uuidv4();
    const issueDate = new Date().toISOString().split('T')[0];
    
    // Crear documento firmado completo
    const signedDocument = this.createSignedDocument(
      studentName, 
      studentId, 
      courseName, 
      issueDate, 
      certId
    );

    // Guardar en base de datos
    const stmt = db.prepare(`
      INSERT INTO certificates (id, student_name, student_id, course_name, issue_date, signature)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      certId, 
      studentName, 
      studentId, 
      courseName, 
      issueDate, 
      signedDocument.digitalSignature.signatureValue
    );

    // Generar PDF con firma embebida
    const pdfPath = await this.generateSignedPDF(signedDocument);

    // Guardar JSON del documento firmado
    const jsonPath = path.join(this.certsDir, `${certId}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(signedDocument, null, 2));

    return {
      id: certId,
      pdfPath,
      jsonPath,
      signedDocument
    };
  }

  /**
   * Genera un PDF con la firma digital embebida en los metadatos
   * Similar a como lo hace Adobe Sign
   */
  generateSignedPDF(signedDocument) {
    return new Promise((resolve, reject) => {
      const certId = signedDocument.content.id;
      const pdfPath = path.join(this.certsDir, `${certId}.pdf`);
      
      // Preparar datos de firma para embeber en el PDF
      const signatureDataB64 = Buffer.from(JSON.stringify(signedDocument)).toString('base64');
      
      // Crear PDF con metadatos de firma embebidos
      const doc = new PDFDocument({ 
        size: 'A4', 
        layout: 'landscape',
        info: {
          Title: `Certificado Digital - ${signedDocument.content.studentName}`,
          Author: 'Universidad Digital',
          Subject: signedDocument.content.courseName,
          Keywords: 'certificado, digital, firmado, universidad',
          Creator: 'Sistema de Certificados Digitales v2.0',
          Producer: 'Universidad Digital'
        }
      });
      
      const stream = fs.createWriteStream(pdfPath);
      doc.pipe(stream);

      const certData = signedDocument.content;
      const sigInfo = signedDocument.digitalSignature;

      // ===== DISEÑO DEL CERTIFICADO =====
      
      // Marco exterior
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
         .lineWidth(3)
         .stroke('#1a365d');

      // Marco interior decorativo
      doc.rect(30, 30, doc.page.width - 60, doc.page.height - 60)
         .lineWidth(1)
         .stroke('#667eea');

      // Encabezado con logo/escudo
      doc.fontSize(12)
         .fillColor('#667eea')
         .text('🎓', 380, 50, { align: 'center' });

      // Título principal
      doc.fontSize(38)
         .fillColor('#1a365d')
         .text('CERTIFICADO DIGITAL', 0, 75, { align: 'center' });

      // Subtítulo
      doc.fontSize(16)
         .fillColor('#4a5568')
         .text(certData.issuer.name, 0, 125, { align: 'center' });

      doc.fontSize(11)
         .fillColor('#718096')
         .text(certData.issuer.organization, 0, 148, { align: 'center' });

      // Línea decorativa
      doc.moveTo(200, 175).lineTo(doc.page.width - 200, 175).stroke('#e2e8f0');

      // Texto de certificación
      doc.fontSize(14)
         .fillColor('#2d3748')
         .text('Por la presente se certifica que:', 0, 195, { align: 'center' });

      // Nombre del estudiante (destacado)
      doc.fontSize(32)
         .fillColor('#1a365d')
         .text(certData.studentName, 0, 225, { align: 'center' });

      // ID del estudiante
      doc.fontSize(12)
         .fillColor('#718096')
         .text(`Identificación: ${certData.studentId}`, 0, 270, { align: 'center' });

      // Texto de completación
      doc.fontSize(14)
         .fillColor('#2d3748')
         .text('Ha completado satisfactoriamente el curso de:', 0, 305, { align: 'center' });

      // Nombre del curso
      doc.fontSize(24)
         .fillColor('#667eea')
         .text(certData.courseName, 0, 335, { align: 'center' });

      // Fecha de emisión
      doc.fontSize(12)
         .fillColor('#4a5568')
         .text(`Fecha de emisión: ${certData.issueDate}`, 0, 385, { align: 'center' });

      // Línea decorativa
      doc.moveTo(200, 415).lineTo(doc.page.width - 200, 415).stroke('#e2e8f0');

      // ===== BLOQUE DE FIRMA DIGITAL EMBEBIDA =====
      
      // Recuadro de firma digital
      const sigBoxX = 50;
      const sigBoxY = 430;
      const sigBoxWidth = doc.page.width - 100;
      const sigBoxHeight = 120;

      doc.rect(sigBoxX, sigBoxY, sigBoxWidth, sigBoxHeight)
         .fillAndStroke('#f7fafc', '#cbd5e0');

      // Icono de verificación
      doc.fontSize(20)
         .fillColor('#48bb78')
         .text('✓', sigBoxX + 15, sigBoxY + 10);

      // Título del bloque de firma
      doc.fontSize(11)
         .fillColor('#1a365d')
         .text('DOCUMENTO FIRMADO DIGITALMENTE', sigBoxX + 45, sigBoxY + 12);

      // Información de la firma (2 columnas)
      const col1X = sigBoxX + 20;
      const col2X = sigBoxX + sigBoxWidth / 2 + 20;
      let lineY = sigBoxY + 35;

      doc.fontSize(8).fillColor('#4a5568');

      // Columna 1
      doc.text(`Firmante: ${sigInfo.signerCertificate.commonName}`, col1X, lineY);
      doc.text(`Organización: ${sigInfo.signerCertificate.organization}`, col1X, lineY + 12);
      doc.text(`Fecha/Hora firma: ${new Date(sigInfo.signingTime).toLocaleString('es-ES')}`, col1X, lineY + 24);
      doc.text(`Algoritmo: ${sigInfo.algorithm}`, col1X, lineY + 36);

      // Columna 2
      doc.text(`ID Certificado: ${certData.id}`, col2X, lineY);
      doc.text(`Hash (SHA-256): ${sigInfo.contentHash.value.substring(0, 32)}...`, col2X, lineY + 12);
      doc.text(`Válido desde: ${new Date(sigInfo.signerCertificate.validFrom).toLocaleDateString('es-ES')}`, col2X, lineY + 24);
      doc.text(`Válido hasta: ${new Date(sigInfo.signerCertificate.validTo).toLocaleDateString('es-ES')}`, col2X, lineY + 36);

      // Firma digital (valor truncado para visualización)
      doc.fontSize(6)
         .fillColor('#a0aec0')
         .text(`Firma: ${sigInfo.signatureValue.substring(0, 100)}...`, col1X, lineY + 55);

      // Instrucciones de verificación
      doc.fontSize(7)
         .fillColor('#667eea')
         .text('Para verificar este certificado, visite: https://universidad-digital.com/verify', 
               0, lineY + 75, { align: 'center' });

      // ID del documento en la esquina
      doc.fontSize(7)
         .fillColor('#a0aec0')
         .text(`DOC-ID: ${certData.id}`, doc.page.width - 280, doc.page.height - 35);

      // Embeber datos de firma como texto oculto (fuera del área visible pero dentro del PDF)
      // Esto permite extraer la firma del PDF para verificación
      const signatureDataBase64 = Buffer.from(JSON.stringify(signedDocument)).toString('base64');
      doc.fontSize(1)
         .fillColor('#ffffff')
         .text(`<!--SIGNATURE_DATA:${signatureDataBase64}:END_SIGNATURE-->`, -9999, -9999);

      doc.end();

      stream.on('finish', () => resolve(pdfPath));
      stream.on('error', reject);
    });
  }

  /**
   * Verifica un documento firmado (extrae firma del documento)
   * Soporta tanto el formato antiguo como el nuevo con firma embebida
   */
  verify(documentData) {
    try {
      let contentToVerify, signature, contentHash;

      // Detectar formato del documento
      if (documentData.digitalSignature) {
        // Nuevo formato: firma embebida en el documento
        const content = documentData.content;
        const sigBlock = documentData.digitalSignature;
        
        // Recalcular hash del contenido
        const contentString = JSON.stringify(content);
        const calculatedHash = this.generateHash(contentString);
        
        // Verificar que el hash coincide
        if (calculatedHash !== sigBlock.contentHash.value) {
          return {
            valid: false,
            message: 'El contenido del documento ha sido modificado (hash no coincide)',
            details: {
              expectedHash: sigBlock.contentHash.value,
              calculatedHash: calculatedHash
            }
          };
        }

        contentHash = calculatedHash;
        signature = sigBlock.signatureValue;
        contentToVerify = contentHash; // Verificamos el hash, no el contenido completo

        // Verificar firma del hash
        const isSignatureValid = cryptoService.verify(contentHash, signature);

        if (!isSignatureValid) {
          return {
            valid: false,
            message: 'La firma digital no es válida. El documento puede haber sido falsificado.',
            certificate: null
          };
        }

        // Verificar en base de datos
        const stmt = db.prepare('SELECT * FROM certificates WHERE id = ?');
        const dbCert = stmt.get(content.id);

        return {
          valid: true,
          message: 'Certificado válido. La firma digital y el contenido son auténticos.',
          certificate: content,
          verificationDetails: {
            signatureAlgorithm: sigBlock.algorithm,
            hashAlgorithm: sigBlock.contentHash.algorithm,
            contentHash: contentHash,
            signingTime: sigBlock.signingTime,
            signer: sigBlock.signerCertificate.commonName,
            registeredInDatabase: !!dbCert
          }
        };

      } else if (documentData.certificate && documentData.signature) {
        // Formato antiguo: certificate + signature separados
        const certData = documentData.certificate;
        signature = documentData.signature;
        
        const dataString = JSON.stringify(certData);
        const isValid = cryptoService.verify(dataString, signature);

        if (isValid) {
          const stmt = db.prepare('SELECT * FROM certificates WHERE id = ?');
          const dbCert = stmt.get(certData.id);

          return {
            valid: true,
            message: 'Certificado válido (formato legacy)',
            certificate: certData,
            verificationDetails: {
              registeredInDatabase: !!dbCert
            }
          };
        }

        return {
          valid: false,
          message: 'La firma del certificado no es válida',
          certificate: null
        };
      }

      return {
        valid: false,
        message: 'Formato de documento no reconocido',
        certificate: null
      };

    } catch (error) {
      return {
        valid: false,
        message: `Error al verificar: ${error.message}`,
        certificate: null
      };
    }
  }

  // Obtiene un certificado por ID
  getById(id) {
    const stmt = db.prepare('SELECT * FROM certificates WHERE id = ?');
    return stmt.get(id);
  }

  // Obtiene el documento JSON firmado por ID
  getSignedDocument(id) {
    const jsonPath = path.join(this.certsDir, `${id}.json`);
    if (fs.existsSync(jsonPath)) {
      return JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    }
    return null;
  }

  // Lista todos los certificados
  getAll() {
    const stmt = db.prepare('SELECT * FROM certificates ORDER BY created_at DESC');
    return stmt.all();
  }
}

module.exports = new CertificateService();
