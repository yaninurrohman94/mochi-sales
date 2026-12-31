/* app.js — kerangka, navigasi, dialog, dan semua aksi tombol. */
var NAV = [['ringkasan', 'layout-dashboard', 'Ringkasan', 'Ringkasan'], ['jual', 'shopping-cart', 'Penjualan Baru', 'Jual'], ['keluar', 'receipt', 'Pengeluaran', 'Pengeluaran'], ['riwayat', 'history', 'Riwayat', 'Riwayat'], ['rekap', 'chart-column', 'Rekap', 'Rekap'], ['pengaturan', 'package', 'Pengaturan Produk', 'Produk']];
var App = { kini: '', shell: false };

function toast(pesan, jenis, tombol, fn) {
  var t = $('#toast'); clearTimeout(t._w); t.className = 'toast tampil ' + (jenis || ''); t.innerHTML = '<span>' + esc(pesan) + '</span>' + (tombol ? '<button type="button">' + tombol + '</button>' : '');
  if (tombol) $('button', t).onclick = function () { t.className = 'toast'; fn(); };
  t._w = setTimeout(function () { t.className = 'toast'; }, tombol ? 6000 : 3000);
}
function dialog(html, siap) {
  var d = $('#dlg'); d.innerHTML = html; d.onsubmit = null; if (!d.open) d.showModal(); if (siap) siap(d);
}
function tutupDialog() { var d = $('#dlg'); if (d.open) d.close(); d.innerHTML = ''; }
function kepalaDlg(j) { return '<div class="dlg-h"><h2>' + j + '</h2><button type="button" class="bulat-btn" data-aksi="tutup" aria-label="Tutup">' + ik('x') + '</button></div>'; }
function konfirmasi(judul, teks, ya, fn) { dialog(kepalaDlg(judul) + '<p>' + teks + '</p><div class="dlg-f"><button type="button" class="btn" data-aksi="tutup">Kembali</button><button type="button" class="btn bahaya" id="dlgYa">' + ya + '</button></div>', function () { $('#dlgYa').onclick = function () { tutupDialog(); fn(); }; }); }

/* ---------- kerangka & navigasi */
function pasangShell() {
  $('#app').innerHTML = '<aside class="sisi"><a class="merek" href="#/ringkasan"><svg aria-hidden="true"><use href="#i-mochi"/></svg><span><b data-usaha></b><small>Kasir &amp; Rekap</small></span></a><nav aria-label="Navigasi utama">' + NAV.map(function (n) { return '<a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ik(n[1]) + n[2] + '</a>'; }).join('') + '</nav><button type="button" class="keluar" data-aksi="keluar">' + ik('log-out') + 'Keluar</button></aside>' +
    '<main id="isi" tabindex="-1"></main><aside class="panel" aria-label="Ringkasan cepat"><div class="kartu sapa"><svg aria-hidden="true"><use href="#i-mochi"/></svg><div><h2>Halo, Pemilik!</h2><p data-usaha></p></div></div><div class="kartu omzet" id="pnOmzet"></div><div class="kartu"><div class="kartu-h"><h2>Transaksi Terbaru</h2><a class="taut" href="#/riwayat">Lihat semua</a></div><div id="pnBaru"></div></div></aside>' +
    '<nav class="bawah" aria-label="Navigasi bawah">' + [0, 3, 1, 4, 5].map(function (i) { var n = NAV[i]; return i === 1 ? '<a class="fab" href="#/jual" data-nav="jual" aria-label="Buat catatan">' + ik('plus') + '</a>' : '<a href="#/' + n[0] + '" data-nav="' + n[0] + '">' + ik(n[1]) + '<span>' + n[3] + '</span></a>'; }).join('') + '</nav>';
  App.shell = true; App.kini = '';
}
function segarkan() {
  if (!App.shell || !Data.siap) return;
  document.querySelectorAll('[data-usaha]').forEach(function (e) { e.textContent = Data.set.NAMA_USAHA; });
  var h = W.hari(), a = jumlahHari(Data.agg, h, 1), k = jumlahHari(Data.agg, W.tambah(h, -1), 1);
  isi('pnOmzet', '<span class="lbl">Penjualan hari ini</span><strong class="besar">' + rp(a.t) + '</strong><div class="ket">' + ribu(a.q) + ' porsi terjual ' + banding(a.t, k.t, 'dari kemarin') + '<div>Bersih ' + bersih(a.b) + '</div></div>'); isi('pnBaru', daftarTerbaru());
  if (Halaman[App.kini]) Halaman[App.kini].segar();
}
function buka() {
  if (!App.shell) return;
  var id = location.hash.replace(/^#\//, ''); if (!Halaman[id]) id = 'ringkasan';
  if (id === App.kini) return;
  if (!Data.siap) { $('#isi').innerHTML = '<div class="tulang" aria-busy="true" aria-label="Memuat data"><i></i><i></i><i></i><i></i></div>'; tandaiNav(id); return; }
  tutupDialog(); App.kini = id; $('#isi').innerHTML = '<div class="hal-isi hal-' + id + '">' + Halaman[id].html() + '</div>'; tandaiNav(id); segarkan(); window.scrollTo(0, 0);
  document.title = Halaman[id].judul + ' — ' + Data.set.NAMA_USAHA;
}
function tandaiNav(id) { document.querySelectorAll('[data-nav]').forEach(function (a) { if (a.getAttribute('data-nav') === id || (id === 'keluar' && a.className === 'fab')) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
function ke(id) { if (location.hash === '#/' + id) { App.kini = ''; buka(); } else location.hash = '#/' + id; }

/* ---------- layar masuk */
function layarMasuk(pesan) {
  App.shell = false; App.kini = ''; tutupDialog();
  $('#app').innerHTML = '<div class="masuk"><form class="kartu" id="fMasuk"><svg class="maskot" aria-hidden="true"><use href="#i-mochi"/></svg><h1>Mochi Sales</h1><p class="redup">Masuk untuk mencatat penjualan.</p><input type="text" name="username" value="pemilik" autocomplete="username" hidden>' +
    '<div class="medan"><label for="msSandi">Kata sandi</label><div class="sandi"><input type="password" id="msSandi" autocomplete="current-password" required><button type="button" data-aksi="lihatSandi" aria-label="Tampilkan kata sandi">' + ik('eye') + '</button></div><p class="galat" id="gMasuk" role="alert">' + esc(pesan || '') + '</p></div><button class="btn utama lebar">Masuk</button></form></div>';
  fetch(window.CONFIG.GAS_URL, { mode: 'no-cors' }).catch(function () { });             // bangunkan server selagi mengetik
}
function mulaiApp() { pasangShell(); buka(); statusKirim(); }
function selesaiKeluar() { API.setToken(''); Data.kosongkan(true); HST.jual = HST.keluar = null; layarMasuk(); }

/* ---------- status pengiriman: hanya muncul bila perlu diketahui */
var _ws;
function statusKirim() {
  clearTimeout(_ws); var e = $('#status'), n = Data.antre.length; if (App.kini === 'pengaturan' && Data.siap) Halaman.pengaturan.segar();
  if (!n && !Data.luring) { e.hidden = true; return; }
  if (Data.luring) { e.hidden = false; e.innerHTML = ik('cloud-off') + (n ? n + ' perubahan aman di perangkat, menunggu koneksi' : 'Tidak terhubung ke server'); return; }
  _ws = setTimeout(function () { if (Data.antre.length) { e.hidden = false; e.innerHTML = ik('refresh-cw') + 'Mengirim ' + Data.antre.length + ' perubahan…'; } }, 4000);
}
Data.saatBerubah = segarkan; Data.saatStatus = statusKirim;
Data.saatKeluar = function (m) { API.setToken(''); Data.kosongkan(false); layarMasuk(m); };
Data.saatDitolak = function (a) { dialog(kepalaDlg('Perubahan tidak tersimpan') + '<p>Server menolak ' + a.length + ' perubahan:</p><ul>' + a.map(function (x) { return '<li>' + esc(x.pesan) + '</li>'; }).join('') + '</ul><p>Silakan periksa dan catat ulang bila perlu.</p><div class="dlg-f"><button type="button" class="btn utama" data-aksi="tutup">Mengerti</button></div>'); };

/* ---------- aksi */
function kirimKeluar(lagi) {
  var k = HST.keluar, w = W.kini(); if (!cekKeluar(k, function (n, m) { $('#k' + n).textContent = m; })) { var g = Array.prototype.filter.call(document.querySelectorAll('#fKeluar .galat'), function (x) { return x.textContent; })[0]; if (g) g.parentNode.scrollIntoView({ block: 'center' }); return; }
  var n = +k.nominal.replace(/\D/g, ''); Data.tulis('biaya.simpan', { ref: uid(), tgl: k.tgl, waktu: w.slice(11, 16), kategori: k.kategori, ket: k.ket.trim(), nominal: n, dibuat: w });
  toast('Pengeluaran ' + rp(n) + ' tersimpan', 'ok'); HST.keluar = keluarAwal(); if (lagi) { HST.keluar.tgl = k.tgl; App.kini = ''; buka(); } else ke('ringkasan');
}
function dlgKeluar(ref) {
  var s = Data.biaya.filter(function (x) { return x.ref === ref; })[0]; if (!s) return;
  dialog(kepalaDlg('Ubah Pengeluaran') + '<form id="fEditK" novalidate><fieldset class="medan"><legend>Kategori</legend>' + pilihKategori('ekat', s.kategori) + '<p class="galat" id="xKategori"></p></fieldset><div class="medan"><label for="ekN">Nominal</label><div class="rp"><span>Rp</span><input id="ekN" class="uang" inputmode="numeric" value="' + ribu(s.nominal) + '"></div><p class="galat" id="xNominal" role="alert"></p></div>' +
    '<div class="medan"><label for="ekT">Tanggal</label><input type="date" id="ekT" value="' + s.tgl + '" max="' + W.hari() + '"><p class="galat" id="xTgl" role="alert"></p></div><div class="medan"><label for="ekK">Keterangan</label><textarea id="ekK" rows="2" maxlength="300">' + esc(s.ket) + '</textarea></div><div class="dlg-f"><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan Perubahan</button></div></form>', function () {
    $('#fEditK').onsubmit = function (e) {
      e.preventDefault(); var c = $('[name=ekat]:checked'), k = { kategori: c ? c.value : '', nominal: $('#ekN').value, tgl: $('#ekT').value, ket: $('#ekK').value.trim() }; if (!cekKeluar(k, function (n, m) { $('#x' + n).textContent = m; })) return;
      tutupDialog(); Data.tulis('biaya.simpan', { ref: s.ref, tgl: k.tgl, waktu: s.waktu, kategori: k.kategori, ket: k.ket, nominal: +k.nominal.replace(/\D/g, ''), dibuat: s.dibuat }); toast('Perubahan tersimpan', 'ok');
    };
  });
}
function kirimJual(lagi) {
  var j = HST.jual, ok = cekJual(j, function (k, m) { $('#g' + k).textContent = m; }); if (!ok) { var g = Array.prototype.filter.call(document.querySelectorAll('#fJual .galat'), function (x) { return x.textContent; })[0]; if (g) g.parentNode.scrollIntoView({ block: 'center' }); return; }
  var p = Data.produkUntuk(j.pid), k = W.kini();
  Data.tulis('jual.simpan', { ref: uid(), tgl: j.tgl, waktu: k.slice(11, 16), pid: p.id || p.ref, nama: p.nama, qty: +j.qty, harga: p.harga, catatan: j.catatan.trim(), dibuat: k });
  toast(ribu(+j.qty) + ' × ' + p.nama + ' tersimpan', 'ok');
  HST.jual = jualAwal(); if (lagi) { HST.jual.tgl = j.tgl; App.kini = ''; buka(); } else ke('ringkasan');
}
function dlgJual(ref) {
  var s = Data.jual.filter(function (x) { return x.ref === ref; })[0]; if (!s) return;
  var kini = Data.produkUntuk(s.pid), pilihan = Data.produk.filter(function (p) { return p.aktif && p !== kini; });
  dialog(kepalaDlg('Ubah Transaksi') + '<form id="fEdit" novalidate><div class="medan"><label for="edP">Mochi</label><select id="edP"><option value="">' + esc(s.nama) + ' (' + rp(s.harga) + ')</option>' + pilihan.map(function (p) { return '<option value="' + esc(p.ref) + '">' + esc(p.nama) + ' (' + rp(p.harga) + ')</option>'; }).join('') + '</select><p class="galat" id="eProduk"></p></div>' +
    '<div class="medan"><label for="edQ">Jumlah (Porsi)</label><input id="edQ" inputmode="numeric" maxlength="6" value="' + s.qty + '"><p class="galat" id="eQty" role="alert"></p></div><div class="medan"><label for="edT">Tanggal</label><input type="date" id="edT" value="' + s.tgl + '" max="' + W.hari() + '"><p class="galat" id="eTgl" role="alert"></p></div><div class="medan"><label for="edC">Catatan</label><textarea id="edC" rows="2" maxlength="300">' + esc(s.catatan) + '</textarea></div>' +
    '<div class="total" id="edTotal"></div><div class="dlg-f"><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Simpan Perubahan</button></div></form>', function () {
    var baca = function () { var p = $('#edP').value ? Data.produkUntuk($('#edP').value) : null; return { p: p, namaLama: s.nama, pid: p ? p.id || p.ref : s.pid, nama: p ? p.nama : s.nama, harga: p ? p.harga : s.harga, qty: $('#edQ').value.trim(), tgl: $('#edT').value, catatan: $('#edC').value.trim() }; };
    var tot = function () { var b = baca(); isi('edTotal', '<div><span>Total</span><small>' + ribu(+b.qty || 0) + ' × ' + rp(b.harga) + '</small></div><strong>' + rp((+b.qty || 0) * b.harga) + '</strong>'); };
    tot(); $('#fEdit').oninput = tot;
    $('#fEdit').onsubmit = function (e) { e.preventDefault(); var b = baca(); if (!cekJual(b, function (k, m) { $('#e' + k).textContent = m; })) return; tutupDialog(); Data.tulis('jual.simpan', { ref: s.ref, tgl: b.tgl, waktu: s.waktu, pid: b.pid, nama: b.nama, qty: +b.qty, harga: b.harga, catatan: b.catatan, dibuat: s.dibuat }); toast('Perubahan tersimpan', 'ok'); };
  });
}
function dlgProduk(ref) {
  var p = ref && Data.produkUntuk(ref);
  dialog(kepalaDlg(p ? 'Ubah Produk' : 'Tambah Produk') + '<form id="fProduk" novalidate><div class="medan"><label for="prN">Nama mochi</label><input id="prN" maxlength="80" autocomplete="off" value="' + (p ? esc(p.nama) : '') + '" placeholder="Contoh: Mochi Matcha"><p class="galat" id="gN" role="alert"></p></div><div class="medan"><label for="prH">Harga satuan</label><div class="rp"><span>Rp</span><input id="prH" class="uang" inputmode="numeric" autocomplete="off" value="' + (p ? ribu(p.harga) : '') + '" placeholder="12.000"></div><p class="galat" id="gH" role="alert"></p></div>' +
    '<label class="cek"><input type="checkbox" id="prA"' + (!p || p.aktif ? ' checked' : '') + '> Aktif dijual</label>' + (p ? '<p class="redup kecil">Harga baru berlaku untuk penjualan berikutnya. Riwayat lama tidak berubah.</p>' : '') + '<div class="dlg-f"><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">' + (p ? 'Simpan Perubahan' : 'Tambah') + '</button></div></form>', function () {
    $('#prN').focus();
    $('#fProduk').onsubmit = function (e) {
      e.preventDefault(); var n = $('#prN').value.trim().replace(/\s+/g, ' '), h = +$('#prH').value.replace(/\D/g, '');
      var kembar = Data.produk.some(function (x) { return x !== p && (!p || x.ref !== p.ref) && x.nama.toLowerCase() === n.toLowerCase(); });
      $('#gN').textContent = !n ? 'Nama mochi wajib diisi.' : kembar ? 'Produk dengan nama ini sudah ada.' : ''; $('#gH').textContent = h > 0 && h <= 1e9 ? '' : 'Isi harga lebih dari 0.';
      if (!n || kembar || !(h > 0 && h <= 1e9)) return;
      var a = $('#prA').checked, r = p ? p.ref : uid(); tutupDialog(); Data.tulis('produk.simpan', { ref: r, nama: n, harga: h, aktif: a });
      if (!p && a && HST.jual && !HST.jual.pid) { HST.jual.pid = r; segarkan(); } toast(p ? 'Produk diperbarui' : n + ' ditambahkan', 'ok');
    };
  });
}
function dlgSandi() {
  dialog(kepalaDlg('Ganti Kata Sandi') + '<form id="fSandi"><input type="text" value="pemilik" autocomplete="username" hidden><div class="medan"><label for="sdL">Kata sandi lama</label><input type="password" id="sdL" autocomplete="current-password" required></div><div class="medan"><label for="sdB">Kata sandi baru (minimal 8 karakter)</label><input type="password" id="sdB" autocomplete="new-password" minlength="8" required></div><p class="redup kecil">Perangkat lain akan keluar otomatis.</p><p class="galat" id="gSandi" role="alert"></p><div class="dlg-f"><button type="button" class="btn" data-aksi="tutup">Batal</button><button class="btn utama">Ganti</button></div></form>', function () {
    $('#fSandi').onsubmit = function (e) {
      e.preventDefault(); var b = $('.utama', e.target); b.disabled = true; b.textContent = 'Memproses…';
      API.panggil('akun.sandi', { lama: $('#sdL').value, baru: $('#sdB').value }).then(function (d) { API.setToken(d.token); tutupDialog(); toast('Kata sandi diganti', 'ok'); }, function (er) { if (er.kode === 'PERLU_MASUK') return Data.saatKeluar(er.message); if ($('#gSandi')) { $('#gSandi').textContent = er.message; b.disabled = false; b.textContent = 'Ganti'; } });
    };
  });
}
var Aksi = {
  tutup: tutupDialog, grafik: function (v) { HST.grafik = v; segarkan(); },
  qty: function (v) { var q = Math.max(1, Math.min(100000, (parseInt(HST.jual.qty, 10) || 0) + +v)); HST.jual.qty = q; $('#jlQty').value = q; Halaman.jual.total(); },
  simpanLagi: function () { kirimJual(true); }, simpanKeluarLagi: function () { kirimKeluar(true); }, catat: ke, jenis: function (v) { HST.jenis = v; HST.hal = 1; segarkan(); },
  editKeluar: dlgKeluar, pulihKeluar: function (v) { Data.tulis('biaya.status', { ref: v, aktif: true }); toast('Pengeluaran dipulihkan', 'ok'); },
  batalKeluar: function (v) { var s = Data.biaya.filter(function (x) { return x.ref === v; })[0]; if (s) konfirmasi('Batalkan pengeluaran?', '<b>' + esc(s.kategori) + '</b>, ' + rp(s.nominal) + '. Catatan ini tidak lagi mengurangi hasil bersih, tetapi tetap terlihat di riwayat.', 'Batalkan', function () { Data.tulis('biaya.status', { ref: v, aktif: false }); toast('Pengeluaran dibatalkan', '', 'Urungkan', function () { Aksi.pulihKeluar(v); }); }); },
  filter: function (v) { HST.filter = v; HST.hal = 1; if (v === 'tgl' && !HST.dari) { HST.dari = W.hari().slice(0, 8) + '01'; HST.sampai = W.hari(); $('#rwDari').value = HST.dari; $('#rwSampai').value = HST.sampai; } segarkan(); },
  hal: function (v) { HST.hal = +v; segarkan(); $('#rwIsi').scrollIntoView({ block: 'nearest' }); },
  editJual: dlgJual,
  batalJual: function (v) { var s = Data.jual.filter(function (x) { return x.ref === v; })[0]; if (s) konfirmasi('Batalkan transaksi?', '<b>' + esc(s.nama) + '</b>, ' + ribu(s.qty) + ' porsi, ' + rp(s.total) + '. Transaksi ini tidak lagi dihitung dalam rekap, tetapi tetap terlihat di riwayat.', 'Batalkan', function () { Data.tulis('jual.status', { ref: v, aktif: false }); toast('Transaksi dibatalkan', '', 'Urungkan', function () { Aksi.pulihJual(v); }); }); },
  pulihJual: function (v) { Data.tulis('jual.status', { ref: v, aktif: true }); toast('Transaksi dipulihkan', 'ok'); },
  rekap: function (v) { HST.rekap = v; segarkan(); },
  unduh: function (v) { var r = dataRekap(); Ekspor.unduh(r.berkas + '.' + v, v === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', Ekspor[v](r)); toast('Rekap diunduh', 'ok'); },
  pfilter: function (v) { HST.pfilter = v; segarkan(); }, tambahProduk: function () { dlgProduk(); }, editProduk: dlgProduk,
  saklar: function (v) { var p = Data.produkUntuk(v); Data.tulis('produk.simpan', { ref: p.ref, nama: p.nama, harga: p.harga, aktif: !p.aktif }); },
  segarkan: function (v, b) { b.disabled = true; Data.kirim(); Data.muat(true).then(function () { toast('Data sudah terbaru', 'ok'); }, function (e) { if (App.shell) toast(e.message, 'gagal'); }).then(function () { b.disabled = false; }); },
  gantiSandi: dlgSandi, ulangMuat: function () { location.reload(); },
  lihatSandi: function (v, b) { var i = $('#msSandi'), l = i.type === 'password'; i.type = l ? 'text' : 'password'; b.innerHTML = ik(l ? 'eye-off' : 'eye'); b.setAttribute('aria-label', l ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'); },
  keluar: function () { var n = Data.antre.length; konfirmasi('Keluar dari aplikasi?', n ? '<b>' + n + ' perubahan belum terkirim ke server dan akan hilang</b> bila Anda keluar sekarang. Sambungkan internet dulu agar terkirim.' : 'Data di perangkat ini dibersihkan. Data di Google Sheets tetap aman.', n ? 'Keluar & hapus' : 'Keluar', selesaiKeluar); }
};
document.addEventListener('click', function (e) { var b = e.target.closest('[data-aksi]'); if (b && !b.disabled) Aksi[b.getAttribute('data-aksi')](b.getAttribute('data-v'), b); });
$('#dlg').addEventListener('click', function (e) { if (e.target === this && !$('form', this)) tutupDialog(); });
document.addEventListener('input', function (e) {
  var t = e.target, v = t.value;
  if (t.classList.contains('uang')) { var n = v.replace(/\D/g, '').slice(0, 12); t.value = n ? ribu(+n) : ''; }
  switch (t.id) {
    case 'jlQty': HST.jual.qty = v.trim(); Halaman.jual.total(); break;
    case 'jlTgl': HST.jual.tgl = v; break; case 'jlCat': HST.jual.catatan = v; break;
    case 'klNominal': HST.keluar.nominal = t.value; $('#kNominal').textContent = ''; break; case 'klTgl': HST.keluar.tgl = v; break; case 'klKet': HST.keluar.ket = v; break;
    case 'rwCari': HST.cari = v; HST.hal = 1; segarkan(); break; case 'pdCari': HST.pcari = v; segarkan(); break;
    case 'rwDari': HST.dari = v; HST.hal = 1; segarkan(); break; case 'rwSampai': HST.sampai = v; HST.hal = 1; segarkan(); break;
    case 'rkBulan': HST.bulan = v; segarkan(); break; case 'rkTahun': HST.tahun = v; segarkan(); break;
  }
  if (t.name === 'kategori') { HST.keluar.kategori = v; $('#kKategori').textContent = ''; }
  if (t.name === 'varian') { HST.jual.pid = v; $('#gProduk').textContent = ''; Halaman.jual.total(); }
});
document.addEventListener('submit', function (e) {
  var f = e.target; if (f.id === 'fJual') { e.preventDefault(); kirimJual(false); }
  if (f.id === 'fKeluar') { e.preventDefault(); kirimKeluar(false); }
  if (f.id === 'fUsaha') { e.preventDefault(); var n = $('#usNama').value.trim(); $('#gUsaha').textContent = n ? '' : 'Nama usaha wajib diisi.'; if (n) { Data.tulis('set.simpan', { NAMA_USAHA: n, TARGET_BULANAN: +$('#usTarget').value.replace(/\D/g, '') || 0 }); toast('Pengaturan tersimpan', 'ok'); } }
  if (f.id === 'fMasuk') {
    e.preventDefault(); var b = $('.utama', f), g = $('#gMasuk'); b.disabled = true; b.textContent = 'Memeriksa…'; g.textContent = '';
    API.panggil('auth.masuk', { sandi: $('#msSandi').value }).then(function (d) { API.setToken(d.token); Data.terakhir = Date.now(); Data.terapkan(d.data); mulaiApp(); Data.kirim(); }, function (er) { g.textContent = er.message; b.disabled = false; b.textContent = 'Masuk'; });
  }
});
window.addEventListener('hashchange', buka);
window.addEventListener('online', function () { Data._jeda = 0; Data.kirim(); if (Data.siap) Data.muat().catch(function () { }); });
window.addEventListener('pagehide', function () { Data._simpanKini(); });
/* Segarkan saat aplikasi dibuka kembali dan tiap 5 menit selama terlihat; tidak ada panggilan lain saat diam */
function cekBaru() { if (document.visibilityState === 'visible' && Data.siap && API.token) { segarkan(); if (Date.now() - Data.terakhir > 30000) Data.muat().catch(function () { }); } }
document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') Data._simpanKini(); else cekBaru(); });
setInterval(cekBaru, 300000);

/* ---------- mulai */
(function () {
  Data.agg = agregat([]);
  if (!/^https?:\/\/.+\/exec$/.test(window.CONFIG.GAS_URL)) { $('#app').innerHTML = '<div class="masuk"><div class="kartu"><svg class="maskot" aria-hidden="true"><use href="#i-mochi"/></svg><h1>Konfigurasi belum lengkap</h1><p>Buka berkas <code>js/config.js</code>, lalu tempel URL Aplikasi web dari Apps Script (berakhiran <code>/exec</code>).</p></div></div>'; return; }
  var ada = Data.pulihkan();
  if (!API.token) layarMasuk();
  else { mulaiApp(); Data.muat().then(function () { if (!App.kini) buka(); Data.kirim(); }, function (e) { if (!ada && App.shell) $('#isi').innerHTML = '<div class="kartu">' + kosong('Data belum bisa dimuat', esc(e.message), '<button type="button" class="btn utama" data-aksi="ulangMuat">Coba lagi</button>') + '</div>'; }); }
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () { });
    navigator.serviceWorker.addEventListener('message', function (e) { if (e.data === 'versi-baru') toast('Versi baru siap', '', 'Muat ulang', function () { location.reload(); }); });
  }
})();
