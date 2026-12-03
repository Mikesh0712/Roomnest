# 🛡️ RoomNest Cybersecurity Knowledge Base & Defense Kit

Welcome to the centralized cybersecurity documentation, audit reports, threat mitigation models, and interview guides for the **RoomNest** platform.

---

## 📚 Contents in this Folder:

1. **[DATABASE_THEFT_PREVENTION_LAB.md](DATABASE_THEFT_PREVENTION_LAB.md)**  
   * **Topic:** How RoomNest prevents database dump exfiltration and competitor clone websites.
   * **Techniques:** AES-256-GCM Envelope Encryption, Key Management separation, Digital Canary Honeypots & Cryptographic Watermarking.
   * **Live Simulation:** Detailed explanation of `npm run demo:theft` and the Attacker vs Legitimate Developer roleplay.

2. **[CYBERSECURITY_INTERVIEW_CHEATSHEET.md](CYBERSECURITY_INTERVIEW_CHEATSHEET.md)**  
   * **Topic:** Top 10 Technical Interview Questions on AppSec, CWE, and OWASP Top 10.
   * **Format:** Question ➔ File to Open ➔ Exact Code Snippet ➔ Word-for-Word Hinglish Dialogue.

3. **[SECURITY.md](SECURITY.md)**  
   * **Topic:** Full Enterprise Application Security (AppSec) report.
   * **Standards:** OWASP Top 10 (2021), NIST SP 800-53, CWE Top 25, Microsoft STRIDE threat model.

4. **[interview_questions_50.txt](interview_questions_50.txt)** & **[interview_answers_50.txt](interview_answers_50.txt)**  
   * **Topic:** 50 Full-Stack and SDE-1 / Associate Software Engineer interview questions and in-depth answers.

5. **[ATTACK_EXPLANATIONS_FOR_TEACHER.txt](ATTACK_EXPLANATIONS_FOR_TEACHER.txt)**  
   * **Topic:** Plain-language (non-code) viva & presentation guide covering all 14 attacks, real-world analogies, how RoomNest mitigates them, and 2-line spoken answers.

6. **[SANDBOX_AND_INTRANET_LAB_GUIDE.md](SANDBOX_AND_INTRANET_LAB_GUIDE.md)**  
   * **Topic:** Complete guide to running the isolated `security-sandbox-lab/` CLI, offline HTML GUI, and Multi-PC Intranet Ethernet LAN live attack demo, plus deep-dive viva scripts on System Bottlenecks & DOM Manipulation.

---

## ⚡ Quick Test Commands (Run from `server` folder):

```bash
# 1. Run the Private Local Security Sandbox (Interactive Terminal):
npm run sandbox
# Or: node ../security-sandbox-lab/sandbox.js

# Or test individual attack vectors:
node ../security-sandbox-lab/sandbox.js ddos        # 30-request flood & 429 Rate Limit
node ../security-sandbox-lab/sandbox.js xss         # Input sanitization & XSS
node ../security-sandbox-lab/sandbox.js redos       # Catastrophic regex backtracking
node ../security-sandbox-lab/sandbox.js privilege   # Role whitelist rejection (400)
node ../security-sandbox-lab/sandbox.js buffer      # 150KB body parser ceiling (413)
node ../security-sandbox-lab/sandbox.js bottleneck  # Concurrency bottleneck profiling
node ../security-sandbox-lab/sandbox.js dom         # DOM manipulation & React/CSP audit

# 2. Run the 16-test Automated Security Suite (OWASP Top 10)
npm run test:security

# 3. Run the Database Theft & Attack Mitigation Simulation (Professor Lab)
npm run demo:theft

# 4. Simulate Attacker attempting to crack stolen database dump
node attacker_tool.js

# 5. Simulate Legitimate Developer decrypting database dump with Vault Key
node legitimate_reader.js
```

---

## 🔒 Private Local Security Sandbox (GUI, Terminal & Intranet)

Detailed in [`SANDBOX_AND_INTRANET_LAB_GUIDE.md`](SANDBOX_AND_INTRANET_LAB_GUIDE.md) (executables live separately in [`security-sandbox-lab/`](../security-sandbox-lab/)):
- **Terminal CLI:** `node security-sandbox-lab/sandbox.js` (Interactive prompt with colorized audit logs).
- **Offline HTML GUI:** Double-click `security-sandbox-lab/local-ui.html` to run attacks and bottleneck analysis in your local browser without deploying internal tools to the public website.
- **Intranet Multi-PC Launcher:** Run `npm --prefix server run intranet` (`security-sandbox-lab/start-intranet.js`) to expose the API, React app, and Attack Lab Dashboard over Ethernet/LAN.

