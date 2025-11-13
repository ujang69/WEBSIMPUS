// export_v2.js - ekspor CSV dengan nama file dinamis & role-aware
window.exportPatientsCSV = function() {
  const patients = JSON.parse(localStorage.getItem('simpus_patients_v2') || '[]');
  const user = JSON.parse(sessionStorage.getItem('simpus_current') || 'null');
  if(!user){ alert('Silakan login terlebih dahulu.'); return; }

  // Filter data berdasarkan role
  let list = patients.slice();
  if(user.role === 'Dokter') {
      list = list.filter(p => p.dokter === user.name);
  } else if(user.role === 'Perawat') {
      list = list.filter(p => p.jenis === 'Rawat Inap');
  } else if(user.role === 'Apoteker' || user.role === 'Admin') { // Role Tim SIMPUS dihapus
      list = patients.slice(); // Semua pasien untuk role ini
  } else {
      list = []; // Role lain tidak dapat mengekspor
  }

  if(!list.length){ 
    alert('Tidak ada data untuk diekspor sesuai dengan role Anda.');
    return; 
  }

  // Siapkan CSV
  // TAMBAKKAN kolom Rujukan
  const headers = ['ID','Nama','Usia','Jenis','Dokter','Tanggal','Status','Ruang','TujuanRujukan','CatatanRujukan']; 
  const rows = list.map(p => [
    p.id, p.nama, p.usia, p.jenis, p.dokter, p.tanggal, p.status, p.ruangan,
    // Tambahkan data rujukan
    p.tujuanRujuk || '', p.catatanRujuk || ''
  ]);
  
  // PERBAIKAN KRUSIAL: Isi array CSV dengan header dan baris data
  const csv = [headers.join(',')]; // Inisialisasi dengan header
  rows.forEach(row => csv.push(row.join(','))); // Tambahkan baris data
  const finalCSV = csv.join('\n'); // Gabungkan menjadi satu string CSV
  
  // Nama file dinamis: simpus_<NamaUser>_<Tanggal>.csv
  const safeName = user.name.replace(/\s+/g, '_');
  const date = new Date().toISOString().slice(0,10);
  const filename = `simpus_${safeName}_${date}.csv`;

  // Unduh file
  // PERBAIKAN: Gunakan 'finalCSV' yang sudah berisi data
  const blob = new Blob([finalCSV], { type: 'text/csv;charset=utf-8;' }); 
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  alert(`✅ Data pasien berhasil diekspor ke file:\n\n📁 ${filename}`);
};