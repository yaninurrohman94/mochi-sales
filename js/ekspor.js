/* ekspor.js — membuat berkas .xlsx dan .pdf langsung di perangkat, tanpa pustaka luar dan tanpa server. */
var Ekspor = {
  unduh: function (nama, tipe, isi) {
    var u = URL.createObjectURL(new Blob([isi], { type: tipe })), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  },
  /* ---------- ZIP tanpa kompresi (cukup untuk .xlsx) */
  _crc: function (b) { if (!this._t) { this._t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; this._t[n] = c >>> 0; } } var r = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) r = this._t[(r ^ b[i]) & 255] ^ (r >>> 8); return (r ^ 0xFFFFFFFF) >>> 0; },
  _zip: function (berkas) {
    var enc = new TextEncoder(), bagian = [], pusat = [], pos = 0, self = this;
    var le = function (a) { var o = []; a.forEach(function (x) { for (var i = 0; i < x[1]; i++) o.push((x[0] >>> (8 * i)) & 255); }); return new Uint8Array(o); };
    Object.keys(berkas).forEach(function (n) {
      var nm = enc.encode(n), d = enc.encode(berkas[n]), u = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x5C21, 2], [self._crc(d), 4], [d.length, 4], [d.length, 4], [nm.length, 2], [0, 2]];
      bagian.push(le([[0x04034b50, 4]].concat(u)), nm, d);
      pusat.push(le([[0x02014b50, 4], [20, 2]].concat(u, [[0, 2], [0, 2], [0, 2], [0, 4], [pos, 4]])), nm); pos += 30 + nm.length + d.length;
    });
    var pj = pusat.reduce(function (s, x) { return s + x.length; }, 0), n = Object.keys(berkas).length;
    var semua = bagian.concat(pusat, [le([[0x06054b50, 4], [0, 2], [0, 2], [n, 2], [n, 2], [pj, 4], [pos, 4], [0, 2]])]), out = new Uint8Array(semua.reduce(function (s, x) { return s + x.length; }, 0)), p = 0;
    semua.forEach(function (x) { out.set(x, p); p += x.length; }); return out;
  },
  xlsx: function (r) {
    var X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', no = 0, baris = [], ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    var tambah = function (sel, gaya) { no++; baris.push('<row r="' + no + '">' + sel.map(function (v, i) { var ref = 'ABCDEF'[i] + no; if (i === 5 && typeof v === 'number') return '<c r="' + ref + '" s="3"><f>D' + no + '-E' + no + '</f><v>' + v + '</v></c>'; return typeof v === 'number' ? '<c r="' + ref + '" s="' + (gaya === 2 ? 4 : 3) + '"><v>' + v + '</v></c>' : '<c r="' + ref + '" t="inlineStr" s="' + (gaya || 0) + '"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>'; }).join('') + '</row>'); };
    tambah([r.usaha], 1); tambah([r.judul]); tambah([]); tambah(['Periode', 'Tanggal', 'Total Porsi', 'Penghasilan (Rp)', 'Pengeluaran (Rp)', 'Hasil Bersih (Rp)'], 2);
    r.baris.forEach(function (b) { tambah([b.nama, b.ket, b.q, b.t, b.k, b.b]); });
    var a = 5, z = no; no++; baris.push('<row r="' + no + '"><c r="A' + no + '" t="inlineStr" s="2"><is><t>Total</t></is></c><c r="B' + no + '" s="2"/>' + [['C', 'q'], ['D', 't'], ['E', 'k'], ['F', 'b']].map(function (x) { return '<c r="' + x[0] + no + '" s="4"><f>SUM(' + x[0] + a + ':' + x[0] + z + ')</f><v>' + r.total[x[1]] + '</v></c>'; }).join('') + '</row>');
    return this._zip({
      '[Content_Types].xml': X + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
      '_rels/.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml': X + '<workbook xmlns="' + ns + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Rekap" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels': X + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'xl/styles.xml': X + '<styleSheet xmlns="' + ns + '"><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="16"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF5C542"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="3" applyNumberFormat="1"/><xf numFmtId="3" fontId="2" fillId="2" applyNumberFormat="1" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
      'xl/worksheets/sheet1.xml': X + '<worksheet xmlns="' + ns + '"><cols><col min="1" max="1" width="18" customWidth="1"/><col min="2" max="2" width="20" customWidth="1"/><col min="3" max="3" width="14" customWidth="1"/><col min="4" max="6" width="20" customWidth="1"/></cols><sheetData>' + baris.join('') + '</sheetData></worksheet>'
    });
  },
  /* ---------- PDF A4 satu halaman (maks. 12 baris, selalu muat) */
  pdf: function (r) {
    var o = [], y = 780, L = 50, R = 545;
    var aman = function (s) { return String(s).replace(/\u00a0/g, ' ').replace(/[–—−]/g, '-').replace(/[^\x20-\x7e\xa1-\xff]/g, '?').replace(/([\\()])/g, '\\$1'); };
    var lebar = function (s, uk) { var w = 0; String(s).split('').forEach(function (c) { w += /[ .,]/.test(c) ? 278 : c === 'R' ? 722 : c === 'j' || c === 't' ? 250 : c === 'r' || c === '-' ? 333 : 556; }); return w * uk / 1000; };
    var teks = function (s, x, yy, uk, tebal, warna) { o.push((warna || '0.12 0.10 0.09') + ' rg BT /F' + (tebal ? 2 : 1) + ' ' + uk + ' Tf ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + aman(s) + ') Tj ET'); };
    var kanan = function (s, x, yy, uk, tebal) { s = String(s).replace(/\u00a0/g, ' ').replace('−', '-'); teks(s, x - lebar(s, uk), yy, uk, tebal); };
    var kotak = function (x, yy, w, h, warna, garis) { o.push(warna + ' rg 0.12 0.10 0.09 RG 0.8 w ' + [x, yy, w, h].map(function (n) { return n.toFixed(1); }).join(' ') + ' re ' + (garis ? 'B' : 'f')); };
    teks(r.usaha, L, y, 20, true); teks(r.judul, L, y - 20, 11, false, '0.42 0.38 0.35'); teks('Dicetak ' + W.tglPanjang(W.hari()), L, y - 35, 9, false, '0.42 0.38 0.35'); y -= 70;
    kotak(L, y - 8, R - L, 24, '0.96 0.77 0.26', true); teks('Periode', L + 10, y, 10, true); teks('Tanggal', 128, y, 10, true); kanan('Porsi', 262, y, 10, true); kanan('Penghasilan', 357, y, 10, true); kanan('Pengeluaran', 446, y, 10, true); kanan('Hasil Bersih', R - 8, y, 10, true); y -= 24;
    var maks = r.baris.reduce(function (m, b) { return Math.max(m, b.t, b.k); }, 0), best = r.baris.reduce(function (m, b) { return Math.max(m, b.b); }, 0);
    r.baris.forEach(function (b) {
      var top = best > 0 && b.b === best; if (top) kotak(L, y - 7, R - L, 21, '1 0.85 0.90');
      teks(b.nama, L + 10, y, 10, top); teks(b.ket, 128, y, 10); kanan(ribu(b.q), 262, y, 10, top); kanan(rp(b.t), 357, y, 10, top); kanan(rp(b.k), 446, y, 10, top); kanan(rpb(b.b), R - 8, y, 10, top); y -= 21;
    });
    o.push('0.12 0.10 0.09 RG 1 w ' + L + ' ' + (y + 12) + ' m ' + R + ' ' + (y + 12) + ' l S'); y -= 4;
    teks('Total', L + 10, y, 10, true); kanan(ribu(r.total.q), 262, y, 10, true); kanan(rp(r.total.t), 357, y, 10, true); kanan(rp(r.total.k), 446, y, 10, true); kanan(rpb(r.total.b), R - 8, y, 10, true); y -= 45;
    teks('Penghasilan dan pengeluaran', L, y, 13, true); kotak(R - 160, y, 8, 8, '0.58 0.83 0.95', true); teks('Penghasilan', R - 148, y, 9); kotak(R - 78, y, 8, 8, '0.99 0.66 0.79', true); teks('Pengeluaran', R - 66, y, 9);
    var dasar = y - 190, lb = (R - L) / Math.max(r.baris.length, 4), bw = Math.min(30, lb * 0.4);
    r.baris.forEach(function (b, i) {
      var h = maks ? b.t / maks * 145 : 0, hk = maks ? b.k / maks * 145 : 0, cx = L + lb * (i + 0.5), v = singkat(b.t); if (h) kotak(cx - bw, dasar, bw, h, '0.58 0.83 0.95', true); if (hk) kotak(cx, dasar, bw, hk, '0.99 0.66 0.79', true);
      teks(v, cx - bw / 2 - lebar(v, 7) / 2, dasar + h + 5, 7); teks(b.pendek, cx - lebar(b.pendek, 9) / 2, dasar - 14, 9);
    });
    o.push('0.12 0.10 0.09 RG 1 w ' + L + ' ' + dasar + ' m ' + R + ' ' + dasar + ' l S');
    var isi = o.join('\n'), obj = ['<</Type/Catalog/Pages 2 0 R>>', '<</Type/Pages/Kids[3 0 R]/Count 1>>', '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R/F2 6 0 R>>>>>>', '<</Length ' + isi.length + '>>stream\n' + isi + '\nendstream',
      '<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>', '<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>'];
    var p = '%PDF-1.4\n', off = []; obj.forEach(function (x, i) { off.push(p.length); p += (i + 1) + ' 0 obj' + x + '\nendobj\n'; });
    var xr = p.length; p += 'xref\n0 7\n0000000000 65535 f \n' + off.map(function (n) { return ('000000000' + n).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer<</Size 7/Root 1 0 R>>\nstartxref\n' + xr + '\n%%EOF';
    var b = new Uint8Array(p.length); for (var i = 0; i < p.length; i++) b[i] = p.charCodeAt(i) & 255; return b;
  }
};
