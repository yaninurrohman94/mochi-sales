/* halaman.js — setiap halaman: html() digambar sekali saat dibuka, segar() mengisi bagian data (dipanggil lagi bila data berubah,
   tanpa menyentuh isian yang sedang diketik). */
var $ = function (s, r) { return (r || document).querySelector(s); };
function isi(id, h) { var e = document.getElementById(id); if (e && e._h !== h) { e._h = h; e.innerHTML = h; } }
var HST = { grafik: 'minggu', filter: 'hari', cari: '', hal: 1, rekap: 'minggu', bulan: '', tahun: '', pfilter: 'semua', pcari: '', jual: null, keluar: null, jenis: 'jual' };
var KATEGORI = ['Bahan Baku', 'Kemasan', 'Gas & Listrik', 'Transportasi', 'Gaji', 'Lainnya'];
/* pengalih Penjualan | Pengeluaran */
function alih(aksi, kini, a, b) { return '<div class="segmen alih">' + [[a, 'Penjualan'], [b, 'Pengeluaran']].map(function (x) { return '<button type="button" data-aksi="' + aksi + '" data-v="' + x[0] + '" class="' + (kini === x[0] ? 'on' : '') + '" aria-pressed="' + (kini === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
function bersih(n) { return '<b class="' + (n < 0 ? 'rugi' : '') + '">' + rpb(n) + '</b>'; }
function tigaAngka(s) { return '<div class="tiga"><div><span class="lbl">Penghasilan</span><b>' + rp(s.t) + '</b></div><div><span class="lbl">Pengeluaran</span><b>' + rp(s.k) + '</b></div><div class="hsl"><span class="lbl">Hasil Bersih</span>' + bersih(s.b) + '</div></div>'; }
var LEGENDA = '<div class="legenda"><span><i class="biru"></i>Penghasilan</span><span><i class="pink"></i>Pengeluaran</span></div>';

function kosong(judul, teks, tombol) { return '<div class="kosong"><svg class="maskot" aria-hidden="true"><use href="#i-mochi"/></svg><h3>' + judul + '</h3><p>' + teks + '</p>' + (tombol || '') + '</div>'; }
function chip(aksi, nilai, label, on, warna) { return '<button type="button" class="chip' + (on ? ' on ' + (warna || '') : '') + '" data-aksi="' + aksi + '" data-v="' + nilai + '" aria-pressed="' + !!on + '">' + label + '</button>'; }
function baruJual(j) { return j.aktif && j.dibuat && j.dibuat > W.kini(Date.now() - 3600e3); }
function lencana(j) { return !j.aktif ? '<span class="lcn batal">Dibatalkan</span>' : baruJual(j) ? '<span class="lcn baru">Baru</span>' : '<span class="lcn aktif">Aktif</span>'; }
function daftarTerbaru() {
  var a = Data.jual.filter(function (j) { return j.aktif; }).slice(0, 5);
  if (!a.length) return '<p class="redup">Belum ada transaksi.</p>';
  return '<ul class="terbaru">' + a.map(function (j) { return '<li><div><b>' + esc(j.nama) + '</b><small>' + ribu(j.qty) + ' porsi • ' + W.relatif(j.tgl) + (j.tgl === W.hari() ? ', ' + j.waktu : '') + '</small></div><strong>' + rp(j.total) + '</strong></li>'; }).join('') + '</ul>';
}
function banding(kini, lalu, ket) {
  if (!lalu) return ''; var p = Math.round((kini - lalu) / lalu * 100);
  return '<span class="lcn ' + (p >= 0 ? 'aktif' : 'batal') + '">' + (p >= 0 ? '+' : '−') + Math.abs(p) + '% ' + ket + '</span>';
}
function batang(data, sorot, opsi) {
  opsi = opsi || {}; var maks = data.reduce(function (m, b) { return Math.max(m, b.t, b.k); }, 0), tinggi = function (n) { return '<i style="height:' + (n ? Math.max(n / maks * 100, 2) : 0).toFixed(1) + '%"></i>'; };
  return '<div class="gulirx"><div class="grafik' + (opsi.rapat ? ' rapat' : '') + '" role="img" aria-label="' + esc(data.map(function (b) { return (b.label || b.nama) + ' ' + 'penghasilan ' + ribu(b.t) + ', pengeluaran ' + ribu(b.k) + ' rupiah'; }).join('; ')) + '">' + data.map(function (b, i) {
    var on = sorot(b, i);
    return '<div class="btg' + (on ? ' on' : '') + '" title="' + esc((b.label || b.nama) + ': ' + 'penghasilan ' + rp(b.t) + ', pengeluaran ' + rp(b.k) + ', bersih ' + rpb(b.b)) + '"><span class="nl">' + (b.t && (!opsi.rapat || on) ? singkat(b.t) : '') + '</span><div class="psg">' + tinggi(b.t) + tinggi(b.k) + '</div><span class="lb">' + b.pendek + '</span></div>';
  }).join('') + '</div></div>';
}

var Halaman = {};

/* ================= Ringkasan */
Halaman.ringkasan = {
  judul: 'Ringkasan',
  html: function () {
    return '<header class="kepala"><div><h1>Ringkasan</h1><p id="rgTgl"></p></div><a class="btn utama sembunyi-hp" href="#/jual">' + ik('shopping-cart') + 'Catat Penjualan</a></header>' +
      '<section class="kartu3" id="rgKartu" aria-label="Ringkasan pendapatan"></section>' +
      '<section class="kartu" aria-label="Hasil bersih dan grafik"><div class="kartu-h"><div><h2>Hasil Bersih</h2><p id="gfKet"></p></div><div class="chips" id="gfChip"></div></div><div id="gfTiga"></div><div id="gfIsi"></div></section>' +
      '<section class="kartu hanya-sempit"><div class="kartu-h"><h2>Transaksi Terbaru</h2><a class="taut" href="#/riwayat">Lihat semua</a></div><div id="rgBaru"></div></section>';
  },
  segar: function () {
    var a = Data.agg, h = W.hari(), hi = jumlahHari(a, h, 1), kmr = jumlahHari(a, W.tambah(h, -1), 1), mg = jumlahHari(a, W.senin(h), 7), b = h.slice(0, 7), bl = jumlahHari(a, b + '-01', W.jmlHari(b)), tg = +Data.set.TARGET_BULANAN || 0;
    isi('rgTgl', W.tglPanjang(h));
    var k = function (ikon, warna, judul, s, ket) { var nilai = s.t; ket += '<div>Bersih ' + bersih(s.b) + '</div>'; return '<div class="kartu angka"><span class="bulat ' + warna + '">' + ik(ikon) + '</span><div><span class="lbl">' + judul + '</span><strong class="besar">' + rp(nilai) + '</strong><div class="ket">' + ket + '</div></div></div>'; };
    var persen = tg ? Math.round(bl.t / tg * 100) : 0;
    isi('rgKartu', k('banknote', 'kuning', 'Penjualan Hari Ini', hi, banding(hi.t, kmr.t, 'dari kemarin') || ribu(hi.q) + ' porsi terjual') + k('trending-up', 'pink', 'Penghasilan Minggu Ini', mg, ribu(mg.q) + ' porsi terjual') +
      k('wallet', 'biru', 'Penghasilan Bulan Ini', bl, tg ? 'Target ' + persen + '% tercapai<span class="maju"><i style="width:' + Math.min(100, persen) + '%"></i></span>' : ribu(bl.q) + ' porsi terjual'));
    isi('gfChip', [['hari', 'Hari Ini'], ['minggu', 'Minggu Ini'], ['bulan', 'Bulan Ini']].map(function (x) { return chip('grafik', x[0], x[1], HST.grafik === x[0], 'biru'); }).join(''));
    var data = [], ket, sorot;
    if (HST.grafik === 'hari') {
      var jam = {}, min = 8, maks = 20; Data.jual.forEach(function (j) { if (j.aktif && j.tgl === h) { var x = parseInt(j.waktu, 10) || 0; x -= x % 2; min = Math.min(min, x); maks = Math.max(maks, x); (jam[x] = jam[x] || { t: 0, k: 0 }); jam[x].t += j.total; } });
      Data.biaya.forEach(function (j) { if (j.aktif && j.tgl === h) { var x = parseInt(j.waktu, 10) || 0; x -= x % 2; min = Math.min(min, x); maks = Math.max(maks, x); (jam[x] = jam[x] || { t: 0, k: 0 }).k += j.nominal; } });
      for (var i = min; i <= maks; i += 2) { var o = jam[i] || { t: 0, k: 0 }; data.push({ t: o.t, k: o.k, b: o.t - o.k, jam: i, pendek: ('0' + i).slice(-2), label: 'Pukul ' + i + '–' + (i + 2) }); }
      var kini = parseInt(W.jam(), 10); ket = 'Per 2 jam, ' + W.tgl(h); sorot = function (d) { return kini >= d.jam && kini < d.jam + 2; };
    } else {
      var awal = HST.grafik === 'minggu' ? W.senin(h) : b + '-01', n = HST.grafik === 'minggu' ? 7 : W.jmlHari(b);
      for (var d = 0; d < n; d++) { var t = W.tambah(awal, d), s = jumlahHari(a, t, 1); data.push({ t: s.t, k: s.k, b: s.b, tgl: t, label: W.tglPanjang(t), pendek: n === 7 ? (t === h ? 'Hari ini' : HARI[W.hariKe(t)].slice(0, 3)) : (d === 0 || (d + 1) % 5 === 0 ? d + 1 : '') }); }
      ket = n === 7 ? W.tglPendek(awal) + ' – ' + W.tglPendek(W.tambah(awal, 6)) : BULAN[+b.slice(5) - 1] + ' ' + b.slice(0, 4); sorot = function (x) { return x.tgl === h; };
    }
    var total = { hari: hi, minggu: mg, bulan: bl }[HST.grafik], ada = total.t || total.k;
    isi('gfTiga', ada ? tigaAngka(total) : '');
    isi('gfKet', ket);
    isi('gfIsi', ada ? batang(data, sorot, { rapat: data.length > 14 }) + LEGENDA : kosong('Belum ada catatan ' + { hari: 'hari ini', minggu: 'minggu ini', bulan: 'bulan ini' }[HST.grafik], 'Catat penjualan pertama, grafiknya langsung muncul di sini.', '<a class="btn utama" href="#/jual">Catat Penjualan</a>'));
    isi('rgBaru', daftarTerbaru());
  }
};

/* ================= Penjualan baru */
function jualAwal() { return { pid: '', qty: 1, tgl: W.hari(), catatan: '' }; }
Halaman.jual = {
  judul: 'Penjualan Baru',
  html: function () {
    HST.jual = HST.jual || jualAwal(); var j = HST.jual;
    return '<div class="tumpuk-form">' + alih('catat', 'jual', 'jual', 'keluar') + '<form class="kartu sempit" id="fJual" novalidate><h1>Penjualan Baru</h1><p class="redup">Catat transaksi penjualan mochi dengan cepat.</p>' +
      '<fieldset class="medan"><legend>Pilih Varian Mochi</legend><div id="jlProduk"></div><p class="galat" id="gProduk" role="alert"></p></fieldset>' +
      '<div class="medan"><label for="jlQty">Jumlah (Porsi)</label><div class="langkah"><button type="button" class="bulat-btn" data-aksi="qty" data-v="-1" aria-label="Kurangi">' + ik('minus') + '</button><input id="jlQty" inputmode="numeric" autocomplete="off" value="' + esc(j.qty) + '" maxlength="6"><button type="button" class="bulat-btn kuning" data-aksi="qty" data-v="1" aria-label="Tambah">' + ik('plus') + '</button></div><p class="galat" id="gQty" role="alert"></p></div>' +
      '<div class="total" id="jlTotal" aria-live="polite"></div>' +
      '<div class="medan"><label for="jlTgl">Tanggal Transaksi</label><input type="date" id="jlTgl" value="' + j.tgl + '" max="' + W.hari() + '"><p class="galat" id="gTgl" role="alert"></p></div>' +
      '<div class="medan"><label for="jlCat">Catatan <span class="redup">(opsional)</span></label><textarea id="jlCat" rows="2" maxlength="300" placeholder="Contoh: Pesanan atas nama Ibu Sari">' + esc(j.catatan) + '</textarea></div>' +
      '<button class="btn utama lebar" type="submit">' + ik('circle-check') + 'Simpan</button><button class="btn lebar" type="button" data-aksi="simpanLagi">' + ik('circle-plus') + 'Simpan &amp; catat lagi</button></form></div>';
  },
  segar: function () {
    var j = HST.jual, a = Data.produk.filter(function (p) { return p.aktif; }).sort(function (x, y) { return x.nama.localeCompare(y.nama, 'id'); });
    if (!a.some(function (p) { return p.ref === j.pid; })) j.pid = '';
    isi('jlProduk', a.length ? '<div class="varian">' + a.map(function (p) { return '<label><input type="radio" name="varian" value="' + esc(p.ref) + '"' + (p.ref === j.pid ? ' checked' : '') + '><span><b>' + esc(p.nama) + '</b><small>' + rp(p.harga) + '</small></span></label>'; }).join('') + '</div>' :
      kosong('Belum ada produk aktif', 'Tambahkan rasa mochi dan harganya dulu.', '<button type="button" class="btn utama" data-aksi="tambahProduk">Tambah Produk</button>'));
    this.total();
  },
  total: function () { var j = HST.jual, p = Data.produkUntuk(j.pid), q = +j.qty || 0; isi('jlTotal', '<div><span>Total Pembayaran</span><small>' + (p ? ribu(q) + ' × ' + esc(p.nama) : 'Pilih varian mochi') + '</small></div><strong>' + rp(p ? p.harga * q : 0) + '</strong>'); }
};
function cekJual(j, galat) {
  var ok = true, set = function (k, m) { galat(k, m || ''); if (m) ok = false; };
  set('Produk', Data.produkUntuk(j.pid) || j.namaLama ? '' : 'Pilih salah satu varian.');
  set('Qty', /^\d+$/.test(String(j.qty)) && +j.qty >= 1 && +j.qty <= 100000 ? '' : 'Jumlah harus bilangan bulat, minimal 1.');
  set('Tgl', !j.tgl ? 'Tanggal wajib diisi.' : j.tgl > W.hari() ? 'Tanggal tidak boleh di masa depan.' : j.tgl < '2000-01-01' ? 'Tanggal tidak valid.' : '');
  return ok;
}

/* ================= Pengeluaran baru */
function keluarAwal() { return { kategori: '', nominal: '', tgl: W.hari(), ket: '' }; }
function pilihKategori(nama, kini) { var a = KATEGORI.slice(); if (kini && a.indexOf(kini) < 0) a.push(kini); return '<div class="varian kat">' + a.map(function (k) { return '<label><input type="radio" name="' + nama + '" value="' + esc(k) + '"' + (k === kini ? ' checked' : '') + '><span><b>' + esc(k) + '</b></span></label>'; }).join('') + '</div>'; }
Halaman.keluar = {
  judul: 'Pengeluaran Baru',
  html: function () {
    HST.keluar = HST.keluar || keluarAwal(); var k = HST.keluar;
    return '<div class="tumpuk-form">' + alih('catat', 'keluar', 'jual', 'keluar') + '<form class="kartu sempit" id="fKeluar" novalidate><h1>Pengeluaran Baru</h1><p class="redup">Catat biaya usaha, supaya hasil bersihnya terlihat.</p>' +
      '<fieldset class="medan"><legend>Kategori</legend>' + pilihKategori('kategori', k.kategori) + '<p class="galat" id="kKategori" role="alert"></p></fieldset>' +
      '<div class="medan"><label for="klNominal">Nominal</label><div class="rp"><span>Rp</span><input id="klNominal" class="uang" inputmode="numeric" autocomplete="off" value="' + esc(k.nominal) + '" placeholder="50.000"></div><p class="galat" id="kNominal" role="alert"></p></div>' +
      '<div class="medan"><label for="klTgl">Tanggal</label><input type="date" id="klTgl" value="' + k.tgl + '" max="' + W.hari() + '"><p class="galat" id="kTgl" role="alert"></p></div>' +
      '<div class="medan"><label for="klKet">Keterangan <span class="redup">(opsional)</span></label><textarea id="klKet" rows="2" maxlength="300" placeholder="Contoh: Tepung ketan 5 kg">' + esc(k.ket) + '</textarea></div>' +
      '<button class="btn utama lebar" type="submit">' + ik('circle-check') + 'Simpan</button><button class="btn lebar" type="button" data-aksi="simpanKeluarLagi">' + ik('circle-plus') + 'Simpan &amp; catat lagi</button></form></div>';
  },
  segar: function () { }
};
function cekKeluar(k, galat) {
  var ok = true, set = function (n, m) { galat(n, m || ''); if (m) ok = false; }, n = +String(k.nominal).replace(/\D/g, '');
  set('Kategori', k.kategori ? '' : 'Pilih salah satu kategori.'); set('Nominal', n > 0 && n <= 1e10 ? '' : 'Isi nominal lebih dari 0.');
  set('Tgl', !k.tgl ? 'Tanggal wajib diisi.' : k.tgl > W.hari() ? 'Tanggal tidak boleh di masa depan.' : k.tgl < '2000-01-01' ? 'Tanggal tidak valid.' : '');
  return ok;
}

/* ================= Riwayat */
function saringRiwayat() {
  var h = W.hari(), f = HST.filter, c = HST.cari.trim().toLowerCase(), dari = f === 'hari' ? h : f === 'minggu' ? W.senin(h) : f === 'bulan' ? h.slice(0, 7) + '-01' : f === 'tgl' ? HST.dari || '' : '', sampai = f === 'tgl' ? HST.sampai || '9' : '9';
  return (HST.jenis === 'jual' ? Data.jual : Data.biaya).filter(function (j) { return j.tgl >= dari && j.tgl <= sampai && (!c || (HST.jenis === 'jual' ? j.nama + ' ' + j.id + ' ' + j.catatan : j.kategori + ' ' + j.id + ' ' + j.ket).toLowerCase().indexOf(c) > -1); });
}
Halaman.riwayat = {
  judul: 'Riwayat',
  html: function () {
    return '<header class="kepala"><h1>Riwayat</h1><label class="cari">' + ik('search') + '<input type="search" id="rwCari" placeholder="Cari catatan…" aria-label="Cari catatan" value="' + esc(HST.cari) + '"></label></header><div id="rwJenis"></div><div class="chips" id="rwChip"></div>' +
      '<div class="rentang" id="rwRentang" hidden><label>Dari <input type="date" id="rwDari" value="' + (HST.dari || '') + '"></label><label>Sampai <input type="date" id="rwSampai" value="' + (HST.sampai || '') + '"></label></div>' +
      '<div class="kartu strip" id="rwTotal"></div><div id="rwIsi"></div><nav class="hal" id="rwHal" aria-label="Halaman riwayat"></nav>';
  },
  segar: function () {
    var a = saringRiwayat(), per = 10, n = Math.max(1, Math.ceil(a.length / per)), s = { q: 0, t: 0, n: 0 }, jl = HST.jenis === 'jual'; HST.hal = Math.min(HST.hal, n);
    a.forEach(function (j) { if (j.aktif) { s.n++; s.q += j.qty || 0; s.t += jl ? j.total : j.nominal; } });
    isi('rwJenis', alih('jenis', HST.jenis, 'jual', 'keluar'));
    isi('rwChip', [['hari', 'Hari Ini'], ['minggu', 'Minggu Ini'], ['bulan', 'Bulan Ini'], ['semua', 'Semua'], ['tgl', 'Pilih Tanggal']].map(function (x) { return chip('filter', x[0], x[1], HST.filter === x[0]); }).join(''));
    $('#rwRentang').hidden = HST.filter !== 'tgl';
    isi('rwTotal', '<div><span class="lbl">Total ' + (jl ? 'penghasilan' : 'pengeluaran') + '</span><b>' + rp(s.t) + '</b></div><span class="lcn ' + (jl ? 'biru' : 'pink') + '">' + (jl ? ribu(s.q) + ' porsi terjual' : ribu(s.n) + ' catatan') + '</span>');
    var hl = a.slice((HST.hal - 1) * per, HST.hal * per);
    var akhir = jl ? 'Jual' : 'Keluar', tb = function (j) { var nm = jl ? j.nama : j.kategori; return '<button type="button" class="bulat-btn" data-aksi="edit' + akhir + '" data-v="' + esc(j.ref) + '" aria-label="Ubah ' + esc(nm) + '">' + ik('pencil') + '</button>' + (j.aktif ? '<button type="button" class="bulat-btn merah" data-aksi="batal' + akhir + '" data-v="' + esc(j.ref) + '" aria-label="Batalkan ' + esc(nm) + '">' + ik('circle-x') + '</button>' : '<button type="button" class="bulat-btn" data-aksi="pulih' + akhir + '" data-v="' + esc(j.ref) + '" aria-label="Pulihkan ' + esc(nm) + '">' + ik('rotate-ccw') + '</button>'); };
    isi('rwIsi', !hl.length ? '<div class="kartu">' + kosong(HST.cari ? 'Tidak ditemukan' : 'Tidak ada ' + (jl ? 'penjualan' : 'pengeluaran') + ' di periode ini', HST.cari ? 'Coba kata kunci atau periode lain.' : 'Pilih periode lain atau buat catatan baru.', '<a class="btn utama" href="#/' + (jl ? 'jual">Catat Penjualan' : 'keluar">Catat Pengeluaran') + '</a>') + '</div>' :
      '<div class="kartu tabel"><table class="rw"><thead><tr><th>Tanggal</th><th>Waktu</th><th>' + (jl ? 'Mochi</th><th class="ka">Jumlah</th><th class="ka">Total' : 'Kategori</th><th class="ka">Nominal') + '</th><th>Status</th><th class="ka">Aksi</th></tr></thead><tbody>' + hl.map(function (j) {
        return '<tr class="' + (j.aktif ? '' : 'coret') + '"><td class="c-tgl">' + W.tgl(j.tgl) + '</td><td class="c-jam">' + esc(j.waktu) + '</td><td class="c-nama"><b>' + esc(jl ? j.nama : j.kategori) + '</b>' + (j.catatan || j.ket ? '<small>' + esc(j.catatan || j.ket) + '</small>' : '') + '</td>' + (jl ? '<td class="ka c-qty">' + ribu(j.qty) + '<span class="hp-saja"> × ' + rp(j.harga) + '</span></td>' : '') + '<td class="ka c-total"><b>' + rp(jl ? j.total : j.nominal) + '</b></td><td class="c-status">' + lencana(j) + '</td><td class="ka c-aksi">' + tb(j) + '</td></tr>';
      }).join('') + '</tbody></table></div>');
    var tmb = function (v, l, on, mati, nm) { return '<button type="button" class="nhal' + (on ? ' on' : '') + '" data-aksi="hal" data-v="' + v + '"' + (mati ? ' disabled' : '') + (on ? ' aria-current="page"' : '') + ' aria-label="' + (nm || 'Halaman ' + v) + '">' + l + '</button>'; }, no = [], mulai = Math.max(1, Math.min(HST.hal - 1, n - 2));
    for (var i = mulai; i <= Math.min(n, mulai + 2); i++) no.push(tmb(i, i, i === HST.hal));
    isi('rwHal', a.length > per ? '<span class="redup">' + ((HST.hal - 1) * per + 1) + '–' + Math.min(a.length, HST.hal * per) + ' dari ' + ribu(a.length) + ' catatan</span><div>' + tmb(HST.hal - 1, ik('chevron-left'), 0, HST.hal === 1, 'Sebelumnya') + no.join('') + tmb(HST.hal + 1, ik('chevron-right'), 0, HST.hal === n, 'Berikutnya') + '</div>' : '');
  }
};

/* ================= Rekap */
function dataRekap() {
  var kini = bulanMinggu(W.hari()); HST.tahun = HST.tahun || (HST.rekap === 'minggu' ? kini : W.hari()).slice(0, 4); HST.bulan = HST.bulan || kini.slice(5, 7);
  var mg = HST.rekap === 'minggu', b = mg ? rekapMinggu(Data.agg, HST.tahun + '-' + HST.bulan) : rekapBulan(Data.agg, HST.tahun), t = b.reduce(function (s, x) { return { q: s.q + x.q, t: s.t + x.t, k: s.k + x.k, b: s.b + x.b }; }, { q: 0, t: 0, k: 0, b: 0 });
  return { baris: b, total: t, usaha: Data.set.NAMA_USAHA, judul: mg ? 'Rekap mingguan ' + BULAN[+HST.bulan - 1] + ' ' + HST.tahun : 'Rekap bulanan ' + HST.tahun, berkas: 'Rekap-' + (mg ? 'Mingguan-' + HST.tahun + '-' + HST.bulan : 'Bulanan-' + HST.tahun) };
}
Halaman.rekap = {
  judul: 'Rekap',
  html: function () {
    return '<header class="kepala"><div><h1>Rekap</h1><p>Penghasilan, pengeluaran, dan hasil bersih per periode</p></div><div class="alat"><div class="segmen" id="rkTab"></div><div class="pilih" id="rkPilih"></div></div></header>' +
      '<section class="kartu"><div class="kartu-h"><h2>Ringkasan Hasil</h2><span class="lcn biru" id="rkLcn"></span></div><div id="rkTabel"></div></section><section class="kartu" id="rkGrafik"></section>' +
      '<div class="unduh"><button type="button" class="btn" data-aksi="unduh" data-v="xlsx">' + ik('file-spreadsheet') + 'Unduh Excel</button><button type="button" class="btn utama" data-aksi="unduh" data-v="pdf">' + ik('file-text') + 'Unduh PDF</button></div>';
  },
  segar: function () {
    var r = dataRekap(), mg = HST.rekap === 'minggu', maks = r.baris.reduce(function (m, b) { return Math.max(m, b.b); }, 0), top = function (b) { return maks > 0 && b.b === maks; };
    isi('rkTab', [['minggu', 'Mingguan'], ['bulan', 'Bulanan']].map(function (x) { return '<button type="button" data-aksi="rekap" data-v="' + x[0] + '" class="' + (HST.rekap === x[0] ? 'on' : '') + '" aria-pressed="' + (HST.rekap === x[0]) + '">' + x[1] + '</button>'; }).join(''));
    var th = [], y0 = +bulanMinggu(W.hari()).slice(0, 4); for (var y = Math.max(y0, +W.hari().slice(0, 4)); y >= Data.agg.minTahun; y--) th.push(y);
    isi('rkPilih', (mg ? '<select id="rkBulan" aria-label="Bulan">' + BULAN.map(function (b, i) { var v = ('0' + (i + 1)).slice(-2); return '<option value="' + v + '"' + (v === HST.bulan ? ' selected' : '') + '>' + b + '</option>'; }).join('') + '</select>' : '') + '<select id="rkTahun" aria-label="Tahun">' + th.map(function (y) { return '<option' + (String(y) === HST.tahun ? ' selected' : '') + '>' + y + '</option>'; }).join('') + '</select>');
    isi('rkLcn', mg ? BULAN[+HST.bulan - 1] + ' ' + HST.tahun : HST.tahun);
    var ada = r.total.q > 0 || r.total.k > 0;
    isi('rkTabel', ada ? tigaAngka(r.total) + '<div class="gulirx"><table class="rk"><thead><tr><th>Periode</th><th class="ka lebar-saja">Porsi</th><th class="ka lebar-saja">Penghasilan</th><th class="ka lebar-saja">Pengeluaran</th><th class="ka">Hasil Bersih</th></tr></thead><tbody>' + r.baris.map(function (b) { return '<tr class="' + (top(b) ? 'top' : '') + '"><td>' + b.nama + (top(b) ? ' <span class="lcn baru">Terbaik</span>' : '') + (b.ket ? '<small>' + b.ket + '</small>' : '') + '<small class="hp-saja">' + ribu(b.q) + ' porsi</small><small class="hp-saja">Penghasilan ' + rp(b.t) + '</small><small class="hp-saja">Pengeluaran ' + rp(b.k) + '</small></td><td class="ka lebar-saja">' + ribu(b.q) + '</td><td class="ka lebar-saja">' + rp(b.t) + '</td><td class="ka lebar-saja">' + rp(b.k) + '</td><td class="ka">' + bersih(b.b) + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td>Total<small class="hp-saja">' + ribu(r.total.q) + ' porsi</small></td><td class="ka lebar-saja">' + ribu(r.total.q) + '</td><td class="ka lebar-saja">' + rp(r.total.t) + '</td><td class="ka lebar-saja">' + rp(r.total.k) + '</td><td class="ka">' + bersih(r.total.b) + '</td></tr></tfoot></table></div>' + (mg ? '<p class="redup kecil">Satu minggu dihitung Senin sampai Minggu. Minggu yang melewati dua bulan masuk ke bulan yang memuat hari Kamisnya, supaya tidak terhitung dua kali.</p>' : '') : kosong('Belum ada catatan', 'Tidak ada penjualan atau pengeluaran pada periode ini. Pilih periode lain di atas.'));
    var g = $('#rkGrafik'); g.hidden = !ada; if (ada) isi('rkGrafik', '<div class="kartu-h"><div><h2>Penghasilan dan Pengeluaran</h2><p>Perbandingan per ' + (mg ? 'minggu' : 'bulan') + '</p></div>' + LEGENDA + '</div>' + batang(r.baris, top));
    document.querySelectorAll('[data-aksi="unduh"]').forEach(function (b) { b.disabled = !ada; });
  }
};

/* ================= Pengaturan */
Halaman.pengaturan = {
  judul: 'Pengaturan',
  html: function () {
    return '<header class="kepala"><div><h1>Pengaturan Produk</h1><p>Kelola daftar rasa mochi, harga jual, dan ketersediaannya.</p></div><button type="button" class="btn utama" data-aksi="tambahProduk">' + ik('plus') + 'Tambah Produk</button></header>' +
      '<div class="baris-alat"><label class="cari">' + ik('search') + '<input type="search" id="pdCari" placeholder="Cari rasa mochi…" aria-label="Cari rasa mochi" value="' + esc(HST.pcari) + '"></label><div class="chips" id="pdChip"></div></div><div id="pdIsi"></div>' +
      '<div class="dua"><form class="kartu" id="fUsaha" novalidate><h2>Usaha</h2><div class="medan"><label for="usNama">Nama usaha</label><input id="usNama" maxlength="40" value="' + esc(Data.set.NAMA_USAHA) + '"></div><div class="medan"><label for="usTarget">Target penghasilan per bulan</label><div class="rp"><span>Rp</span><input id="usTarget" class="uang" inputmode="numeric" value="' + (+Data.set.TARGET_BULANAN ? ribu(+Data.set.TARGET_BULANAN) : '') + '" placeholder="Kosongkan bila tidak perlu"></div></div><p class="galat" id="gUsaha" role="alert"></p><button class="btn utama">Simpan</button></form>' +
      '<section class="kartu"><h2>Akun &amp; Data</h2><p class="redup" id="akStatus"></p><div class="tumpuk"><button type="button" class="btn" data-aksi="segarkan">' + ik('refresh-cw') + 'Ambil ulang data</button><button type="button" class="btn" data-aksi="gantiSandi">Ganti kata sandi</button><button type="button" class="btn" data-aksi="keluar">' + ik('log-out') + 'Keluar</button></div></section></div>';
  },
  segar: function () {
    var a = Data.produk.slice().sort(function (x, y) { return (y.aktif - x.aktif) || x.nama.localeCompare(y.nama, 'id'); }), na = a.filter(function (p) { return p.aktif; }).length, c = HST.pcari.trim().toLowerCase();
    isi('pdChip', [['semua', 'Semua (' + a.length + ')'], ['aktif', 'Aktif (' + na + ')'], ['non', 'Nonaktif (' + (a.length - na) + ')']].map(function (x) { return chip('pfilter', x[0], x[1], HST.pfilter === x[0], 'biru'); }).join(''));
    var f = a.filter(function (p) { return (HST.pfilter === 'semua' || (HST.pfilter === 'aktif') === p.aktif) && (!c || p.nama.toLowerCase().indexOf(c) > -1); });
    isi('pdIsi', f.length ? '<div class="produk">' + f.map(function (p) { return '<article class="kartu' + (p.aktif ? '' : ' mati') + '"><div class="pn"><h3>' + esc(p.nama) + '</h3><span class="lcn ' + (p.aktif ? 'aktif' : 'non') + '">' + (p.aktif ? 'Aktif' : 'Nonaktif') + '</span><p class="harga">' + rp(p.harga) + '</p></div><div class="pa"><button type="button" role="switch" class="saklar" aria-checked="' + p.aktif + '" aria-label="' + esc(p.nama) + ' aktif dijual" data-aksi="saklar" data-v="' + esc(p.ref) + '"><i></i></button><button type="button" class="bulat-btn" data-aksi="editProduk" data-v="' + esc(p.ref) + '" aria-label="Ubah ' + esc(p.nama) + '">' + ik('pencil') + '</button></div></article>'; }).join('') + '</div>' :
      '<div class="kartu">' + (a.length ? kosong('Tidak ditemukan', 'Tidak ada produk yang cocok.') : kosong('Belum ada produk', 'Tambahkan rasa mochi pertama beserta harganya.', '<button type="button" class="btn utama" data-aksi="tambahProduk">Tambah Produk Pertama</button>')) + '</div>');
    isi('akStatus', Data.antre.length ? Data.antre.length + ' perubahan menunggu dikirim ke Google Sheets.' : 'Semua data sudah tersimpan di Google Sheets.');
  }
};
