# Admin and Member UI Cleanup Design

## Intent

Merapikan tampilan halaman list di area admin dan member agar informasi lebih ringkas dan pola pagination konsisten.

## Goals

- Menghapus breadcrumb yang dirender pada halaman admin/member.
- Menjadikan default jumlah item per halaman `10`.
- Menyediakan pilihan jumlah item per halaman: `10`, `20`, `50`, `100`, `200`.
- Mempertahankan filter, pencarian, fetch API, dan navigasi halaman yang sudah ada.

## Non-goals

- Tidak mengubah logika bisnis, endpoint API, struktur database, atau halaman detail/form.
- Tidak menghapus informasi tabel yang diperlukan untuk memahami data.
- Tidak melakukan redesign penuh terhadap seluruh layout admin/member.

## Approach

Komponen pagination bersama di area admin dan member akan menjadi sumber default opsi baru. Halaman list yang menetapkan nilai awal atau opsi sendiri akan dinormalisasi ke default `10` dan opsi bersama. Breadcrumb dihapus dari markup halaman yang merendernya, bukan disembunyikan dengan CSS, agar tidak meninggalkan ruang atau aksesibilitas kosong.

## Verification

- Cari ulang seluruh area `app/admin` dan `app/member` untuk breadcrumb dan opsi pagination lama.
- Jalankan lint terarah pada file yang diubah.
- Jalankan pemeriksaan TypeScript/build jika perubahan menyentuh tipe atau props pagination.
