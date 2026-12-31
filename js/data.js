/* data.js — data-dulu-di-perangkat: setiap klik dibaca dari memori (0 panggilan), setiap simpan tampil seketika,
   lalu antrean mengirimnya ke server di latar. Antrean aman diulang karena setiap data punya Ref unik. */
var Simpan = {
  get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) { } },
  kunci: function (awal) { try { return Object.keys(localStorage).filter(function (k) { return k.indexOf(awal) === 0; }).sort(); } catch (e) { return []; } }
};
function GalatApi(kode, pesan) { this.kode = kode; this.message = pesan; }
GalatApi.prototype = Object.create(Error.prototype);

var API = {
  token: Simpan.get('ms_token') || '',
  setToken: function (t) { this.token = t || ''; if (t) Simpan.set('ms_token', t); else Simpan.del('ms_token'); },
  /* text/plain = tanpa preflight CORS. bolehUlang hanya untuk aksi yang aman diulang. */
  panggil: function (action, payload, bolehUlang, coba) {
    var self = this, c = new AbortController(), batas = setTimeout(function () { c.abort(); }, 45000), dipakai = this.token; coba = coba || 0;
    var ulang = function () { return new Promise(function (ok) { setTimeout(ok, 700 * (coba + 1)); }).then(function () { return self.panggil(action, payload, bolehUlang, coba + 1); }); };
    return fetch(window.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: action, token: dipakai, payload: payload || {} }), redirect: 'follow', signal: c.signal })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (res) {
        clearTimeout(batas);
        if (res.ok) { if (res.tokenBaru && self.token === dipakai) self.setToken(res.tokenBaru); return res.data; }
        var er = res.error || {};
        if (er.kode === 'SIBUK' && coba < 2) return ulang();
        throw new GalatApi(er.kode || 'SERVER', er.pesan || 'Terjadi kesalahan.');
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 1 && navigator.onLine !== false) return ulang();
        throw new GalatApi('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : 'Tidak dapat terhubung ke server.');
      });
  }
};

function uid() {
  if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12) + Math.random().toString(36).slice(2, 8);
}

var Data = {
  rev: '', produk: [], jual: [], biaya: [], set: { NAMA_USAHA: 'Mochi Sales', TARGET_BULANAN: '0' }, agg: null, siap: false,
  epoch: 0, antre: [], mengirim: false, memuat: null, luring: false, terakhir: 0, _jeda: 0, _t: null, saatBerubah: function () { }, saatStatus: function () { }, saatKeluar: function () { }, saatDitolak: function () { },

  /* ----- isi dari server / simpanan perangkat */
  terapkan: function (d) {
    this.rev = d.rev; this.set = d.set;
    this.produk = d.produk.map(this._produk); this.jual = d.jual.map(this._jual); this.biaya = (d.biaya || []).map(this._biaya);
    var s = this; this.antre.forEach(function (o) { s._pasang(o); });            // perubahan yang belum terkirim tetap terlihat
    this.siap = true; this._segar();
  },
  _produk: function (r) { return { ref: r[0], id: r[1], nama: r[2], harga: r[3], aktif: !!r[4] }; },
  _jual: function (r) { return { ref: r[0], id: r[1], tgl: r[2], waktu: r[3], pid: r[4], nama: r[5], qty: r[6], harga: r[7], total: r[8], catatan: r[9], aktif: !!r[10], dibuat: r[11] }; },
  _biaya: function (r) { return { ref: r[0], id: r[1], tgl: r[2], waktu: r[3], kategori: r[4], ket: r[5], nominal: r[6], aktif: !!r[7], dibuat: r[8] }; },
  _segar: function () {
    var urut = function (a, b) { var x = a.tgl + a.waktu + a.dibuat, y = b.tgl + b.waktu + b.dibuat; return x < y ? 1 : x > y ? -1 : 0; };
    this.jual.sort(urut); this.biaya.sort(urut);
    this.agg = agregat(this.jual, this.biaya); this._simpan(); this.saatBerubah();
  },
  _simpan: function () {
    var s = this; clearTimeout(this._ts);
    this._ts = setTimeout(function () { s._simpanKini(); }, 300);
  },
  _simpanKini: function () {
    clearTimeout(this._ts); if (!this.siap || !API.token) return;
    var ok = Simpan.set('ms_data', JSON.stringify({ v: 1, rev: this.rev, set: this.set,
      produk: this.produk.map(function (p) { return [p.ref, p.id, p.nama, p.harga, p.aktif ? 1 : 0]; }),
      jual: this.jual.map(function (j) { return [j.ref, j.id, j.tgl, j.waktu, j.pid, j.nama, j.qty, j.harga, j.total, j.catatan, j.aktif ? 1 : 0, j.dibuat]; }),
      biaya: this.biaya.map(function (b) { return [b.ref, b.id, b.tgl, b.waktu, b.kategori, b.ket, b.nominal, b.aktif ? 1 : 0, b.dibuat]; }) }));
    if (!ok) Simpan.del('ms_data');
  },
  pulihkan: function () {
    var s = this;
    this.antre = Simpan.kunci('ms_antre_').map(function (k) { try { return JSON.parse(Simpan.get(k)); } catch (e) { return null; } }).filter(Boolean);
    try { var d = JSON.parse(Simpan.get('ms_data')); if (d && d.v === 1) { s.terapkan(d); return true; } } catch (e) { }
    return false;
  },
  muat: function (segar) {
    var s = this, ep = this.epoch; if (this.memuat) return this.memuat;
    this.memuat = API.panggil('data.muat', { rev: segar || !this.siap ? '' : this.rev, segar: !!segar }, true).then(function (d) {
      s.memuat = null; s.terakhir = Date.now(); s._luring(false);
      if (ep !== s.epoch) return s.muat();                                       // hasil ini dari sebelum simpan terakhir: ambil lagi
      if (!d.sama) s.terapkan(d);
    }, function (e) { s.memuat = null; s._gagal(e); throw e; });
    return this.memuat;
  },
  _luring: function (v) { if (this.luring !== v) { this.luring = v; this.saatStatus(); } },
  _gagal: function (e) { if (e.kode === 'PERLU_MASUK') this.saatKeluar(e.message); else if (e.kode === 'JARINGAN') this._luring(true); },

  /* ----- tulis: tampil seketika, kirim di latar */
  tulis: function (op, d) {
    var o = { oid: ('00000000' + Date.now().toString(36)).slice(-9) + '-' + ('000' + (this._n = (this._n || 0) + 1)).slice(-4) + '-' + uid().slice(0, 6), op: op, d: d };
    this.antre.push(o); Simpan.set('ms_antre_' + o.oid, JSON.stringify(o));
    this._pasang(o); this._segar(); this.saatStatus(); this._jeda = 0; this.kirim();
  },
  _pasang: function (o) {
    var d = o.d, cari = function (a) { return a.filter(function (x) { return x.ref === d.ref; })[0]; }, x;
    if (o.op === 'jual.simpan') {
      x = cari(this.jual); if (!x) { x = { ref: d.ref, id: '', waktu: d.waktu, aktif: true, dibuat: d.dibuat }; this.jual.push(x); }
      x.tgl = d.tgl; x.pid = d.pid; x.nama = d.nama; x.qty = d.qty; x.harga = d.harga; x.total = d.qty * d.harga; x.catatan = d.catatan;
    } else if (o.op === 'jual.status') { x = cari(this.jual); if (x) x.aktif = d.aktif; }
    else if (o.op === 'biaya.simpan') {
      x = cari(this.biaya); if (!x) { x = { ref: d.ref, id: '', waktu: d.waktu, aktif: true, dibuat: d.dibuat }; this.biaya.push(x); }
      x.tgl = d.tgl; x.kategori = d.kategori; x.ket = d.ket; x.nominal = d.nominal;
    } else if (o.op === 'biaya.status') { x = cari(this.biaya); if (x) x.aktif = d.aktif; }
    else if (o.op === 'produk.simpan') {
      x = cari(this.produk); if (!x) { x = { ref: d.ref, id: '' }; this.produk.push(x); }
      x.nama = d.nama; x.harga = d.harga; x.aktif = d.aktif;
    } else if (o.op === 'set.simpan') this.set = { NAMA_USAHA: d.NAMA_USAHA, TARGET_BULANAN: String(d.TARGET_BULANAN) };
  },
  kirim: function () {
    var s = this; clearTimeout(this._t);
    if (this.mengirim || !this.antre.length || !API.token) return;
    // tab lain mungkin sudah mengirimnya
    var punya = Simpan.kunci('ms_antre_'); if (punya.length) this.antre = this.antre.filter(function (o) { return punya.indexOf('ms_antre_' + o.oid) > -1; });
    var ops = this.antre.slice(0, 50); if (!ops.length) return;
    this.mengirim = true;
    API.panggil('data.sinkron', { ops: ops }, true).then(function (r) {
      s.mengirim = false; s._jeda = 0; s.epoch++; s._luring(false);
      var tolak = [], selesai = {};
      r.hasil.forEach(function (h) { selesai[h.oid] = 1; Simpan.del('ms_antre_' + h.oid); if (!h.ok) tolak.push(h); });
      s.antre = s.antre.filter(function (o) { return !selesai[o.oid]; });
      var selaras = r.revLama === s.rev && !tolak.length;
      r.hasil.forEach(function (h) {
        if (!h.ok) return;
        if (h.jual) s._ganti(s.jual, s._jual(h.jual)); if (h.biaya) s._ganti(s.biaya, s._biaya(h.biaya)); if (h.produk) s._ganti(s.produk, s._produk(h.produk)); if (h.set) s.set = h.set;
      });
      s.antre.forEach(function (o) { s._pasang(o); });
      if (selaras) { s.rev = r.rev; s.terakhir = Date.now(); }
      s._segar(); s.saatStatus();
      if (tolak.length) s.saatDitolak(tolak);
      if (s.antre.length) s.kirim(); else if (!selaras) s.muat().catch(function () { });   // ada perubahan dari perangkat lain
    }, function (e) {
      s.mengirim = false; s._gagal(e); s.saatStatus(); if (e.kode === 'PERLU_MASUK') return;
      s._jeda = Math.min(60000, (s._jeda || 2500) * 2); s._t = setTimeout(function () { s.kirim(); }, s._jeda);
    });
  },
  _ganti: function (a, x) { for (var i = 0; i < a.length; i++) if (a[i].ref === x.ref) { a[i] = x; return; } a.push(x); },
  produkUntuk: function (pid) { return this.produk.filter(function (p) { return p.ref === pid || (p.id && p.id === pid); })[0] || null; },
  kosongkan: function (denganAntrean) {
    clearTimeout(this._ts); clearTimeout(this._t); Simpan.del('ms_data'); this.siap = false; this.rev = ''; this.produk = []; this.jual = []; this.biaya = []; this.agg = agregat([]);
    if (denganAntrean) { Simpan.kunci('ms_antre_').forEach(Simpan.del); this.antre = []; }
  }
};
