const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class CryptoService {
  constructor() {
    this.keysDir = path.join(__dirname, '..', 'keys');
    this.loadKeys();
  }

  loadKeys() {
    const privatePath = path.join(this.keysDir, 'private.pem');
    const publicPath = path.join(this.keysDir, 'public.pem');

    // Generar claves si no existen
    if (!fs.existsSync(privatePath) || !fs.existsSync(publicPath)) {
      console.log('⚠️  Claves no encontradas, generando nuevas...');
      this.generateKeys();
    }

    this.privateKey = fs.readFileSync(privatePath, 'utf8');
    this.publicKey = fs.readFileSync(publicPath, 'utf8');
  }

  generateKeys() {
    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
      },
      privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
      }
    });

    if (!fs.existsSync(this.keysDir)) {
      fs.mkdirSync(this.keysDir, { recursive: true });
    }

    fs.writeFileSync(path.join(this.keysDir, 'private.pem'), privateKey);
    fs.writeFileSync(path.join(this.keysDir, 'public.pem'), publicKey);
    console.log('✅ Claves RSA generadas');
  }

  /**
   * Firma datos usando la clave privada RSA
   * @param {string} data - Datos a firmar
   * @returns {string} - Firma en base64
   */
  sign(data) {
    const sign = crypto.createSign('SHA256');
    sign.update(data);
    sign.end();
    return sign.sign(this.privateKey, 'base64');
  }

  /**
   * Verifica una firma usando la clave pública
   * @param {string} data - Datos originales
   * @param {string} signature - Firma en base64
   * @returns {boolean} - true si la firma es válida
   */
  verify(data, signature) {
    try {
      const verify = crypto.createVerify('SHA256');
      verify.update(data);
      verify.end();
      return verify.verify(this.publicKey, signature, 'base64');
    } catch (error) {
      console.error('Error verificando firma:', error);
      return false;
    }
  }

  getPublicKey() {
    return this.publicKey;
  }
}

module.exports = new CryptoService();
