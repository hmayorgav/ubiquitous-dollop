const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

// Generar par de claves RSA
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

const keysDir = path.join(__dirname, '..', 'keys');

// Crear directorio si no existe
if (!fs.existsSync(keysDir)) {
  fs.mkdirSync(keysDir, { recursive: true });
}

// Guardar claves
fs.writeFileSync(path.join(keysDir, 'private.pem'), privateKey);
fs.writeFileSync(path.join(keysDir, 'public.pem'), publicKey);

console.log('✅ Claves RSA generadas exitosamente en /keys');
console.log('   - private.pem (MANTENER SEGURA)');
console.log('   - public.pem (puede compartirse)');
