import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16;

//将 Base64 密钥转换为 Buffer，并验证长度是否为 32 字节

function getKeyBuffer(secretKey: string): Buffer {
  const keyBuffer = Buffer.from(secretKey, 'base64');
  if (keyBuffer.length !== 32) {
    throw new Error(
      `ENCRYPTION_KEY must be 32 bytes after Base64 decoding, but got ${keyBuffer.length}`,
    );
  }
  return keyBuffer;
}

//使用 AES-256-GCM 加密文本
export function encrypt(text: string, secretKey: string): string {
  const keyBuffer = getKeyBuffer(secretKey);
  const iv = crypto.randomBytes(IV_LENGTH);

  const cipher = crypto.createCipheriv(ALGORITHM, keyBuffer, iv);
  const encrypted = Buffer.concat([cipher.update(text, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // 返回格式: iv:tag:ciphertext（均为 hex 字符串）
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

//使用 AES-256-GCM 解密文本
export function decrypt(encryptedText: string, secretKey: string): string {
  const [ivHex, tagHex, encryptedHex] = encryptedText.split(':');

  if (!ivHex || !tagHex || !encryptedHex) {
    throw new Error('Invalid encrypted text format');
  }

  const keyBuffer = getKeyBuffer(secretKey);

  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const encrypted = Buffer.from(encryptedHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, keyBuffer, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return decrypted.toString('utf8');
}
