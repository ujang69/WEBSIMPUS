// auth_v2.js - automatic role login and manual fallback
function getUsers(){ return JSON.parse(localStorage.getItem('simpus_users_v2')||'[]'); }
document.addEventListener('DOMContentLoaded', function(){
  // role buttons auto-login
  document.querySelectorAll('.btn-role').forEach(btn=>{
    btn.addEventListener('click', function(){
      const role = this.dataset.role;
      const users = getUsers();
      const u = users.find(x=> x.role === role);
      if(!u){ alert('User demo untuk role ini belum tersedia'); return; }
      sessionStorage.setItem('simpus_current', JSON.stringify(u));
      window.location.href = 'dashboard.html';
    });
  });

  // manual login if form present
  const form = document.getElementById('loginForm');
  if(form){
    form.addEventListener('submit', function(e){
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const pass = document.getElementById('password').value.trim();
      const users = getUsers();
      const u = users.find(x=> x.email === email && x.pass === pass);
      if(!u){ alert('Email atau password salah'); return; }
      sessionStorage.setItem('simpus_current', JSON.stringify(u));
      window.location.href = 'dashboard.html';
    });
  }
});