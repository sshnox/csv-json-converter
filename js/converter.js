'use strict';
function installConverter(root) {
  function detectDelimiter(text) {
    const counts = new Map([',',';','\t','|'].map(c => [c,0]));
    let quoted = false;
    // Skip leading empty lines without stripping tab delimiters.
    for (const c of text.replace(/^[\r\n]+/, '')) {
      if (c === '"') quoted = !quoted;
      if (quoted) continue;
      if (c === '\r' || c === '\n') break;
      if (counts.has(c)) counts.set(c, counts.get(c)+1);
    }
    return [...counts].sort((a,b)=>b[1]-a[1])[0][0];
  }

  // Consume one logical record at a time, retaining embedded line endings.
  function* rows(text, delimiter) {
    let fields = [], value = '', quoted = false, closed = false, row = 1;
    for (let i=0; i<=text.length; i++) {
      const c = text[i];
      if (quoted) {
        if (c === undefined) throw Error('Row '+row+': unclosed quote');
        if (c !== '"') value += c;
        else if (text[i+1] === '"') { value += '"'; i++; }
        else { quoted = false; closed = true; }
      } else if (c === delimiter || c === '\n' || c === '\r' || c === undefined) {
        if (c === delimiter) fields.push(value);
        else {
          if (fields.length || value || closed) {
            fields.push(value);
            yield fields;
            row++;
          }
          fields = [];
          if (c === '\r' && text[i+1] === '\n') i++;
        }
        value = '';
        closed = false;
      } else if (closed || (c === '"' && value)) {
        throw Error('Row '+row+': unexpected character near quote');
      } else if (c === '"') quoted = true;
      else value += c;
    }
  }

  function cast(raw, opts, type) {
    if (type === 'text') return raw;
    if (raw === '' && opts.nullEmpty) return null;
    if (!opts.autoTypes && !type) return raw;
    if (/^(true|false)$/i.test(raw)) return raw.toLowerCase() === 'true';
    // Require a round trip before automatically treating a token as numeric.
    const n = Number(raw);
    if (String(n) === raw && Number.isFinite(n) &&
        (!Number.isInteger(n) || Number.isSafeInteger(n))) return n;
    return raw;
  }

  function convert(text, options={}) {
    const opts = {header:true, autoTypes:true, nullEmpty:true, format:'array', indent:2, ...options};
    text = text.replace(/^\uFEFF/,'');
    if (!text.trim()) throw Error('CSV input is empty.');
    const reverse = opts.reverse;
    let d = opts.delimiter ?? 'auto';
    if (d === 'auto') d = reverse ? ',' : detectDelimiter(text);
    if (d === '\\t') d = '\t';
    if (d.length !== 1 || /["\r\n]/.test(d)) throw Error('Choose a single delimiter.');
    if (reverse) return toCSV(text,d);
    if (!['array','object','split'].includes(opts.format)) throw Error('Unknown output format');
    const records = [], keyed = Object.create(null);
    let headers, original, row = 0;
    for (const fields of rows(text,d)) {
      row++;
      if (!headers) {
        const used = new Set();
        headers = fields.map((v,i)=>{
          const base = (opts.header && v.trim()) || 'col_'+i;
          let name = base, k = 0;
          while (used.has(name)) name = base+'_'+(++k);
          used.add(name);
          return name;
        });
        original = headers;
        headers = original.map((name,i)=>opts.names?.[i]?.trim() || name);
        if (new Set(headers).size !== headers.length) throw Error('Column names must be unique');
        if (opts.header) continue;
      }
      if (fields.length !== headers.length)
        throw Error('Row '+row+': expected '+headers.length+' columns, found '+fields.length);
      const record = Object.create(null);
      headers.forEach((name,i)=> {
        record[name] = cast(fields[i], opts, opts.textColumns?.includes(original[i]) ? 'text' : null);
      });
      if (opts.format === 'object') {
        const key = record[headers[0]];
        if (!fields[0].trim()) throw Error('Row '+row+': empty key');
        if (key in keyed) throw Error('Row '+row+': duplicate key '+key);
        keyed[key] = record;
      }
      records.push(record);
    }
    for (const name of opts.textColumns || [])
      if (!original.includes(name)) throw Error('Unknown text column: '+name);
    const output = opts.format === 'object' ? keyed : opts.format === 'split'
      ? {columns:headers, rows:records.map(r=>headers.map(h=>r[h]))} : records;
    return {json:JSON.stringify(output,null,opts.indent === 'tab' ? '\t' : Number(opts.indent)),
      records,headers,original,rows:records.length,cols:headers.length,delimiter:d};
  }

  function toCSV(text,d) {
    const records = JSON.parse(text.replace(/^\uFEFF/,''), (key,v,context)=>{
      if (typeof v === 'number' && (!Number.isFinite(v) ||
          (Number.isInteger(v) && !Number.isSafeInteger(v)))) {
        if (context?.source) return context.source;
        throw Error('Quote large numeric IDs in JSON before exporting');
      }
      return v;
    });
    if (!Array.isArray(records) || !records.length) throw Error('Use a nonempty JSON array of flat objects.');
    const names = new Set();
    records.forEach((r,i)=>{
      if (!r || typeof r !== 'object' || Array.isArray(r)) throw Error('Row '+(i+1)+': expected an object');
      for (const [k,v] of Object.entries(r)) {
        if (v !== null && typeof v === 'object') throw Error('Row '+(i+1)+': nested value in '+k);
        names.add(k);
      }
    });
    if (!names.size) throw Error('No columns found');
    const headers = [...names];
    function quote(value) {
      const s = String(value ?? '');
      return !s || s.includes(d) || /["\n\r]/.test(s) ? '"'+s.replace(/"/g,'""')+'"' : s;
    }
    const lines = [headers.map(quote).join(d)];
    for (const r of records) lines.push(headers.map(h=>quote(Object.prototype.hasOwnProperty.call(r,h) ? r[h] : null)).join(d));
    return {json:lines.join('\r\n'),records,headers,rows:records.length,cols:headers.length,delimiter:d};
  }
  const api = {convert,detectDelimiter,parseLine:(line,d=',')=>rows(line,d).next().value || ['']};
  if (typeof module !== 'undefined') module.exports = api;
  else root.CsvConverter = api;
}
installConverter(globalThis);
