/* logika.js — perhitungan murni: tanggal, rupiah, agregat, rekap. Tidak menyentuh jaringan atau tampilan. */
var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
var _wib = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
var W = {
  kini: function (ms) { var o = {}; _wib.formatToParts(ms == null ? new Date() : new Date(ms)).forEach(function (p) { o[p.type] = p.value; }); return o.year + '-' + o.month + '-' + o.day + 'T' + o.hour + ':' + o.minute + ':' + o.second; },
  hari: function () { return W.kini().slice(0, 10); },
  jam: function () { return W.kini().slice(11, 16); },
  d: function (t) { return new Date(t + 'T00:00:00Z'); },
  tambah: function (t, n) { var d = W.d(t); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); },
  senin: function (t) { return W.tambah(t, -((W.d(t).getUTCDay() + 6) % 7)); },
  hariKe: function (t) { return W.d(t).getUTCDay(); },
  jmlHari: function (bln) { var p = bln.split('-'); return new Date(Date.UTC(+p[0], +p[1], 0)).getUTCDate(); },
  tgl: function (t) { return +t.slice(8) + ' ' + BULAN[+t.slice(5, 7) - 1].slice(0, 3) + ' ' + t.slice(0, 4); },
  tglPendek: function (t) { return +t.slice(8) + ' ' + BULAN[+t.slice(5, 7) - 1].slice(0, 3); },
  tglPanjang: function (t) { return HARI[W.hariKe(t)] + ', ' + (+t.slice(8)) + ' ' + BULAN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4); },
  relatif: function (t) { var h = W.hari(); return t === h ? 'Hari ini' : t === W.tambah(h, -1) ? 'Kemarin' : W.tgl(t); }
};
function ribu(n) { return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
function rp(n) { return 'Rp\u00a0' + ribu(n); }
function rpb(n) { return (n < 0 ? '−' : '') + rp(Math.abs(n)); }                 // boleh minus
function singkat(n) {
  if (n < 0) return '−' + singkat(-n);
  if (n >= 1e9) return (n / 1e9).toFixed(1).replace('.', ',').replace(',0', '') + 'M';
  if (n >= 1e6) return (n / 1e6).toFixed(n < 1e7 ? 2 : 1).replace(/\.?0+$/, '').replace('.', ',') + 'jt';
  return n >= 1000 ? Math.round(n / 1000) + 'rb' : String(n);
}
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

/* Agregat per hari dihitung sekali setiap data berubah, lalu dipakai semua halaman */
function agregat(jual, biaya) {
  var a = { hari: {}, minTahun: +W.hari().slice(0, 4) };
  var hari = function (tgl) { var y = +tgl.slice(0, 4); if (y < a.minTahun) a.minTahun = y; return a.hari[tgl] || (a.hari[tgl] = { q: 0, t: 0, n: 0, k: 0 }); };
  jual.forEach(function (j) { if (!j.aktif) return; var o = hari(j.tgl); o.q += j.qty; o.t += j.total; o.n++; });
  (biaya || []).forEach(function (b) { if (b.aktif) hari(b.tgl).k += b.nominal; });
  return a;
}
/* q = porsi, t = penghasilan, k = pengeluaran, b = hasil bersih */
function jumlahHari(a, dari, n) { var s = { q: 0, t: 0, n: 0, k: 0 }; for (var i = 0; i < n; i++) { var o = a.hari[W.tambah(dari, i)]; if (o) { s.q += o.q; s.t += o.t; s.n += o.n; s.k += o.k; } } s.b = s.t - s.k; return s; }
/* Minggu = Senin–Minggu utuh. Minggu yang melewati dua bulan masuk ke bulan tempat hari Kamisnya,
   sehingga setiap penjualan dihitung tepat satu kali dan sama dengan kartu "Minggu Ini". */
function rekapMinggu(a, bln) {
  var out = [], s = W.senin(bln + '-01'), kini = W.hari();
  if (W.tambah(s, 3).slice(0, 7) < bln) s = W.tambah(s, 7);
  for (var i = 1; W.tambah(s, 3).slice(0, 7) === bln; i++, s = W.tambah(s, 7)) {
    if (s > kini) break;
    var r = jumlahHari(a, s, 7); r.nama = 'Minggu ' + i; r.pendek = 'Mg ' + i; r.ket = W.tglPendek(s) + ' – ' + W.tglPendek(W.tambah(s, 6)); out.push(r);
  }
  return out;
}
function bulanMinggu(tgl) { return W.tambah(W.senin(tgl), 3).slice(0, 7); }
function rekapBulan(a, th) {
  var out = [], kini = W.hari().slice(0, 7);
  for (var m = 1; m <= 12; m++) {
    var b = th + '-' + ('0' + m).slice(-2); if (b > kini) break;
    var r = jumlahHari(a, b + '-01', W.jmlHari(b)); r.nama = BULAN[m - 1]; r.pendek = BULAN[m - 1].slice(0, 3); r.ket = ''; out.push(r);
  }
  return out;
}
