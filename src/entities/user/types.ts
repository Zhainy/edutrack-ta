export interface User {
  id: string;              // crypto.randomUUID()
  name: string;            // 2-100 chars, trimmed
  email: string;           // unique, trimmed, lowercased
  passwordHash: string;    // PBKDF2 derived key (base64)
  salt: string;            // 128-bit random salt (base64)
  createdAt: string;       // ISO 8601 datetime
  updatedAt: string;       // ISO 8601 datetime
}
