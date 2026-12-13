# Satr | BankTech C4
## Version 1.1

[Live workspace](https://satr-c4-ffmly.vercel.app/) · [Download the complete offline demo](https://satr-c4-ffmly.vercel.app/Satr-C4.zip)

1. Choose **Paste or upload**. Load the included synthetic sample.docx or paste a fictional message. Check the extracted text before processing.
2. Click a highlight to inspect its detection reason. **Keep visible** exposes only that occurrence. Undo or reset corrections to restore masks. Changing methods clears visibility exceptions. Editing the text clears all corrections.
3. Check the operation and first DZD amount in the comparison below the panels. This is a deterministic keyword and currency check, not a full language model or an assurance of privacy. Try Strict to see the loss of the amount.
4. Export plain text or download a separate JSON review report. The report includes counts, method and comparison outcomes. It omits values, filename, offsets, tokens and document text.

Word support requires a current browser with raw DEFLATE support. DOCX import is limited to simple UTF-8 main body content, up to 5 MB compressed file size, 2 MB document XML and 12,000 text characters. Paragraphs and table cells are flattened. Comments, headers, footers, images, embedded objects and formatting are not exported. Complex layouts and tracked revisions may be incomplete. No PDF or OCR support. Inspect results and use fictional inputs only.

### Developer workflow

Edit files in src/ and run `python3 build.py` followed by `node verify.js`. The build refreshes the standalone HTML, verification script, ZIP and download page. Commit the public directory with your changes. For browser smoke tests, install Python Playwright and Chromium, then run `python3 smoke.py`. Set CHROMIUM to the executable path if needed.


For a GitHub checkout, the web app and offline ZIP are in `public/`. Serve that directory locally or deploy as a static site. Run tests from the repository root.

Open Satr.html in a modern browser. Everything runs inline, with no dependencies. If local files are restricted, run python3 -m http.server 3000 --bind 127.0.0.1 from this folder and open http://127.0.0.1:3000/Satr.html. Use fictional data only.

## Two-person demo, 90 seconds

**0–30 seconds, presenter 1**  
“A customer reports a delayed transfer. An AI assistant needs the amount and date. Does it need her phone number?” Point to the French sample. Show how the same name becomes PERSON_1 twice. Export, open the TXT and show that it contains just the protected text. In the mixed sample, show the international and domestic numbers sharing one token.

**30–55 seconds, presenter 1**  
Switch to Arabic. Show that the amount survives while the national ID disappears. Switch to Strict. “We can mask every number, but now the assistant can't tell how much was withdrawn.” Return to Balanced.

**55–90 seconds, presenter 2**  
Open Benchmark. “Rules found 23 of 30 labelled mentions. Our small local name classifier brings that to 28. We measured usefulness by extracting the operation and amount from each of 18 fictional cases. Balanced kept all 36 answers. Strict kept only 18.” Open the first missed case. Select Nora Touati and click Mask selection. “That miss is why review matters. Before deployment we'd test unseen regional names, ambiguous identifiers and larger independently labelled documents.”

## How to defend the results

- All examples, labels, transactions, identities and numbers are synthetic. Original AI-assisted fixtures v1, 13 December 2026, created for this demo. Included for reuse and modification under CC0 1.0. No bank records, external corpus or pretrained weights. The BankTech participant guide supplied the challenge scope only.
- The app trains a tiny logistic regression in memory from 168 generated phrases with positive and negative adjacent-word pairs. It uses name lists, casing, script and surrounding cues. Training templates are separate from the 18 development cases. Vocabulary overlaps. These cases are too few to estimate production accuracy.
- Arabic and Persian digits are converted for matching. Offsets are half-open UTF-16 indices. Rules use labels, lengths, separators, mobile prefixes and a Luhn signal. A failed checksum can still be masked. Labels and length guesses are not proof of validity. Names are primarily two words. Address and birth date rules need cues. Landlines, unfamiliar names, ambiguous identifiers, adjacent numbers and complex addresses may escape or be misclassified.
- Exact type and boundaries are required. Scores are micro-averaged. The task uses keywords for transfer, deposit and withdrawal and a currency pattern for amounts. It does not measure general LLM quality. Strict adds numeric masking after balanced detection. Review corrections are excluded from the scores.
- Tokens are consistent per type and normalized value within one scan. Editing or changing documents resets manual corrections. Manual masking covers exact non-overlapping occurrences outside existing highlights. Check again before export. The temporary dictionary stays in memory. The app has no telemetry, console logging, network calls or persistent storage. Clipboard, downloads, browser extensions and device memory are outside these guarantees. Clear resets the view, with no secure erasure guarantee. Context can re-identify people.
- Run node verify.js to reproduce the tables with Node 20+. fixtures.json includes the labelled test cases. All application source is in Satr.html. No build needed.
