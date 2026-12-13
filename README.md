# Satr | BankTech C4

**Protecting banking documents before AI use**

[Open Satr](https://satr-c4-ffmly.vercel.app/) · [Animated presentation](https://satr-c4-ffmly.vercel.app/pitch.html) · [Watch the MP4](https://satr-c4-ffmly.vercel.app/Satr.mp4) · [PDF slides](https://satr-c4-ffmly.vercel.app/Satr-Pitch.pdf) · [Offline ZIP](https://satr-c4-ffmly.vercel.app/Satr-C4.zip)

**Continuing the project?** Read [HANDOFF.md](HANDOFF.md) for a ready-to-use AI prompt, tested behavior, open issues and release instructions. Start from the [full source](https://github.com/ffmly/satr-c4/archive/refs/heads/main.zip) for development. The offline ZIP is for demonstrations.

A customer reports a delayed transfer. A support agent wants help drafting a reply. The amount and date help describe the delay, but the customer's name, email and bank details can travel with them in a single paste.

Satr is a browser-based prototype for **BankTech AI & Deep Tech Hackathon 2026, Challenge 4**. It finds sensitive information in French and Arabic banking text, replaces it with consistent tokens, and shows what the masking changed. A reviewer chooses what to export. Satr does not send the text to an AI service.

> **Use fictional documents only.** Pseudonymization can leave identifying context. The detector misses some names, and the security features have not undergone an independent audit.

![Satr comparing a fictional French transfer request with its protected version](docs/workspace.png)

[Quick start](#quick-start) · [Satr Guard](#satr-guard) · [Detection](#how-detection-works) · [Results](#evaluation) · [Security](#secure-handoff) · [Quality](#quality-checks) · [Development](#development) · [Demo](#presenting-satr)

## Quick start

Open the [live workspace](https://satr-c4-ffmly.vercel.app/) in a current browser. No account, API key or installation is needed. For an offline demo, extract the [ZIP](https://satr-c4-ffmly.vercel.app/Satr-C4.zip) and open `Satr.html`. If the browser restricts local files, use the local server described under [Development](#development).

1. Start with **Transfer dispute · FR**. Compare the highlighted original with the protected text. Two mentions of the same customer receive the same token.
2. Choose **Paste or upload** to try the [fictional Word sample](https://satr-c4-ffmly.vercel.app/sample.docx). Review the extracted text before selecting **Protect document**.
3. Switch between **Balanced**, **Strict** and **Rules only**. Check whether the operation and first DZD amount survive. The local comparison does not evaluate a generated AI response.
4. Click a highlight to inspect the reason. **Keep visible** restores one occurrence. To hide a missed value, select it on the left and click **Mask selection**. This also masks matching, non-overlapping occurrences. Check both panels after each correction.
5. Use **Undo** or **Reset corrections** as needed. Changing modes clears visibility exceptions and undo history. Editing or replacing the document clears corrections.
6. Choose an output below. Use **Clear** to reset the workspace and session chain when finished.

| Output | Contents | Handling |
| --- | --- | --- |
| Copy or Export | Current protected text, including anything left visible | Plain text. Check it before sharing. |
| Review report | JSON with method, counts and operation/amount outcomes | Omits document text, filenames, values and token mappings. |
| Security → Encrypt & download | Protected text and session chain in a `.satr` file | Requires a passphrase to open. |
| Save hash | Latest displayed block hash | Keep a trusted copy separately from the package. |

### Input limits

- **Pasted text** supports up to 12,000 JavaScript UTF-16 code units. Custom input removes selected invisible formatting controls.
- **TXT** accepts UTF-8 files up to 48 KB, subject to the same text limit.
- **DOCX** accepts files up to 5 MB with up to 2 MB of main body XML. The importer reads the Word document part locally, checks its size and CRC, and flattens paragraphs and table cells. Headers, footers, formatting, embedded files and images are omitted. Complex layouts and tracked changes may produce incomplete or unexpected text.
- PDF, scanned documents and OCR are outside this version. Export produces text rather than a reconstructed Word file.

## Satr Guard

[Install both clients](https://satr-c4-ffmly.vercel.app/guard.html) · [Release and checksums](https://github.com/ffmly/satr-c4/releases/tag/guard-v1.0.0) · [Installation guide in English and Arabic](https://github.com/ffmly/satr-c4/blob/main/guard/README.md)

After installation, both clients use the shared detector locally even when the website is unavailable.

| Where | What happens | What needs approval |
| --- | --- | --- |
| Windows desktop | Checks clipboard text about every 600 ms while open or minimized | Review the masked text, then approve replacement. Dismiss keeps the original. Monitoring continues either way. Close to quit. |
| Chrome or Edge, detected paste | Pauses the paste and shows an editable preview | Paste the reviewed version, save TXT or cancel. |
| Supported chat file input | Pauses one TXT or DOCX selection | First allow local scanning. Then review and approve attaching a separate TXT file. Cancel at either stage. |

The extension targets Claude, ChatGPT, Gemini, Copilot, DeepSeek and Perplexity. The desktop app cannot block uploads in other apps. Custom controls may bypass browser interception. For stronger separation, use the desktop editor to prepare a TXT before opening the chat. Use fictional examples only.

**Validation status.** Clipboard approval and dismissal were tested on Linux with Electron. The unsigned Windows x64 package still needs a native test. Chrome for Testing passed simulated chat checks. Live chat sites and Edge need separate verification.

## How detection works

For a fictional input such as `Mme Inès Mansouri signale un virement de 48 500 DZD.`, Balanced mode produces `Mme [PERSON_1] signale un virement de 48 500 DZD.` The amount is still visible. Whether that is appropriate depends on the task.

```mermaid
flowchart LR
  A[Paste or import] --> B[Normalize digits]
  B --> C[Patterns and checksum checks]
  B --> D[Local name classifier]
  C --> E[Resolve spans and assign tokens]
  D --> E
  E --> F[Human review]
  F --> G[Protected text]
  F --> H[Aggregate report]
  F --> I[Encrypted package]
```

### Algorithms

- **Structured data.** Regular expressions use labels, separators, prefixes and digit lengths for Algerian mobile numbers, email, RIB/RIP, CCP, NIF, NIN, accounts, cards, labelled addresses and birth dates. Arabic and Persian digits are normalized for matching. Long unmatched numbers can be masked as a precaution.
- **Card checks.** The Luhn algorithm supplies a checksum signal. Invalid-looking numbers may still be masked. A passing checksum cannot establish that a card is genuine.
- **Names.** A small logistic regression classifier trains locally on 168 generated phrases over 32 passes. It scores adjacent word pairs using titles, nearby verbs, script, capitalization and synthetic name lists. The decision threshold is 0.49. Unfamiliar names, longer names and ambiguous phrases remain difficult.
- **Token assignment.** The engine resolves overlapping spans, normalizes values by type and numbers each distinct value within a scan. For example, `+213 555 01 02 03` and `0555.01.02.03` can share `[PHONE_1]`. Existing token strings are skipped to avoid collisions. The temporary lookup table stays out of exported text and reports.

| Mode | What it does | Main trade-off |
| --- | --- | --- |
| Rules only | Uses structured patterns and heuristics | Skips the name model. |
| Balanced | Adds the name classifier and repeated-name matching | Can miss names and leave contextual clues. |
| Strict | Adds broad numeric masking | Can remove amounts, dates and other useful details. |

## Evaluation

Open **Benchmark** to rerun the comparison, inspect results by entity type and load individual errors into the workspace. Measurements use the automatic predictions before manual correction.

| Method | Correct | Extra | Missed | Precision | Recall | Utility |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | — | — | — | — | — | 36/36 |
| Rules only | 23 | 1 | 7 | 95.8% | 76.7% | 36/36 |
| Balanced | 28 | 1 | 2 | 96.6% | 93.3% | 36/36 |
| Strict | 28 | 23 | 2 | 54.9% | 93.3% | 18/36 |

**Detection.** The 18 synthetic cases contain 30 labelled mentions. Both span boundaries and type must match. Micro-precision divides correct predictions by all predictions. Micro-recall divides correct predictions by all labels. Balanced mode missed two names and unnecessarily masked one internal reference.

**Utility.** The same keyword and currency extractor runs on each original and protected document. It earns one point for the correct operation (transfer, deposit or withdrawal) and one for the correct amount. Strict mode removed all 18 amounts. A perfect score on these two fields says nothing about the accuracy of a full AI-generated reply.

**Data provenance.** Version 1, 13 December 2026. All people, identifiers, transactions and labels are AI-assisted fictional examples created for this project. The synthetic fixtures are available under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The participant guide provided the challenge scope. No bank records, external training corpus or pretrained weights were used. Training phrases and evaluation cases share some vocabulary. This small development set cannot establish real-world accuracy. See [fixtures.json](fixtures.json) for source text, gold spans, intent and amount. Offsets are zero-based with an exclusive end.

## Secure handoff

### Send and verify a fictional document

1. Open **Security** after reviewing the protected document. Check the confirmation box and enter a unique, high-entropy passphrase of at least 14 characters twice.
2. Select **Encrypt & download**. Save the block hash separately. Share the passphrase through a secure channel and provide the hash through an independently trusted channel.
3. Under **Verify & open**, choose the `.satr` file, enter the passphrase and paste the trusted hash. Select **Check integrity & decrypt**.
4. To demonstrate substitution detection, change one digit of the trusted hash and re-enter the passphrase. Verification should fail with the decrypted text hidden.

There is no password recovery service. Someone holding the file can attempt offline password guesses. Plain TXT exports and clipboard contents remain unencrypted.

### Cryptography and blockchain-inspired verification

| Mechanism | Implementation | Purpose |
| --- | --- | --- |
| Key derivation | PBKDF2-HMAC-SHA-256, 600,000 iterations, fresh 16-byte salt | Derives an encryption key from the passphrase. |
| Authenticated encryption | AES-256-GCM, fresh 12-byte IV, 128-bit tag, `SATR2` additional data | Protects the payload and detects incorrect keys or changed ciphertext. |
| Local hash chain | SHA-256, previous hash, block index, random salt, salted text commitment and nonce | Links successive seals in one session. |
| Lightweight proof of work | Two leading zero hexadecimal digits on each block hash | Demonstrates verifiable work at deliberately low cost. |
| Trusted reference | Optional comparison of the final hash against a separate copy | Helps detect substitution or rollback to an older valid package. |

The outer format is `SATR2.salt.iv.ciphertextWithTag` with hexadecimal binary fields. The encrypted JSON contains the current protected text and up to 128 linked blocks. Verification recomputes each link and checks the latest text commitment. Earlier blocks retain salted commitments, which can allow guesses about low-entropy text after decryption.

**Trust boundary.** Satr uses a single browser session. There is no public blockchain, distributed consensus, verified sender identity or independent timestamp. A passphrase holder can rebuild the chain. Without an independently trusted last hash, a different valid package can pass verification.

### Browser protections

- The application processes documents in memory. It has no document upload service, database, analytics or application logging of original values. Loading a hosted page still involves normal web requests.
- The hosted Content Security Policy pins scripts by hash, blocks outbound script connections and denies framing. Vercel also sends no-store, no-referrer, MIME-sniffing and permissions restrictions.
- A ten-minute idle timer resets the workspace and local chain on a best-effort basis. Hiding the tab clears passphrase fields and the decrypted preview. Browser timers can be delayed.
- Clear does not erase downloads, clipboard history, screenshots or device memory securely. Malicious extensions, compromised devices and a compromised hosting account remain outside the protection model.

## Quality checks

**Security → Run six checks** runs local tests organized using four characteristics of the [ISO/IEC 25010:2023 product quality model](https://www.iso.org/standard/78176.html).

| Quality characteristic | Project-defined checks |
| --- | --- |
| Functional suitability | Repeated values share a token. Balanced mode preserves 36 utility points. |
| Reliability | A malformed Word upload is rejected. |
| Interaction capability | A masking correction can be reversed. |
| Security | Modified ciphertext and a broken chain are each rejected. |

These checks are project-defined. Satr has no ISO certification, formal compliance assessment or regulatory approval.

## Development

### Run locally

The repository includes the generated static site. Python 3 is enough to serve it.

```sh
git clone https://github.com/ffmly/satr-c4.git
cd satr-c4
python3 -m http.server 3000 --bind 127.0.0.1 --directory public
```

Open [localhost:3000](http://localhost:3000/). Use HTTPS or localhost for Web Crypto. DOCX decompression requires a browser with raw DEFLATE support.

### Repository map

| Path | Responsibility |
| --- | --- |
| [src/ui](src/ui), [src/app.js](src/app.js) | Workspace layout, navigation, input, review actions and benchmark display |
| [src/import.js](src/import.js) | Local TXT decoding and DOCX extraction |
| [src/engine.js](src/engine.js) | Features, logistic regression, structured rules, Luhn and tokenization |
| [src/data.js](src/data.js), [src/checks.js](src/checks.js) | Synthetic examples, evaluation logic and assertions |
| [src/review.js](src/review.js) | Undo history, field comparison and JSON export |
| [src/vault.html](src/vault.html), [src/vault.css](src/vault.css), [src/vault.js](src/vault.js) | Encryption, chain verification, idle reset and quality checks |
| [build.py](build.py), [vercel.json](vercel.json) | Static packaging, script hashes, deployment directory and security headers |
| [guard/](https://github.com/ffmly/satr-c4/tree/main/guard) | Shared client UI, desktop, extension, tests and packaging |
| [tools/render_pitch.py](https://github.com/ffmly/satr-c4/blob/main/tools/render_pitch.py) | Renders the browser pitch as PDF and MP4 |
| [public/](public/) | Deployable app, demo document, download page, ZIP and presentation assets |
| [verify.js](verify.js), [smoke.py](smoke.py), [security_test.py](security_test.py) | Node regression checks and Chromium workflows |

### Rebuild and test

Edit the files in `src/` for the app. Direct edits to `public/index.html`, `public/Satr.html` and `verify.js` are overwritten. Use Python 3 and Node.js 20 or later from the repository root.

```sh
python3 build.py
node verify.js
```

After changing evaluation examples, run `node verify.js --fixtures` and rebuild so the JSON and ZIP match. Review any changed scores before updating the assertions and presentation.

For browser tests on Linux or macOS, install Playwright in an isolated environment. If Chromium already exists at `/usr/bin/chromium`, the scripts use it by default. Otherwise use the Playwright browser as shown.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install playwright
python3 -m playwright install chromium
export CHROMIUM="$(python3 -c 'from playwright.sync_api import sync_playwright; p=sync_playwright().start(); print(p.chromium.executable_path); p.stop()')"
python3 smoke.py
python3 security_test.py
```

The smoke suite covers sample exports, corrections, mobile width, malformed and bilingual Word files, and report contents. The security suite checks a two-block round trip, bad passphrase, modified ciphertext, wrong trusted hash, broken chain and workspace reset.

### GitHub and Vercel

Vercel serves `public/` from the connected GitHub repository. Pushes to `main` trigger production deployment. Run the build locally and commit generated changes with the sources. The build refreshes the ZIP, embedded download and CSP hashes. README changes affect all three because the ZIP includes this guide. Check the live workspace, pitch and downloaded ZIP after deployment.

Run `python3 guard/build.py` to rebuild the extension ZIP and local desktop files after detector changes. The Windows ZIP is produced separately by a versioned Guard release. See HANDOFF.md for client testing and publication steps.

The interactive presentation lives in `public/pitch.html`. The PDF and MP4 are separate exports. After editing slides, run `python3 build.py`, `python3 tools/render_pitch.py`, then `python3 build.py` again. Rendering requires Chromium, Python Playwright and FFmpeg. The ZIP includes the animated HTML and PDF. The MP4 is available separately to keep the offline bundle small.

## Presenting Satr

**Speaker 1, slides 1–9.** Open the fictional transfer dispute. Explain why a support agent needs the amount but can omit the name. Compare Balanced and Strict. In Benchmark, open the missed French name and manually mask it. Show the difference between a clipboard alert and a two-stage attachment review.

**Speaker 2, slides 10–17.** Explain the two missed names and the 36-point utility test. Open Security, run the six checks, and demonstrate an incorrect trusted hash. Finish with the limits of the local chain and the need for an independent bilingual evaluation.

The [interactive pitch](https://satr-c4-ffmly.vercel.app/pitch.html) advances automatically unless reduced motion is enabled. Select **Play animations** to opt in. Use **Pause**, **Replay slide**, arrows or swipes to control the pace. Press **F** for full screen and **N** for notes. Notes appear on the projected screen. The [silent 3:07 video](https://satr-c4-ffmly.vercel.app/Satr.mp4) shows the animation independently of browser settings. The PDF is static.

## Before a bank pilot

Evaluate unseen names and layouts with independently labelled bilingual data. Measure re-identification risk from remaining context, audit the code and deployment, and agree on key management, identity verification, data retention and incident response with the bank. Until then, keep demonstrations synthetic.
