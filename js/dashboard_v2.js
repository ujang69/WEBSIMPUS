// dashboard_v2.js - File Lengkap dengan Fungsi Pasien, CRUD, RME, Lab, dan Resep Farmasi

// --- FUNGSI DASAR DATA ---
function getPatients(){ return JSON.parse(localStorage.getItem('simpus_patients_v2')||'[]'); }
function savePatients(arr){ localStorage.setItem('simpus_patients_v2', JSON.stringify(arr)); }
function getUsers(){ return JSON.parse(localStorage.getItem('simpus_users_v2')||'[]'); }
function getLabOrders(){ return JSON.parse(localStorage.getItem('simpus_lab_orders')||'[]'); }
function saveLabOrders(arr){ localStorage.setItem('simpus_lab_orders', JSON.stringify(arr)); }
function getRecipes(){ return JSON.parse(localStorage.getItem('simpus_recipe_orders')||'[]'); }
function saveRecipes(arr){ localStorage.setItem('simpus_recipe_orders', JSON.stringify(arr)); }

// --- MODAL KUSTOM (Pengganti alert/confirm) ---
window.showCustomAlert = function(title, body, type = 'info', callback = null) {
    const modal = new bootstrap.Modal(document.getElementById('customAlertModal'));
    document.getElementById('customAlertTitle').innerText = title;
    document.getElementById('customAlertBody').innerHTML = body;
    
    const header = document.getElementById('customAlertHeader');
    header.className = `modal-header text-white bg-${type}`;
    
    const okBtn = document.getElementById('customAlertOkBtn');
    okBtn.className = `btn btn-${type}`;

    // Hapus event listener sebelumnya
    okBtn.onclick = null;
    if (callback) {
        okBtn.onclick = function() {
            modal.hide();
            callback();
        };
    } else {
        okBtn.setAttribute('data-bs-dismiss', 'modal');
    }
    
    modal.show();
}

window.showCustomConfirm = function(title, body, callback) {
    showCustomAlert(
        title, 
        body, 
        'warning', 
        () => { /* do nothing, handled by buttons below */ }
    );
    const modalElement = document.getElementById('customAlertModal');
    const footer = document.getElementById('customAlertFooter');
    footer.innerHTML = `
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Batal</button>
        <button type="button" class="btn btn-danger" id="confirmActionBtn">Ya, Hapus</button>
    `;
    document.getElementById('confirmActionBtn').onclick = function() {
        bootstrap.Modal.getInstance(modalElement).hide();
        callback();
    };
}


// --- LOGIKA HAK AKSES ---
function allowedMenus(role) {
  return {
    'Admin': ['dashboard','registration','rme','inpatient','support','users','reports','settings'],
    'Dokter': ['dashboard','registration','rme','reports','support'], 
    'Perawat': ['dashboard','registration','rme','inpatient','support'], 
    'Apoteker': ['dashboard','reports','support'],
  }[role] || ['dashboard'];
}

function showMenu(menu){
  const user = window.currentUser;
  const allowed = allowedMenus(user.role);
  if(!allowed.includes(menu)) {
    showCustomAlert('Akses Ditolak', '🚫 Anda tidak memiliki akses ke menu ini.', 'danger');
    menu = 'dashboard';
  }

  document.querySelectorAll('.menu-panel').forEach(p=>p.classList.add('d-none'));
  document.querySelectorAll('.nav-link').forEach(n=>n.classList.remove('active'));

  const panel = document.getElementById('menu-'+menu);
  const link = document.querySelector(`.nav-item a[onclick="showMenu('${menu}')"]`);
  
  if(link) link.classList.add('active');
  if(panel) panel.classList.remove('d-none');
  document.getElementById('pageTitle').innerText = link ? link.innerText : 'Dashboard';

  // Panggil fungsi render yang relevan
  if (menu === 'registration') {
      if (typeof renderPatientTable === 'function') {
          renderPatientTable();
      }
  }
  if (menu === 'rme') {
      if (typeof renderRMEForm === 'function') {
          renderRMEForm();
      }
  }
}

// --- RENDER DASHBOARD & STATISTIK ---
function renderDashboard(){
  const patients = getPatients();
  const user = JSON.parse(sessionStorage.getItem('simpus_current')||'null');
  if(!user){ window.location.href='index.html'; return; }
  window.currentUser = user;

  // tampilkan nama user
  document.getElementById('userInfo').innerHTML = `<div><strong>${user.name}</strong><br><small class="text-light">${user.role}</small></div>`;

  // --- LOGIKA PENYEMBUNYIAN MENU BERDASARKAN ROLE ---
  const allowed = allowedMenus(user.role);
  document.querySelectorAll('.sidebar .nav-item').forEach(item => {
    const onclickAttr = item.querySelector('a').getAttribute('onclick');
    const menuKeyMatch = onclickAttr ? onclickAttr.match(/showMenu\('([^']+)'\)/) : null;
    const menuKey = menuKeyMatch ? menuKeyMatch[1] : '';

    // Logika untuk menampilkan menu users dan settings (khusus Admin)
    if(menuKey === 'users' || menuKey === 'settings') {
      item.style.display = (user.role === 'Admin') ? 'block' : 'none';
    } else if(!allowed.includes(menuKey)) {
      item.style.display = 'none';
    } else {
      item.style.display = 'block';
    }
  });

  // tampilkan statistik
  document.getElementById('statTotal').innerText = patients.length;
  document.getElementById('statRJ').innerText = patients.filter(p=>p.jenis==='Rawat Jalan').length;
  document.getElementById('statRI').innerText = patients.filter(p=>p.jenis==='Rawat Inap').length;
  document.getElementById('statRujuk').innerText = patients.filter(p=>p.jenis==='Rujukan').length;

  // Grafik (Kode Chart.js tetap dipertahankan)
  const counts = {}; patients.forEach(p=> counts[p.jenis] = (counts[p.jenis]||0)+1);
  new Chart(document.getElementById('chartVisitType'), { type:'doughnut', data:{ labels:Object.keys(counts), datasets:[{ data:Object.values(counts), backgroundColor:['#0d6efd','#20c997','#f39c12'] }] } });

  const countsDoc = {}; patients.forEach(p=> countsDoc[p.dokter] = (countsDoc[p.dokter]||0)+1);
  new Chart(document.getElementById('chartDoctor'), { type:'bar', data:{ labels:Object.keys(countsDoc), datasets:[{ label:'Jumlah pasien', data:Object.values(countsDoc), backgroundColor:'#0d6efd' }] } });

  // tampilkan data rawat inap
  const inpatient = patients.filter(p=>p.jenis==='Rawat Inap');
  document.getElementById('inpatientList').innerHTML = inpatient.length ?
    inpatient.map(p=>`<div class='card mb-2 p-2'>${p.nama} • ${p.ruangan} • ${p.tanggal}</div>`).join('')
    : '<div class="alert alert-info">Tidak ada pasien rawat inap</div>';

  // manajemen user (admin only)
  if(document.getElementById('userMgmt') && user.role === 'Admin'){
    const users = getUsers();
    document.getElementById('userMgmt').innerHTML = `
      <table class="table table-sm">
        <thead><tr><th>Username (Email)</th><th>Nama</th><th>Role</th></tr></thead>
        <tbody>${users.map(u=>`<tr><td>${u.email}</td><td>${u.name}</td><td>${u.role}</td></tr>`).join('')}</tbody>
      </table>`;
  }

  // default tampilkan dashboard
  showMenu('dashboard');
}

// --- FUNGSI REGISTRASI & CRUD PASIEN ---

// Fungsi untuk me-render tabel pasien di menu Pendaftaran
function renderPatientTable(){
  const patients = getPatients();
  const user = window.currentUser;
  
  // Filter data berdasarkan role
  let list = patients.slice();
  if(user.role === 'Dokter') list = list.filter(p=>p.dokter === user.name);
  if(user.role === 'Perawat') list = list.filter(p=> p.jenis === 'Rawat Inap' || p.status === 'Aktif');
  
  const tbody = document.querySelector('#tblPatients tbody');
  if (!tbody) return; 

  tbody.innerHTML = '';
  list.forEach((p,i)=>{
    const tr = document.createElement('tr');
    
    const rujukanBtn = p.jenis === 'Rujukan' ? 
      `<button class='btn btn-sm btn-info me-1' onclick="showRujukanDetail('${p.id}')">Rujukan</button>` : '';

    // PERBAIKAN KRUSIAL DI SINI: Mengubah btn-outline menjadi btn-primary dan btn-danger
    tr.innerHTML = `<td>${i+1}</td><td>${p.nama}</td><td>${p.usia}</td><td>${p.jenis}</td><td>${p.dokter}</td><td>${p.tanggal}</td><td>${p.status}</td><td>
      ${rujukanBtn}
      ${ (['Admin','Dokter','Perawat'].includes(user.role)) ? `<button class='btn btn-sm btn-primary me-1' onclick="showEditModal('${p.id}')">Edit</button>` : '' }
      ${ user.role==='Admin' ? `<button class='btn btn-sm btn-danger' onclick="deletePatient('${p.id}')">Hapus</button>` : '' }
    </td>`;
    tbody.appendChild(tr);
  });
}

// Fungsi baru untuk menampilkan detail rujukan
window.showRujukanDetail = function(id) {
    const patients = getPatients();
    const p = patients.find(x => x.id === id);
    if (!p || p.jenis !== 'Rujukan') return showCustomAlert('Error', 'Data rujukan tidak ditemukan.', 'danger');
    
    document.getElementById('rujukanNama').innerText = p.nama;
    document.getElementById('rujukanTujuan').innerText = p.tujuanRujuk || 'Tidak ada tujuan';
    document.getElementById('rujukanTanggal').innerText = p.tanggal;
    document.getElementById('rujukanCatatan').innerText = p.catatanRujuk || 'Tidak ada catatan';
    new bootstrap.Modal(document.getElementById('rujukanModal')).show();
}

// Fungsi untuk memuat data Dokter ke dalam dropdown
function loadDoctorOptions(selectedDoc) {
  const users = getUsers();
  const doctors = users.filter(u => u.role === 'Dokter');
  const select = document.getElementById('patientDokter');
  select.innerHTML = '';
  doctors.forEach(d => {
    const option = document.createElement('option');
    option.value = d.name;
    option.innerText = d.name;
    if (d.name === selectedDoc) option.selected = true;
    select.appendChild(option);
  });
}

// Menampilkan modal untuk Edit/Tambah Pasien
window.showEditModal = function(id) {
  const patients = getPatients();
  const p = patients.find(x => x.id === id);
  if (!p && id) { showCustomAlert('Error', 'Data tidak ditemukan', 'danger'); return; }

  // Isi modal
  document.getElementById('patientModalLabel').innerText = p ? ('Edit Pasien: ' + p.nama) : 'Tambah Pasien Baru';
  document.getElementById('patientId').value = p ? p.id : '';
  document.getElementById('patientNama').value = p ? p.nama : '';
  document.getElementById('patientUsia').value = p ? p.usia : '';
  document.getElementById('patientJenis').value = p ? p.jenis : 'Rawat Jalan';
  document.getElementById('patientStatus').value = p ? p.status : 'Aktif';
  document.getElementById('patientRuangan').value = p ? p.ruangan : '';
  document.getElementById('patientTujuanRujuk').value = p && p.tujuanRujuk ? p.tujuanRujuk : '';
  document.getElementById('patientCatatanRujuk').value = p && p.catatanRujuk ? p.catatanRujuk : '';
  
  loadDoctorOptions(p ? p.dokter : '');

  toggleRujukanFields(p ? p.jenis : 'Rawat Jalan');

  new bootstrap.Modal(document.getElementById('patientModal')).show();
}

// Fungsi bantu untuk Rujukan
function toggleRujukanFields(jenis) {
    const fields = document.getElementById('rujukanFields');
    if (fields) {
        if (jenis === 'Rujukan') {
            fields.classList.remove('d-none');
            document.getElementById('patientTujuanRujuk').setAttribute('required', 'required');
        } else {
            fields.classList.add('d-none');
            document.getElementById('patientTujuanRujuk').removeAttribute('required');
        }
    }
}


// Fungsi simpan data pasien (Tambah/Edit)
document.addEventListener('DOMContentLoaded', function(){
    const patientJenisSelect = document.getElementById('patientJenis');
    if(patientJenisSelect) {
        patientJenisSelect.addEventListener('change', function(e){
            toggleRujukanFields(e.target.value);
        });
    }
    
    const patientForm = document.getElementById('patientForm');
    if(patientForm) {
        patientForm.addEventListener('submit', function(e){
            e.preventDefault();
            const id = document.getElementById('patientId').value;
            const isEdit = id !== '';
            
            const existingPatient = isEdit ? getPatients().find(p => p.id === id) : null;
            const data = {
                id: id || ('P'+Date.now()),
                nama: document.getElementById('patientNama').value,
                usia: parseInt(document.getElementById('patientUsia').value),
                jenis: document.getElementById('patientJenis').value,
                dokter: document.getElementById('patientDokter').value,
                status: document.getElementById('patientStatus').value,
                ruangan: document.getElementById('patientRuangan').value,
                tanggal: isEdit && existingPatient ? existingPatient.tanggal : new Date().toISOString().slice(0,10), 
                tujuanRujuk: document.getElementById('patientTujuanRujuk').value,
                catatanRujuk: document.getElementById('patientCatatanRujuk').value,
                // Pertahankan data klinis jika ada
                data_klinis: isEdit && existingPatient ? existingPatient.data_klinis : null,
                icd10_diagnosis: isEdit && existingPatient ? existingPatient.icd10_diagnosis : null,
                icd9_procedure: isEdit && existingPatient ? existingPatient.icd9_procedure : null,
            };

            let arr = getPatients();
            if(isEdit){
                const index = arr.findIndex(x => x.id === data.id);
                if(index!==-1) arr[index] = data;
                showCustomAlert('Berhasil', `✅ Data pasien ${data.nama} berhasil diubah.`, 'success');
            } else {
                arr.unshift(data);
                showCustomAlert('Berhasil', `✅ Pasien ${data.nama} berhasil ditambahkan.`, 'success');
            }

            savePatients(arr);
            renderPatientTable(); // Panggil renderPatientTable() agar tabel segera diperbarui
            renderDashboard(); 
            bootstrap.Modal.getInstance(document.getElementById('patientModal')).hide();
        });
    }
});


// Fungsi deletePatient (Menggunakan modal kustom)
window.deletePatient = function(id){ 
    showCustomConfirm('Konfirmasi Hapus', 'Apakah Anda yakin ingin menghapus data pasien ini secara permanen?', () => {
        let arr = getPatients(); 
        arr = arr.filter(x=>x.id!==id); 
        savePatients(arr); 
        renderPatientTable(); 
        renderDashboard(); 
        showCustomAlert('Berhasil', 'Data pasien berhasil dihapus.', 'success');
    });
}

// --- FUNGSI REKAM MEDIS ELEKTRONIK (RME) ---

window.renderRMEForm = function() {
    const patients = getPatients().filter(p => p.status === 'Aktif' || p.status === 'Dirawat'); // Hanya pasien aktif
    const select = document.getElementById('rmePatientSelect');
    
    // Simpan nilai yang sudah dipilih (jika ada)
    const selectedId = select.value;
    
    select.innerHTML = '<option value="">Pilih Pasien dari Daftar Kunjungan</option>';

    patients.forEach(p => {
        const option = document.createElement('option');
        option.value = p.id;
        option.innerText = `${p.nama} (${p.jenis})`;
        if (p.id === selectedId) option.selected = true;
        select.appendChild(option);
    });

    // Muat data jika ada pasien yang sudah terpilih
    if (selectedId) loadRMEData(selectedId);
    else document.getElementById('rmeForm').reset();
}

window.loadRMEData = function(patientId = null) {
    const id = patientId || document.getElementById('rmePatientSelect').value;
    if (!id) return document.getElementById('rmeForm').reset();

    const patients = getPatients();
    const p = patients.find(x => x.id === id);

    if (p && p.data_klinis) {
        document.getElementById('rmeS').value = p.data_klinis.s || '';
        document.getElementById('rmeO').value = p.data_klinis.o || '';
        document.getElementById('rmeA').value = p.data_klinis.a || '';
        document.getElementById('rmeP').value = p.data_klinis.p || '';
        document.getElementById('rmeIcd10').value = p.icd10_diagnosis || '';
        document.getElementById('rmeIcd9').value = p.icd9_procedure || '';
    } else {
        document.getElementById('rmeForm').reset();
    }
    document.getElementById('rmeTtd').value = window.currentUser.name; // Isi TTD dengan nama pengguna
}

window.saveRME = function() {
    const id = document.getElementById('rmePatientSelect').value;
    if (!id) return showCustomAlert('Gagal', 'Mohon pilih pasien terlebih dahulu.', 'warning');

    let arr = getPatients();
    const index = arr.findIndex(x => x.id === id);

    if (index !== -1) {
        arr[index].data_klinis = {
            s: document.getElementById('rmeS').value,
            o: document.getElementById('rmeO').value,
            a: document.getElementById('rmeA').value,
            p: document.getElementById('rmeP').value,
        };
        arr[index].icd10_diagnosis = document.getElementById('rmeIcd10').value;
        arr[index].icd9_procedure = document.getElementById('rmeIcd9').value;
        
        savePatients(arr);
        showCustomAlert('Berhasil', `✅ Catatan RME untuk ${arr[index].nama} berhasil disimpan.`, 'success');
    } else {
        showCustomAlert('Gagal', 'Pasien tidak ditemukan.', 'danger');
    }
}


// --- FUNGSI LAB & RADIOLOGI (LIS/RIS) ---

window.renderLabTable = function() {
    const orders = getLabOrders();
    const tbody = document.querySelector('#tblLabOrders tbody');
    const userRole = window.currentUser.role;
    
    if (!tbody) return; 
    tbody.innerHTML = '';
    
    orders.forEach(o => {
        const isSelesai = o.status === 'Selesai';
        const buttonText = isSelesai ? 'Lihat Hasil' : 'Input Hasil';
        const buttonClass = isSelesai ? 'btn-secondary' : 'btn-primary';
        
        // Hanya Perawat dan Dokter yang bisa melihat/input hasil lab
        const actionHtml = (userRole === 'Perawat' || userRole === 'Dokter') ? 
            `<button class='btn btn-sm ${buttonClass}' onclick="showInputForm('${o.id}', ${isSelesai})">${buttonText}</button>`
            : 'N/A';
            
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${o.id}</td>
            <td>${o.namaPasien} (${o.jenis})</td>
            <td>${o.order}</td>
            <td class="${isSelesai ? 'text-success' : 'text-danger'}">${o.status}</td>
            <td>${actionHtml}</td>
        `;
        tbody.appendChild(tr);
    });
}

window.showInputForm = function(orderId, isSelesai = false) {
    const order = getLabOrders().find(o => o.id === orderId);
    const formDiv = document.getElementById('inputForm');
    const simpanBtn = formDiv ? formDiv.querySelector('.btn-success') : null;
    
    if (!order || !formDiv || !simpanBtn) return;

    // Set nilai form
    document.getElementById('targetOrderId').value = order.id;
    document.getElementById('targetPatientName').innerText = order.namaPasien;
    document.getElementById('hasilTeknis').value = order.hasilTeknis || '';
    document.getElementById('kesanRadiologi').value = order.kesanRadiologi || '';

    formDiv.classList.remove('d-none');
    
    // Logic tampilan berdasarkan status
    if (isSelesai) {
        document.getElementById('hasilTeknis').setAttribute('disabled', 'disabled');
        document.getElementById('kesanRadiologi').setAttribute('disabled', 'disabled');
        simpanBtn.style.display = 'none';
        showCustomAlert('Lihat Hasil', `Menampilkan hasil akhir untuk ${order.namaPasien}. Input dinonaktifkan.`, 'info');
    } else {
        document.getElementById('hasilTeknis').removeAttribute('disabled');
        document.getElementById('kesanRadiologi').removeAttribute('disabled');
        simpanBtn.style.display = 'block';
    }
}

window.submitLabResult = function() {
    const orderId = document.getElementById('targetOrderId').value;
    const hasilTeknis = document.getElementById('hasilTeknis').value;
    const kesanRadiologi = document.getElementById('kesanRadiologi').value;

    let orders = getLabOrders();
    const index = orders.findIndex(o => o.id === orderId);

    if (index !== -1) {
        orders[index].hasilTeknis = hasilTeknis;
        orders[index].kesanRadiologi = kesanRadiologi;
        orders[index].status = 'Selesai';
        saveLabOrders(orders);
        
        renderLabTable(); // Perbarui tabel
        bootstrap.Modal.getInstance(document.getElementById('supportModalLab')).hide();
        showCustomAlert('Berhasil', `✅ Hasil Lab/Radiologi untuk ${orders[index].namaPasien} sudah disimpan dan terkirim ke RME Dokter.`, 'success');
    } else {
        showCustomAlert('Gagal', 'ID Order tidak ditemukan.', 'danger');
    }
}


// --- FUNGSI FARMASI (E-RESEP) ---

window.renderRecipeTable = function() {
    const recipes = getRecipes();
    const tbody = document.querySelector('#tblRecipeOrders tbody');
    const userRole = window.currentUser.role;
    
    if (!tbody) return; 
    tbody.innerHTML = '';
    
    recipes.forEach(r => {
        const isSelesai = r.status === 'Selesai';
        const buttonText = isSelesai ? 'Lihat Obat' : 'Input Obat';
        const buttonClass = isSelesai ? 'btn-secondary' : 'btn-primary';
        
        let actionHtml;

        if (userRole === 'Apoteker') {
            // Apoteker bisa input atau melihat
            actionHtml = `<button class='btn btn-sm ${buttonClass}' onclick="showRecipeInputForm('${r.id}', ${isSelesai})">${buttonText}</button>`;
        } else if (userRole === 'Dokter' || userRole === 'Perawat') {
            // Dokter/Perawat hanya bisa melihat
            actionHtml = `<button class='btn btn-sm btn-info' onclick="showRecipeInputForm('${r.id}', true)">Lihat Resep</button>`;
        } else {
            actionHtml = 'N/A';
        }
            
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${r.id}</td>
            <td>${r.namaPasien}</td>
            <td>${r.dokter}</td>
            <td>${r.resep.length > 50 ? r.resep.substring(0, 47) + '...' : r.resep}</td>
            <td class="${isSelesai ? 'text-success' : 'text-danger'}">${r.status}</td>
            <td>${actionHtml}</td>
        `;
        tbody.appendChild(tr);
    });
}

window.showRecipeInputForm = function(recipeId, isSelesai = false) {
    const recipe = getRecipes().find(r => r.id === recipeId);
    if (!recipe) return showCustomAlert('Error', 'Resep tidak ditemukan.', 'danger');
    
    const isApoteker = window.currentUser.role === 'Apoteker';
    const modal = new bootstrap.Modal(document.getElementById('recipeModal'));

    document.getElementById('recipeId').value = recipe.id;
    document.getElementById('recipePasien').innerText = recipe.namaPasien;
    document.getElementById('recipeDokter').innerText = recipe.dokter;
    document.getElementById('recipeDetail').value = recipe.resep;
    document.getElementById('obatDiberikan').value = recipe.obatDiberikan || ' ';

    const btnSubmit = document.getElementById('btnSubmitRecipe');
    
    if (isSelesai || !isApoteker) {
        // Mode Lihat (untuk Dokter, Perawat, atau Apoteker jika sudah selesai)
        document.getElementById('recipeModalLabel').innerText = 'Lihat Detail Resep';
        document.getElementById('obatDiberikan').setAttribute('disabled', 'disabled');
        btnSubmit.style.display = 'none';
    } else {
        // Mode Input (khusus Apoteker dan status Belum Diinput)
        document.getElementById('recipeModalLabel').innerText = 'Input Obat Diberikan';
        document.getElementById('obatDiberikan').removeAttribute('disabled');
        btnSubmit.style.display = 'block';
    }
    
    modal.show();
}

window.submitRecipeResult = function() {
    const orderId = document.getElementById('recipeId').value;
    const obatDiberikan = document.getElementById('obatDiberikan').value;

    let recipes = getRecipes();
    const index = recipes.findIndex(r => r.id === orderId);

    if (index !== -1) {
        recipes[index].obatDiberikan = obatDiberikan;
        recipes[index].status = 'Selesai';
        saveRecipes(recipes);
        
        renderRecipeTable(); // Perbarui tabel Farmasi
        bootstrap.Modal.getInstance(document.getElementById('recipeModal')).hide();
        showCustomAlert('Berhasil', `✅ Obat untuk pasien ${recipes[index].namaPasien} sudah diserahkan dan status resep diperbarui.`, 'success');
    } else {
        showCustomAlert('Gagal', 'ID Resep tidak ditemukan.', 'danger');
    }
}