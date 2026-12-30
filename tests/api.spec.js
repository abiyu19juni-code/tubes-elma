// Penghubung ke backend (core/api.js): alamat dan controller yang tertulis di Server harus sama dengan rute Laravel.
const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const akar = path.join(__dirname, '..');
const baca = berkas => fs.readFileSync(path.join(akar, berkas), 'utf8');
const berkasJs = fs
    .readdirSync(path.join(akar, 'assets/js'), { recursive: true })
    .filter(x => x.endsWith('.js'))
    .map(x => ({ nama: x.replaceAll('\\', '/'), isi: baca('assets/js/' + x) }));

test('setiap alamat di Server cocok dengan routes/web.php', () => {
    const rute = new Set(
        [...baca('backend/routes/web.php').matchAll(/Route::(\w+)\('([^']+)', \[(\w+)::class, '(\w+)'\]/g)].map(
            ([, metode, alamat, controller, aksi]) => `${metode.toUpperCase()} ${alamat} ${controller}::${aksi}`
        )
    );
    const baris = baca('assets/js/core/api.js')
        .split('const Server = {')[1]
        .split('\n')
        .filter(x => x.includes('=>'));
    expect(baris.length).toBeGreaterThan(60);
    for (const x of baris) {
        const cocok = x.match(/(?:api\('(\w+)', |alamatApi\()'([^']+)'.* \/\/ (\w+::\w+)\s*$/);
        expect(cocok, 'Baris tanpa alamat atau nama controller: ' + x).not.toBeNull();
        const [, metode = 'GET', alamat, controller] = cocok;
        expect([...rute]).toContain(`${metode} ${alamat} ${controller}`);
    }
});

test('halaman hanya menghubungi server lewat Server yang terdaftar', async ({ page }) => {
    for (const { nama, isi } of berkasJs)
        if (nama !== 'core/api.js') expect(isi, nama).not.toMatch(/\bfetch\(|\bapi\(|['"`]\/api\//);
    const dipakai = [
        ...new Set(berkasJs.flatMap(x => [...x.isi.matchAll(/\bServer\.(\w+\.\w+)\(/g)].map(cocok => cocok[1])))
    ];
    await page.goto('/index.html');
    // Server adalah const global di halaman, jadi dapat dibaca dari evaluate
    const hilang = await page.evaluate(
        daftar => daftar.filter(x => typeof Server[x.split('.')[0]]?.[x.split('.')[1]] !== 'function'),
        dipakai
    );
    expect(hilang).toEqual([]);
});
