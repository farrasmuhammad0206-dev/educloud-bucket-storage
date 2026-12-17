const $ = s => document.querySelector(s);
const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png' };
const MAX = 10 * 1024 * 1024;
const S = { buckets: [], folders: [], files: [], logs: [], view: 'dashboard', bucket: '', path: '', q: '', list: false };
let db;
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const size = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
const date = d => new Date(d).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' });
const toast = m => { $('#toast').textContent = m; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').textContent = '', 5000); };
const ok = r => { if (r.error) throw r.error; return r.data; };
const log = async (action, detail) => ok(await db.from('activities').insert({ action, detail }));
const inside = (p, root) => p === root || p.startsWith(root + '/');

async function load() {
  const get = (t, col, asc) => db.from(t).select('*').order(col, { ascending: asc }).limit(1000).then(ok);
  [S.buckets, S.folders, S.files, S.logs] = await Promise.all([get('buckets', 'name', true), get('folders', 'folder_path', true), get('files', 'created_at', false), db.from('activities').select('*').order('created_at', { ascending: false }).limit(50).then(ok)]);
  render();
}

const btn = (act, label, arg = '', cls = '') => `<button class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const card = (title, sub, actions = '') => `<div class="item"><div><b>${title}</b><small>${sub}</small></div><div class="actions">${actions}</div></div>`;
const grid = (arr, empty) => arr.length ? `<div class="items ${S.list ? 'list' : ''}">${arr.join('')}</div>` : `<p>${empty}</p>`;

function fileCards(files) {
  const t = $('#type').value, s = $('#sort').value;
  return files.filter(f => !t || f.file_type === t)
    .sort((a, b) => s === 'name' ? a.file_name.localeCompare(b.file_name) : s === 'size' ? b.file_size - a.file_size : b.created_at.localeCompare(a.created_at))
    .map(f => card(`<span class="badge">${esc(f.file_type.toUpperCase())}</span> ${esc(f.file_name)}`,
      `${size(f.file_size)}, ${date(f.created_at)}<br>${esc(f.bucket_name)}/${esc(f.folder_path)}`,
      btn('view', 'Detail', f.id) + btn('download', 'Unduh', f.id) + btn('delFile', 'Hapus', f.id, 'danger admin')));
}
const bucketCards = () => S.buckets.map(b => {
  const f = S.files.filter(x => x.bucket_name === b.name);
  return card(esc(b.name), `${esc(b.description)}<br>${f.length} file, ${size(f.reduce((n, x) => n + x.file_size, 0))}`, btn('open', 'Buka', b.name));
});
const logCards = n => S.logs.slice(0, n).map(l => card(esc(l.action), `${esc(l.detail)}<br>${date(l.created_at)}`));

function render() {
  const total = S.files.reduce((n, f) => n + f.file_size, 0);
  const item = (view, label, arg = '', count = '') => `<button class="${S.view === view && (view !== 'bucket' || S.bucket === arg) ? 'on' : ''}" data-act="${view === 'bucket' ? 'open' : 'go'}" data-arg="${esc(arg || view)}"><span>${esc(label)}</span><span>${count}</span></button>`;
  $('#nav').innerHTML = item('dashboard', 'Dashboard') + item('buckets', 'Semua Bucket') + S.buckets.map(b => item('bucket', b.name, b.name, S.files.filter(f => f.bucket_name === b.name).length)).join('') + item('files', 'Semua File') + item('activity', 'Aktivitas');
  $('#usage').innerHTML = `Terpakai ${size(total)} dari 1 GB<progress max="1073741824" value="${total}"></progress>`;
  let title = { dashboard: 'Dashboard', buckets: 'Semua Bucket', files: 'Semua File', activity: 'Aktivitas' }[S.view], actions = '', html = '';
  const inBucket = S.view === 'bucket' && !S.q;
  if (S.q) {
    const words = S.q.toLowerCase().split(/\s+/);
    const found = fileCards(S.files.filter(f => words.every(w => `${f.file_name} ${f.bucket_name}/${f.folder_path}`.toLowerCase().includes(w))));
    title = `Hasil pencarian (${found.length})`;
    html = grid(found, 'File tidak ditemukan. Coba kata kunci lain.');
  } else if (inBucket) {
    let acc = '';
    title = btn('crumb', esc(S.bucket)) + S.path.split('/').filter(Boolean).map(p => { acc += (acc ? '/' : '') + p; return ' / ' + btn('crumb', esc(p), acc); }).join('');
    actions = btn('newFolder', 'Buat Folder', '', 'admin') + btn('pick', 'Upload File', '', 'primary admin') + btn('delBucket', 'Hapus Bucket', '', 'danger admin');
    const subs = S.folders.filter(f => f.bucket_name === S.bucket && f.folder_path.split('/').slice(0, -1).join('/') === S.path);
    html = '<h3>Folder</h3>' + grid(subs.map(f => card('📁 ' + esc(f.folder_path.split('/').pop()), `${S.files.filter(x => x.bucket_name === S.bucket && inside(x.folder_path, f.folder_path)).length} file`, btn('crumb', 'Buka', f.folder_path) + btn('delFolder', 'Hapus', f.folder_path, 'danger admin'))), 'Belum ada subfolder.')
      + '<h3>File</h3>' + grid(fileCards(S.files.filter(f => f.bucket_name === S.bucket && f.folder_path === S.path)), 'Belum ada file di sini.');
    $('#drop').textContent = `Seret file ke sini atau klik untuk mengunggah ke ${S.bucket}/${S.path}`;
  } else if (S.view === 'dashboard') {
    html = grid([['Total bucket', S.buckets.length], ['Total file', S.files.length], ['Total folder', S.folders.length], ['Storage terpakai', size(total)]].map(([a, b]) => card(b, a)))
      + '<h3>File per bucket</h3>' + grid(bucketCards(), 'Belum ada bucket.') + '<h3>Aktivitas terbaru</h3>' + grid(logCards(5), 'Belum ada aktivitas.');
  } else if (S.view === 'buckets') html = grid(bucketCards(), 'Belum ada bucket.');
  else if (S.view === 'files') html = grid(fileCards([...S.files]), 'Belum ada file.');
  else html = grid(logCards(50), 'Belum ada aktivitas.');
  $('#head').innerHTML = `<h2>${title}</h2><div class="actions">${actions}</div>`;
  $('#content').innerHTML = html;
  $('#drop').style.display = inBucket ? '' : 'none';
  $('#tools').style.display = S.q || inBucket || S.view === 'files' ? '' : 'none';
}

const fileById = id => S.files.find(f => String(f.id) === id);
const signed = async (f, opt) => ok(await db.storage.from(f.bucket_name).createSignedUrl(f.storage_path, 300, opt)).signedUrl;

async function send(bucket, path, file, type, bar) {
  const { data } = await db.auth.getSession();
  if (!data.session) throw new Error('Silakan masuk sebagai admin');
  await new Promise((res, rej) => {
    const x = new XMLHttpRequest();
    x.open('POST', `${CFG.url}/storage/v1/object/${bucket}/${encodeURI(path)}`);
    x.setRequestHeader('Authorization', 'Bearer ' + data.session.access_token);
    x.setRequestHeader('apikey', CFG.key);
    x.setRequestHeader('Content-Type', type);
    x.upload.onprogress = e => bar.value = e.loaded / e.total;
    x.onload = () => x.status < 300 ? res() : rej(new Error(x.responseText));
    x.onerror = () => rej(new Error('Jaringan terputus'));
    x.send(file);
  });
}

async function upload(list) {
  const bucket = S.bucket, folder = S.path;
  for (const file of list) {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!MIME[ext] || file.size > MAX) { toast(`${file.name} ditolak: format tidak didukung atau lebih dari 10 MB`); continue; }
    const row = document.createElement('div');
    row.innerHTML = `${esc(file.name)} (${size(file.size)}) <progress max="1" value="0"></progress>`;
    $('#progress').append(row);
    try {
      const path = (folder ? folder + '/' : '') + Date.now() + '-' + file.name.replace(/[^\w.-]/g, '_');
      await send(bucket, path, file, MIME[ext], row.querySelector('progress'));
      const r = await db.from('files').insert({ bucket_name: bucket, folder_path: folder, file_name: file.name, file_type: ext, file_size: file.size, storage_path: path });
      if (r.error) { await db.storage.from(bucket).remove([path]); throw r.error; }
      await log('Upload file', `${file.name} ke ${bucket}/${folder}`);
      toast(file.name + ' berhasil diunggah');
    } catch (e) { toast('Gagal: ' + e.message); }
    row.remove();
  }
  await load();
}

const nav = (view, bucket = '', path = '') => { Object.assign(S, { view, bucket, path, q: '' }); $('#q').value = ''; $('#side').classList.remove('open'); render(); };
const acts = {
  menu: () => $('#side').classList.toggle('open'),
  go: v => nav(v),
  open: b => nav('bucket', b),
  crumb: p => nav('bucket', S.bucket, p),
  layout: () => { S.list = !S.list; render(); },
  pick: () => $('#pick').click(),
  close: () => $('#info').close(),
  async auth() {
    if (!document.body.classList.contains('is-admin')) return $('#login').showModal();
    ok(await db.auth.signOut()); await session();
  },
  async newBucket() {
    const name = prompt('Nama bucket (huruf kecil, angka, tanda -):', 'bucket-');
    if (!name) return;
    if (!/^[a-z0-9][a-z0-9-]{2,40}$/.test(name)) return toast('Nama bucket tidak valid');
    ok(await db.storage.createBucket(name, { public: false, fileSizeLimit: MAX, allowedMimeTypes: [...new Set(Object.values(MIME))] }));
    ok(await db.from('buckets').insert({ name, description: prompt('Fungsi bucket:') || '' }));
    await log('Buat bucket', name); await load(); nav('bucket', name);
  },
  async delBucket() {
    const name = S.bucket;
    if (prompt(`Semua folder dan file akan terhapus. Ketik "${name}" untuk menghapus:`) !== name) return;
    ok(await db.storage.emptyBucket(name));
    ok(await db.storage.deleteBucket(name));
    ok(await db.from('buckets').delete().eq('name', name));
    await log('Hapus bucket', name); nav('buckets'); await load();
  },
  async newFolder() {
    const name = prompt('Nama folder (huruf, angka, _ atau -):');
    if (!name) return;
    if (!/^[\w-]{1,50}$/.test(name)) return toast('Nama folder tidak valid');
    const folder_path = S.path ? `${S.path}/${name}` : name;
    ok(await db.from('folders').insert({ bucket_name: S.bucket, folder_path }));
    await log('Buat folder', `${S.bucket}/${folder_path}`); await load();
  },
  async delFolder(p) {
    if (!confirm(`Hapus folder ${p} beserta seluruh isinya?`)) return;
    const bucket = S.bucket;
    const files = S.files.filter(f => f.bucket_name === bucket && inside(f.folder_path, p));
    if (files.length) {
      ok(await db.storage.from(bucket).remove(files.map(f => f.storage_path)));
      ok(await db.from('files').delete().in('id', files.map(f => f.id)));
    }
    ok(await db.from('folders').delete().in('id', S.folders.filter(f => f.bucket_name === bucket && inside(f.folder_path, p)).map(f => f.id)));
    await log('Hapus folder', `${bucket}/${p}`); await load();
  },
  async delFile(id) {
    const f = fileById(id);
    if (!confirm(`Hapus ${f.file_name}?`)) return;
    ok(await db.storage.from(f.bucket_name).remove([f.storage_path]));
    ok(await db.from('files').delete().eq('id', f.id));
    await log('Hapus file', `${f.bucket_name}/${f.file_name}`); await load();
  },
  async download(id) {
    const f = fileById(id);
    location.href = await signed(f, { download: f.file_name });
  },
  async view(id) {
    const f = fileById(id), url = await signed(f);
    const preview = f.file_type === 'pdf' ? `<iframe src="${esc(url)}" title="Preview"></iframe>` : MIME[f.file_type].startsWith('image') ? `<img src="${esc(url)}" alt="${esc(f.file_name)}">` : '<p>Preview tidak tersedia untuk format ini. Unduh file untuk membukanya.</p>';
    $('#info').innerHTML = `<h3>${esc(f.file_name)}</h3><p>Format: ${esc(f.file_type.toUpperCase())}<br>Ukuran: ${size(f.file_size)}<br>Diunggah: ${date(f.created_at)}<br>Lokasi: ${esc(f.bucket_name)}/${esc(f.folder_path)}</p>${preview}<p>${btn('close', 'Tutup')}</p>`;
    $('#info').showModal();
  }
};

async function session() {
  const { data } = await db.auth.getSession();
  const admin = !!data.session && ok(await db.rpc('is_admin'));
  document.body.classList.toggle('is-admin', admin);
  $('#auth').textContent = admin ? 'Keluar' : 'Masuk admin';
  if (data.session && !admin) { await db.auth.signOut(); toast('Akun ini belum terdaftar sebagai admin'); }
}
const fail = e => toast('Gagal: ' + e.message);

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]');
  if (b) try { await acts[b.dataset.act](b.dataset.arg); } catch (err) { fail(err); }
});
$('#q').oninput = e => { S.q = e.target.value.trim(); render(); };
$('#sort').onchange = $('#type').onchange = render;
$('#pick').onchange = e => { upload([...e.target.files]); e.target.value = ''; };
const drop = $('#drop');
drop.onclick = () => $('#pick').click();
drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); };
drop.ondragleave = () => drop.classList.remove('over');
drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); upload([...e.dataTransfer.files]); };
$('#login').onclose = async () => {
  if ($('#login').returnValue !== 'ok') return;
  try {
    ok(await db.auth.signInWithPassword({ email: $('#email').value, password: $('#pass').value }));
    $('#pass').value = ''; $('#login').returnValue = ''; await session();
  } catch (e) { fail(e); }
};

(async () => {
  try {
    if (CFG.url.includes('ISI-')) throw new Error('js/config.js belum diisi (lihat README)');
    db = supabase.createClient(CFG.url, CFG.key);
    await session(); await load();
  } catch (e) { $('#content').textContent = 'Tidak dapat terhubung ke Supabase: ' + e.message; }
})();
