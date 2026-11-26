const { app, safeStorage } = require('electron');
const fs = require('fs');
const path = require('path');

const file = () => path.join(app.getPath('userData'), 'riot-key.bin');

function hasKey() {
  return fs.existsSync(file());
}

function saveKey(key) {
  const clean = String(key || '').trim();
  if (!clean) throw new Error('Пустой ключ');
  if (!safeStorage.isEncryptionAvailable()) {
    throw new Error('Шифрование недоступно в этой системе');
  }
  fs.writeFileSync(file(), safeStorage.encryptString(clean));
}

function getKey() {
  if (!hasKey()) return null;
  return safeStorage.decryptString(fs.readFileSync(file()));
}

function clearKey() {
  if (hasKey()) fs.unlinkSync(file());
}

module.exports = { hasKey, saveKey, getKey, clearKey };
