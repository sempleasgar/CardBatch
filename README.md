# CardBatch

Make a set of single-sided business cards from a layered Photoshop document and a UTF-8 CSV. Each record gets a numbered folder with a layered PSD and a flattened Photoshop PDF. Files stay on your computer. No account, server or plugin installation is required.

## First run • Hinglish

1. ZIP extract karo. Desktop Photoshop mein **File → Scripts → Browse** se **DemoCard.jsx** chalao. Naya sample card khulega.
2. Sample card active rakho. Usi menu se **CardBatch.jsx** chalao.
3. **staff-example.csv** select karo, output folder choose karo aur count check karke OK dabao.
4. Naye CardBatch folder mein dono sample cards aur report.txt check karo. Demo document ko template ke liye PSD mein save kar sakte ho.
5. Apna design use karne ke liye PSD ki copy kholo. Neeche diye gaye chaar text layer names exactly match karo. Real staff details private rakho.

## Template contract

| Layer and CSV column | Example | Notes |
| --- | --- | --- |
| Name | Alex Demo | Included in filenames |
| Designation | Manager, Operations | Quote CSV fields containing commas |
| Phone | +1 202 555 0113 | Format spreadsheet column as text before typing |
| Email | alex@example.com | Basic format check only |

Use one visible, unlocked, editable text layer per field. Groups are supported. Keep field names case-sensitive in Photoshop. Use one text style per field and allow room for long names. Smart object contents are outside the search. Static logos, QR codes and backgrounds stay as in the template. A shared reverse side can be printed separately. Use one card per canvas.

Save comma-delimited UTF-8 with exactly four headers in any order. All fields are required and single-line. Escape a quote by doubling it inside quotes. CSV and layer validation run before export. Failed records may leave partial files. Review report.txt and rerun in a fresh batch. Keep destination paths short.

## Production checks

Demo canvas is 1125 × 675 px at 300 ppi in CMYK, intended for 3.5 × 2 inch trim plus 0.125 inch bleed on all sides. Replace sample branding. The script uses the active template dimensions, installed fonts and Photoshop PDF defaults. It does not fit long text, add trim boxes, convert profiles or certify PDF/X. Check clipping, phone numbers, QR codes, bleed and color with your printer before production.

## Development

Run `node check.js` from the project root with Node 18+. No dependencies. Tests simulate the Photoshop interface and filesystem. Actual Photoshop compatibility and PDF rendering require a desktop smoke test. Run the two-row example, reopen a PSD, verify all four layers are editable and compare both PDFs against the original. Confirm the source document stayed unchanged.

Contributions welcome. Include OS, Photoshop version and synthetic data in bug reports. Never commit customer templates or staff data. MIT license.

## Test preview

![Two simulated sample cards](CardBatch-Test.png)

Run `node demo.js` for the 12-record integration simulation. It runs both JSX files in a mock host. No real files are exported by this test.

## Photoshop verification

Run CardBatch-Photoshop-Test.jsx via File → Scripts → Browse in desktop Photoshop. This standalone diagnostic creates a new timestamped folder on the Desktop with 12 synthetic cards, reopens each PSD to check its text layers, opens PDFs at 300 ppi to check page dimensions, and writes Test-report.txt. It leaves one sample PSD open for inspection. It does not verify font rendering, PDF content or print color. The desktop test has not yet been verified on a real Photoshop installation.
