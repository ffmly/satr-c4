# Satr | BankTech C4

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
