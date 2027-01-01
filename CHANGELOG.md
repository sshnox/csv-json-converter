# 2.0.0 · 2027-01-01

Convert CSV and flat JSON arrays in either direction. Open the HTML in a modern browser or unpack the ZIP for the CLI, example and documentation.

- Search table rows, rename columns and keep selected fields as text.
- Choose Terminal Mint, Copper Paper or Midnight Iris. Only display and conversion preferences are saved.
- Large inputs convert in a background worker. Downloads include all records.
- Use `--reverse` for JSON input and repeated `--text` flags for CSV identifiers.

## Migration

Inconsistent row widths, invalid quotes and duplicate or blank keyed values stop conversion. Leading zeros and unsafe integer identifiers stay strings. Missing, empty and null values export as empty CSV fields. The CLI requires Node.js 16 or later.
