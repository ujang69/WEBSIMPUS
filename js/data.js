// data.js - Definisi pengguna, data pasien demo, dan data order dinamis
(function(){
  // 1. Data Pegawai Demo (Dihapus role Tim SIMPUS)
  const demoUsers = [
    {id:1,email:'fadel.muhammad',pass:'admin123',role:'Admin',name:'Fadel Muhammad'},
    {id:2,email:'darla.gempita',pass:'dokter123',role:'Dokter',name:'Darla Gempita'},
    {id:3,email:'haffaf.azka',pass:'dokter123',role:'Dokter',name:'Haffaf Azka Humayun'},
    {id:4,email:'nurhafizah.z',pass:'perawat123',role:'Perawat',name:'Nurhafizah zakirah'},
    {id:5,email:'enricho.f',pass:'apoteker123',role:'Apoteker',name:'ENRICHO FRANSTIANO'} 
  ];
  // Paksa simpan data users baru agar login berhasil
  localStorage.setItem('simpus_users_v2', JSON.stringify(demoUsers));

  // 2. Data Pasien Demo (Minimal 20 pasien)
  if(!localStorage.getItem('simpus_patients_v2')){
    const patients = [];
    const types=['Rawat Jalan','Rawat Inap','Rujukan'];
    // Gunakan nama dokter yang baru
    const docs=['Darla Gempita','Haffaf Azka Humayun']; 
    const names=['Andi','Budi','Citra','Dedi','Erna','Fajar','Gina','Hadi','Indah','Jono','Kiki','Lala','Mira','Nando','Okti','Putu','Rian','Sari','Tito','Umi'];
    const today = new Date();

    for(let i=0;i<20;i++){
      const isRujukan = i%3 === 2; 
      
      patients.push({
        id: 'P'+(1000+i),
        nama: names[i%names.length] + ' ' + (i+1),
        usia: 18 + (i%50),
        jenis: types[i%3],
        dokter: docs[i%docs.length], // Gunakan nama dokter baru
        tanggal: today.toISOString().slice(0,10),
        status: isRujukan ? 'Dirujuk' : (i%2===0 ? 'Selesai' : 'Aktif'),
        ruangan: isRujukan ? '' : (types[i%3]==='Rawat Inap' ? 'Ruang Anggrek' : ''),
        
        // Data Rujukan
        tujuanRujuk: isRujukan ? 'RS Tipe B' : '',
        catatanRujuk: isRujukan ? 'Tindakan operatif, nyeri abdomen persisten. (RM dirujuk lengkap)' : '',

        // Data Klinis (RME)
        data_klinis: {
          s: 'Pasien mengeluh demam dan pusing sejak ' + ((i%3)+1) + ' hari.',
          o: 'Suhu 38.5 C, TD 110/70, Nadi 90x/menit. Konjungtiva anemis. BB: 65 kg',
          a: 'Febris suspect DHF grade I / Common Cold',
          p: 'IVFD RL 20 tts/mnt, Paracetamol 500mg, cek Lab (Darah Lengkap).'
        },
        icd10_diagnosis: isRujukan ? 'A91' : (types[i%3]==='Rawat Jalan' ? 'J02.9' : 'K35.8'),
        icd9_procedure: isRujukan ? '47.09' : '', 
      });
    }
    savePatients(patients);
  }

  // 3. Data Order Lab Demo (Diperlukan untuk menu Penunjang Medis)
  if(!localStorage.getItem('simpus_lab_orders')){
    const labOrders = [
        {id:'ORD-001', pasien:'P1002', namaPasien:'Citra 3', jenis:'Rawat Inap', order:'Darah Lengkap & Rontgen Toraks', status:'Belum Diinput', hasilTeknis:'', kesanRadiologi:''},
        {id:'ORD-002', pasien:'P1001', namaPasien:'Budi 2', jenis:'Rawat Jalan', order:'Urin Rutin', status:'Selesai', hasilTeknis:'Hasil Selesai: Urin jernih, Protein Negatif. [LIS]', kesanRadiologi:'Hasil Selesai: Tidak ada kelainan signifikan. [RIS]'},
    ];
    localStorage.setItem('simpus_lab_orders', JSON.stringify(labOrders));
  }
  
  // 4. Data Resep Demo (Diperlukan untuk menu Farmasi/Apoteker)
  if(!localStorage.getItem('simpus_recipe_orders')){
    const recipeOrders = [
        {id:'RES-001', pasien:'P1002', namaPasien:'Citra 3', dokter:'Darla Gempita', resep:'Paracetamol 500mg (3x1), Amoxicillin 500mg (3x1)', status:'Belum Diinput'},
        {id:'RES-002', pasien:'P1001', namaPasien:'Budi 2', dokter:'Haffaf Azka Humayun', resep:'Vitamin C 100mg (1x1)', status:'Selesai'},
    ];
    localStorage.setItem('simpus_recipe_orders', JSON.stringify(recipeOrders));
  }
})();

function getPatients(){ return JSON.parse(localStorage.getItem('simpus_patients_v2')||'[]'); }
function savePatients(arr){ localStorage.setItem('simpus_patients_v2', JSON.stringify(arr)); }