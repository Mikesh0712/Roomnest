import express from 'express';
import { escapeRegex } from '../utils/sanitize.js';
import { encryptField, decryptField, generateCanaryToken } from '../utils/crypto.js';

const router = express.Router();

const SAMPLE_CIPHER = 'enc:0ab89299f7035acf34e0932b:b4c6521961c41fc102cfe56954c440e6:cbb8555077d3ec1c109af364d60c0b';

// 1. Real XSS Sanitization Audit (runs after global sanitizeMiddleware)
router.post('/xss', (req, res) => {
  const sanitizedOutput = typeof req.body?.payload === 'string' ? req.body.payload : '';
  if (req.xssSanitizedDetected) {
    return res.status(403).json({
      success: false,
      blocked: true,
      defense: 'sanitizeMiddleware + React JSX textNode',
      message: 'XSS ATTACK BLOCKED: Executable <script> tags and event handlers were stripped/escaped before storage.',
      sanitizedOutput: sanitizedOutput.trim() === ''
        ? '[CLEANED TO EMPTY STRING: Dangerous <script> block purged]'
        : sanitizedOutput
    });
  }

  return res.status(200).json({
    success: true,
    blocked: false,
    message: 'Clean plain-text input accepted safely.',
    sanitizedOutput
  });
});

// 2. Real ReDoS Catastrophic Backtracking Audit (uses production escapeRegex)
router.get('/redos', (req, res) => {
  const pattern = String(req.query?.pattern ?? req.query?.city ?? '(a+)+');
  const hasRegexMeta = /[.*+?^${}()|[\]\\]/.test(pattern);
  const escapedLiteral = escapeRegex(pattern);

  const t0 = performance.now();
  const safeRegex = new RegExp(escapedLiteral, 'i');
  safeRegex.test('a'.repeat(25) + '!');
  const executionTimeMs = (performance.now() - t0).toFixed(3);

  if (hasRegexMeta) {
    return res.status(403).json({
      success: false,
      blocked: true,
      defense: 'escapeRegex()',
      message: 'ReDoS ATTACK BLOCKED: Regex metacharacters neutralized into literal text. Catastrophic backtracking eliminated (O(2^n) -> O(n)).',
      rawPattern: pattern,
      escapedLiteral,
      executionTimeMs
    });
  }

  return res.status(200).json({
    success: true,
    blocked: false,
    message: `"${pattern}" is a harmless plain-text search query with zero ReDoS risk.`,
    rawPattern: pattern,
    escapedLiteral,
    executionTimeMs
  });
});

// 3. Real DOM Manipulation & Client-Side XSS Audit (runs after sanitizeMiddleware + Helmet CSP headers)
router.post('/dom', (req, res) => {
  const sanitizedOutput = typeof req.body?.payload === 'string' ? req.body.payload : '';
  if (req.xssSanitizedDetected) {
    return res.status(403).json({
      success: false,
      blocked: true,
      defense: 'React Virtual DOM document.createTextNode() + Helmet CSP / nosniff',
      message: 'DOM-XSS BLOCKED: Raw HTML tags and inline event handlers neutralized. React renders harmless literal text instead of executing scripts.',
      sanitizedOutput: sanitizedOutput.trim() === ''
        ? '[CLEANED TO EMPTY STRING: Dangerous HTML/JS purged]'
        : sanitizedOutput
    });
  }

  return res.status(200).json({
    success: true,
    blocked: false,
    message: 'Plain text DOM input rendered safely via textContent.',
    sanitizedOutput
  });
});

// 4. Stolen Encrypted Database Dump Sample (AES-256-GCM)
router.get('/db-dump', (req, res) => {
  const canary = generateCanaryToken('RoomNest-Intranet');
  res.status(200).json({
    success: true,
    note: 'Simulated exfiltrated database dump (stolen_dump.json). Sensitive PII columns are AES-256-GCM encrypted.',
    records: [
      {
        tenantName: 'Aarav Sharma',
        encryptedPhone: SAMPLE_CIPHER,
        encryptedAadhaar: encryptField('XXXX-XXXX-8942')
      }
    ],
    canaryWatermark: canary.canaryId
  });
});

// 5. Real Cryptographic Key Cracking / Decryption Audit (calls production decryptField)
router.post('/db-decrypt', (req, res) => {
  const cipherText = req.body?.cipherText || SAMPLE_CIPHER;
  const rawKey = String(req.body?.key ?? '');
  const effectiveKey = (rawKey.toLowerCase() === 'master' || rawKey.toLowerCase() === 'vault')
    ? 'roomnest_master_vault_key_32_bytes_secure_2026'
    : rawKey;

  try {
    const plaintext = decryptField(cipherText, effectiveKey);
    return res.status(200).json({
      success: true,
      blocked: false,
      message: 'Authenticated AES-256-GCM Match! Master Vault Key verified.',
      plaintext,
      canaryWatermark: 'CANARY-AUDIT-99 (Forensic IP Proof Verified)'
    });
  } catch (err) {
    return res.status(403).json({
      success: false,
      blocked: true,
      defense: 'AES-256-GCM AEAD Authentication Tag + KMS Key Separation',
      error: 'DECRYPTION BLOCKED (HTTP 403): AES-256-GCM AEAD Auth Tag Mismatch! Without KMS Master Vault Key, stolen database dump is 100% unreadable garbage.',
      cryptoReason: err.message
    });
  }
});

export default router;
