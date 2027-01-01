# CSV ↔ JSON Converter

[![Checks](https://github.com/sshnox/csv-json-converter/actions/workflows/converter.yml/badge.svg?branch=main)](https://github.com/sshnox/csv-json-converter/actions/workflows/converter.yml)
[![Release](https://img.shields.io/github/v/release/sshnox/csv-json-converter)](https://github.com/sshnox/csv-json-converter/releases/latest)
![Runtime dependencies](https://img.shields.io/badge/runtime_dependencies-0-178564)

[Offline HTML](https://github.com/sshnox/csv-json-converter/releases/download/v2.0.0/csv-json-converter.html) · [Download ZIP](https://github.com/sshnox/csv-json-converter/releases/download/v2.0.0/csv-json-converter-2.0.0.zip) · [Migration notes](CHANGELOG.md)

Convert CSV to JSON or export a flat JSON array as CSV. The browser and Node CLI share a dependency-free engine. Files stay on your computer.

## Browser

![Terminal Mint with highlighted JSON output](docs/desktop.png)

Open the standalone HTML in a modern browser. Terminal Mint is the default. Choose Copper Paper or Midnight Iris from the header. Theme and conversion preferences persist when local storage is available. The app never writes input or output data to local storage.

Search the table across all columns. Filters affect only the preview. Downloads include all rows.

<details>
<summary>Mobile preview</summary>

<img src="docs/mobile.png" width="320" alt="Converter with stacked panels">

</details>

Alternatively, download the source and open `index.html` with the adjacent `css` and `js` folders intact. Paste into the left pane or drop a UTF-8 file. Select **Table** to inspect the parsed records. In **Column settings**, rename a column or select **Text** to keep its original strings. Editing the source resets column settings.

**Keyed** output requires unique, nonempty first-column values. The converter stops on unequal row widths and invalid quotes. Row numbers count nonempty logical CSV records, including the header. Leading zeros and unsafe integers stay strings. For exact decimal text, turn off automatic types and empty-to-null conversion.

## CLI

Use Node.js 16+ from the repository root. No install is required.

```sh
node bin/csv2json.js sample.csv --stdout
node bin/csv2json.js sample.csv --text id --format split -o out.json
node bin/csv2json.js sample.csv -o people.json
node bin/csv2json.js people.json --reverse -o restored.csv
node bin/csv2json.js --help
npm test
```

Use `--format array` (default), `object` (keyed), or `split`. Repeat `--text` to preserve columns. Browser column renaming is interactive. Output paths can overwrite existing files, so choose new destinations.

## Limits

- JSON input must be a nonempty array of flat objects with unique property names. Use quoted strings for IDs and high-precision decimals. Specify a delimiter for reverse conversion or use the comma default.
- CSV cannot distinguish missing properties, nulls and empty strings on export. Quoted CSV fields can still be interpreted as formulas by spreadsheet software. Import untrusted data as text.
- Conversion happens in memory. Browser uploads are limited to 50 MB. Inputs of 100,000 characters or more convert in a background worker. Filtering and exporting large datasets can still take time. The preview is abbreviated, downloads are complete.

## Tests

Run `npm test` for the parser and CLI. Build the standalone HTML with `python3 bundle.py`. CI uses Playwright Core for offline worker and download tests, then runs Chrome at 390 and 1440 pixels and saves screenshots.

MIT
