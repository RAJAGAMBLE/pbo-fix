// Standalone frontend logic (non-module) for Vehicle Booking
// Fetches vehicles from Java SimpleServer at http://localhost:8000

const API_BASE = 'http://localhost:8000';
const VEHICLES_API = '/api/vehicles';
const BOOK_API = '/api/book';
const BOOKINGS_API = '/api/bookings';

const vehiclesEl = document.getElementById('vehicles');
const form = document.getElementById('booking-form');
const userNameEl = document.getElementById('user-name');
const vehicleIdEl = document.getElementById('vehicle-id');
const dateEl = document.getElementById('date');
const timeEl = document.getElementById('time');
const msgEl = document.getElementById('booking-msg');
const modal = document.getElementById('modal');
const modalBody = document.getElementById('modal-body');
const modalClose = document.getElementById('modal-close');
const modalOk = document.getElementById('modal-ok');
const bookedEl = document.getElementById('booked-vehicles');
const mapContainer = document.getElementById('pickup-map');
const useLocationBtn = document.getElementById('use-location');
const coordsEl = document.getElementById('coords');
const latInput = document.getElementById('lat');
const lngInput = document.getElementById('lng');
const roleModal = document.getElementById('role-modal');
const btnCustomer = document.getElementById('btn-customer');
const btnAdmin = document.getElementById('btn-admin');
const roleBadge = document.getElementById('role-badge');
const roleToggle = document.getElementById('role-toggle');
const adminDashboard = document.getElementById('admin-dashboard');
const adminTableBody = document.getElementById('admin-bookings-body');
const adminFilter = document.getElementById('admin-filter');
const adminWelcome = document.getElementById('admin-welcome');
const bookingSection = document.getElementById('booking-section');
const adminMiniBody = document.getElementById('admin-mini-body');

let vehicles = [];
let selectedId = null;
let bookingsList = [];
let role = localStorage.getItem('role') || null;
let adminPollId = null;

function formatPrice(v){ return 'Rp ' + (v||0).toLocaleString('id-ID'); }

// Leaflet map setup (if available)
let map, marker;
function initMap(){
  if (!mapContainer) return;
  // load leaflet script dynamically if not present
  if (typeof L === 'undefined') {
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = () => setupLeaflet();
    document.body.appendChild(s);
  } else setupLeaflet();
}
function setupLeaflet(){
  try{
    map = L.map(mapContainer).setView([-6.200000,106.816666], 11); // default Jakarta coords
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);
    map.on('click', (e)=>{
      setMarker(e.latlng.lat, e.latlng.lng);
    });
  }catch(err){ console.warn('Leaflet init failed', err); }
}
function setMarker(lat, lng){
  if (!map) return;
  if (marker) marker.setLatLng([lat,lng]);
  else marker = L.marker([lat,lng]).addTo(map);
  map.panTo([lat,lng]);
  latInput.value = String(lat);
  lngInput.value = String(lng);
  coordsEl.textContent = `Lat: ${lat.toFixed(5)}, Lng: ${lng.toFixed(5)}`;
}
if (useLocationBtn){
  useLocationBtn.addEventListener('click', ()=>{
    if (!navigator.geolocation) { alert('Geolocation not supported'); return; }
    navigator.geolocation.getCurrentPosition(pos=>{
      setMarker(pos.coords.latitude, pos.coords.longitude);
    }, err=>{ alert('Cannot get location: ' + err.message); });
  });
}

// Ensure the Leaflet map is initialized once 'L' becomes available.
function ensureMapReady(){
  if (typeof L !== 'undefined') {
    if (!map) setupLeaflet();
    return;
  }
  // if L not yet present, poll for a short while
  let checks = 0;
  const iv = setInterval(()=>{
    checks++;
    if (typeof L !== 'undefined') { clearInterval(iv); setupLeaflet(); }
    if (checks > 50) clearInterval(iv); // stop after ~10s
  }, 200);
}

window.fetchVehicles = async function(){
  try {
    const res = await fetch(API_BASE + VEHICLES_API);
    if (!res.ok) throw new Error('API error ' + res.status);
    vehicles = await res.json();
  } catch(e){
    console.warn('API fetch failed, using localStorage/sample', e);
    vehicles = JSON.parse(localStorage.getItem('availableVehicles') || '[]');
    if (!vehicles.length) {
      vehicles = [
        { id: 'V001', title: 'Toyota Avanza', type: 'MPV', seats: 7, price: 350000 },
        { id: 'V002', title: 'Honda Brio', type: 'Hatchback', seats: 5, price: 250000 },
        { id: 'V003', title: 'Suzuki APV', type: 'Van', seats: 8, price: 300000 },
        { id: 'V004', title: 'Daihatsu Ayla', type: 'Compact', seats: 4, price: 200000 }
      ];
    }
  }
  renderVehicles();
}

window.fetchBookings = async function(){
  try {
    const res = await fetch(API_BASE + BOOKINGS_API);
    if (!res.ok) throw new Error('API error ' + res.status);
    bookingsList = await res.json();
  } catch(e){
    console.warn('Bookings fetch failed, using localStorage fallback', e);
    bookingsList = JSON.parse(localStorage.getItem('bookings') || '[]');
  }
  renderBookings();
    renderBookings();
    // Only show admin bookings list if role is admin
    const adminBookingsList = document.getElementById('admin-bookings-list');
    if (role === 'admin') {
      renderAdminMini();
      if (adminBookingsList) adminBookingsList.setAttribute('aria-hidden', 'false');
      if (adminBookingsList) adminBookingsList.style.display = '';
    } else {
      if (adminBookingsList) adminBookingsList.setAttribute('aria-hidden', 'true');
      if (adminBookingsList) adminBookingsList.style.display = 'none';
    }
}

function renderBookings(){
  if(!bookedEl) return;
  bookedEl.innerHTML = '';
  if(!bookingsList || bookingsList.length === 0){
    bookedEl.innerHTML = '<p style="color:var(--muted);padding:20px 0">No bookings yet.</p>';
    return;
  }
  bookingsList.forEach(b => {
    const item = document.createElement('div');
    item.className = 'vehicle-card booked-card';
    const v = b.vehicle || {};
    // include location display if available
    const loc = b.location || b.location === undefined ? b.location : null;
    const locHtml = (b.location && b.location.lat && b.location.lng)
      ? `<div style="margin-top:6px; font-size:13px;color:var(--muted)">Pickup: ${Number(b.location.lat).toFixed(5)}, ${Number(b.location.lng).toFixed(5)} <a href="https://www.google.com/maps?q=${encodeURIComponent(b.location.lat + ',' + b.location.lng)}" target="_blank" style="margin-left:8px;font-size:12px">Open in Maps</a></div>`
      : '';

    const customerName = (b.customer && b.customer.name) ? b.customer.name : (b.name || b.customerName || 'Guest');
    // build action area (approve/reject) for admins
    let actionHtml = '';
    if (role === 'admin') {
      if (!b.status || b.status === 'pending') {
        actionHtml = `<div style="margin-top:10px"><button class="btn btn-primary admin-approve" data-id="${b.id}">Approve</button> <button class="btn btn-danger admin-reject" data-id="${b.id}">Reject</button></div>`;
      } else {
        actionHtml = `<div style="margin-top:10px;font-weight:600;color:${b.status === 'approved' ? 'green' : 'crimson'}">${b.status.toUpperCase()}</div>`;
      }
    } else {
      actionHtml = '';
    }

    item.innerHTML = `
      <div class="vehicle-info">
        <h3>Booking ${b.id}</h3>
        <div class="vehicle-meta">${customerName} · ${v.title ? v.title : ('Vehicle ' + (b.vehicleId||''))}</div>
        <div style="margin-top:6px; font-size:13px;color:var(--muted)">${v.type || ''} ${v.seats? '· ' + v.seats + ' seats' : ''}</div>
        <div style="margin-top:8px; font-size:0.95rem; color:var(--muted)">Date: ${b.date} ${b.time}</div>
        ${locHtml}
        ${v.price ? `<div style="margin-top:8px;font-weight:700">${formatPrice(v.price)}</div>` : ''}
        ${actionHtml}
      </div>`;
    bookedEl.appendChild(item);
  });

  // attach admin button handlers
  if (role === 'admin') {
    document.querySelectorAll('.admin-approve').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = btn.dataset.id;
        await adminDecision(id, 'approve');
      });
    });
    document.querySelectorAll('.admin-reject').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = btn.dataset.id;
        if (!confirm('Reject booking ' + id + '? This will free the vehicle.')) return;
        await adminDecision(id, 'reject');
      });
    });
  }
}

async function adminDecision(bookingId, action) {
  try {
    const res = await fetch(API_BASE + '/api/book/decision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId, action })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.reason || 'Decision failed');
    // refresh bookings and vehicles
    await window.fetchBookings();
    await window.fetchVehicles();
  } catch (err) {
    alert('Action failed: ' + err.message);
  }
}

function showRoleModal(){
  if (!role) {
    roleModal.classList.remove('hidden');
  } else {
    roleModal.classList.add('hidden');
    updateRoleUI();
  }
}

function createSession(r, name) {
  // removed session creation — no-op kept for compatibility
  return null;
}

function loadSession() {
  try {
    // sessions not used anymore
    return null;
  } catch (e) { return null; }
}

function clearSession() {
  // clear stored role
  session = null;
  role = null;
  localStorage.removeItem('role');
}

function setRole(r) {
  role = r;
  localStorage.setItem('role', role);
  roleModal.classList.add('hidden');
  updateRoleUI();
}

function updateRoleUI(){
  if (roleBadge) roleBadge.textContent = `Role: ${role ? role.toUpperCase() : 'NONE'}`;
  if (roleToggle) {
    if (!role) {
      roleToggle.textContent = 'Choose Role';
    } else {
      roleToggle.textContent = role === 'admin' ? 'Switch to CUSTOMER' : 'Switch to ADMIN';
    }
  }
  // show/hide admin vs customer dashboards
  if (role === 'admin') {
    startAdminPolling();
    if (adminDashboard) adminDashboard.classList.remove('hidden');
    if (bookingSection) bookingSection.classList.add('hidden');
  } else {
    stopAdminPolling();
    if (adminDashboard) adminDashboard.classList.add('hidden');
    if (bookingSection) bookingSection.classList.remove('hidden');
  }
  // add body class for role so CSS can adjust layout specifically for admin
  try {
    if (role === 'admin') document.body.classList.add('role-admin'); else document.body.classList.remove('role-admin');
  } catch(e) {}
  // update bookings display depending on role
  renderBookings();
}

// Reset all bookings and return vehicles to available list (client-side)
window.resetBookings = async function(){
  if (!confirm('Reset ALL bookings and move vehicles back to Available?')) return;
  // Try server-side reset first (recommended)
  try {
    const res = await fetch(API_BASE + '/api/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    if (!res.ok) throw new Error('Server reset failed: ' + res.status);
    const data = await res.json();
    if (data && data.success) {
      // refresh from server
      await window.fetchVehicles();
      await window.fetchBookings();
      renderVehicles(); renderBookings(); renderAdminMini();
      alert('Server reset completed. Bookings cleared and vehicles restored.');
      return;
    }
  } catch (err) {
    console.warn('Server reset failed, falling back to client-only reset', err);
  }

  // Fallback: client-side reset (localStorage) — move vehicles referenced in bookings back to available list
  const moved = [];
  bookingsList.forEach(b => {
    const v = b.vehicle || null;
    const vid = (v && v.id) ? v.id : (b.vehicleId || null);
    if (!vid) return;
    if (!vehicles.some(x => x.id === vid)) {
      if (v && v.id) vehicles.push(v);
      else vehicles.push({ id: vid, title: b.vehicle ? b.vehicle.title : ('Vehicle ' + vid), type: b.vehicle ? b.vehicle.type : '', seats: (b.vehicle && b.vehicle.seats) ? b.vehicle.seats : undefined, price: (b.vehicle && b.vehicle.price) ? b.vehicle.price : 0 });
      moved.push(vid);
    }
  });
  bookingsList = [];
  try { localStorage.setItem('bookings', JSON.stringify(bookingsList)); } catch(e){}
  try { localStorage.setItem('availableVehicles', JSON.stringify(vehicles)); } catch(e){}
  renderVehicles(); renderBookings(); renderAdminMini();
  alert('Client reset complete. Vehicles moved back: ' + (moved.length ? moved.join(', ') : 'none'));
}

// utility: show/hide reset button next to role toggle (created dynamically)
function ensureResetButton(){
  let btn = document.getElementById('reset-bookings-btn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'reset-bookings-btn';
    btn.className = 'btn btn-ghost';
    btn.style.marginLeft = '8px';
    btn.textContent = 'Reset Bookings';
    btn.addEventListener('click', ()=> window.resetBookings());
    if (roleToggle && roleToggle.parentNode) roleToggle.parentNode.appendChild(btn);
  }
  // show only to admin
  if (btn) btn.style.display = (role === 'admin') ? '' : 'none';
}

// call ensureResetButton from updateRoleUI so it's managed with role changes
const _updateRoleUI_original = updateRoleUI;
updateRoleUI = function(){ _updateRoleUI_original(); ensureResetButton(); }

function startAdminPolling(){
  if (adminPollId) return;
  // poll every 2s for new bookings
  adminPollId = setInterval(()=>{ window.fetchBookings().catch(()=>{}); }, 2000);
}

function stopAdminPolling(){
  if (!adminPollId) return; clearInterval(adminPollId); adminPollId = null;
}

function renderVehicles(){
  vehiclesEl.innerHTML = '';
  if(!vehicles || vehicles.length === 0){
    vehiclesEl.innerHTML = '<p style="color:var(--muted);padding:30px 0;text-align:center">No vehicles available currently.</p>';
    return;
  }
  vehicles.forEach(v=>{
    const card = document.createElement('div');
    card.className = 'vehicle-card';
    card.dataset.id = v.id;
    card.innerHTML = `
      <div class="vehicle-media">${(v.title||'').split(' ')[0]}</div>
      <div class="vehicle-info">
        <h3>${v.title}</h3>
        <div class="vehicle-meta">${v.type} · ${v.seats} seats</div>
        <div class="card-row" style="margin-top:8px;">
          <div class="vehicle-price" style="font-weight:700">${formatPrice(v.price)}</div>
          <div>
            <button class="btn btn-ghost" data-id="${v.id}">Select</button>
            <button class="btn btn-primary" data-id="${v.id}">Book</button>
          </div>
        </div>
      </div>`;
    card.querySelector('.btn-ghost').addEventListener('click', ()=> window.selectVehicle(v.id));
    card.querySelector('.btn-primary').addEventListener('click', ()=> window.quickBook(v.id));
    vehiclesEl.appendChild(card);
  });
}

window.selectVehicle = function(id){
  selectedId = id;
  vehicleIdEl.value = id;
  msgEl.textContent = `Selected ${id}`;
  msgEl.style.color = '#111';
  document.querySelectorAll('.vehicle-card').forEach(c=>{
    c.style.border = (c.dataset.id === id) ? '2px solid var(--accent)' : '1px solid rgba(15,23,42,0.04)';
  });
}

window.quickBook = function(id){
  selectVehicle(id);
  const today = new Date();
  dateEl.value = today.toISOString().slice(0,10);
  timeEl.value = today.toTimeString().slice(0,5);
  userNameEl.focus();
}

form.addEventListener('submit', async function(e){
  e.preventDefault();
  const name = userNameEl.value.trim();
  const vid = vehicleIdEl.value.trim();
  const date = dateEl.value;
  const time = timeEl.value;
  if(!name || !vid || !date || !time){
    msgEl.textContent = 'Isi semua field dulu ya.'; msgEl.style.color = 'crimson'; return;
  }
  try {
    // include pickup coordinates if available
    const lat = latInput?.value || '';
    const lng = lngInput?.value || '';
    const res = await fetch(API_BASE + BOOK_API, {
      method:'POST',
      headers:{ 'Content-Type':'application/json' },
      body: JSON.stringify({ name, vehicleId: vid, date, time, lat, lng })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.reason || 'Booking failed');
    vehicles = vehicles.filter(v => v.id !== vid);
    localStorage.setItem('availableVehicles', JSON.stringify(vehicles));
    renderVehicles();
    modalBody.innerHTML = `Terima kasih, <b>${name}</b>.<br/>Booking kendaraan <b>${vid}</b> pada ${date} ${time} tercatat. ID: <b>${data.booking.id}</b>.`;
    modal.classList.remove('hidden');
    form.reset(); selectedId = null; vehicleIdEl.value=''; msgEl.textContent='';
    // refresh bookings list from server
    try { await window.fetchBookings(); } catch(_) {}
  } catch(err){
    msgEl.textContent = 'Booking gagal: ' + err.message; msgEl.style.color = 'crimson';
  }
});

modalClose.addEventListener('click', ()=> modal.classList.add('hidden'));
modalOk.addEventListener('click', ()=> modal.classList.add('hidden'));
window.addEventListener('keydown', (e)=>{ if(e.key === 'Escape') modal.classList.add('hidden'); });

// role modal button handlers
if (btnCustomer) btnCustomer.addEventListener('click', ()=> setRole('customer'));
if (btnAdmin) btnAdmin.addEventListener('click', ()=> setRole('admin'));
if (roleToggle) {
  roleToggle.addEventListener('click', ()=>{
    // If no role chosen yet, open modal. Otherwise toggle quickly.
    if (!role) { showRoleModal(); return; }
    const newRole = role === 'admin' ? 'customer' : 'admin';
    setRole(newRole);
  });
}

window.addEventListener('load', ()=> {
  window.fetchVehicles();
  window.fetchBookings();
  ensureMapReady();
  // show role selector if not chosen
  showRoleModal();
});

// Admin dashboard rendering
function renderAdminDashboard() {
  if (!adminTableBody) return;
  const filter = adminFilter ? adminFilter.value : 'all';
  adminTableBody.innerHTML = '';
  const rows = bookingsList.filter(b => (filter === 'all') ? true : (b.status === filter));
  rows.forEach(b => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.id}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.customer ? b.customer.name : (b.name||'Guest')}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.vehicle ? b.vehicle.title : b.vehicleId}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.date} ${b.time}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.location ? (Number(b.location.lat).toFixed(5) + ', ' + Number(b.location.lng).toFixed(5)) : '-'}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${b.status ? b.status.toUpperCase() : 'PENDING'}</td>
      <td style="padding:8px;border-bottom:1px solid #f1f5f9">${(!b.status || b.status==='pending') ? `<button class="btn btn-primary admin-approve" data-id="${b.id}">Approve</button> <button class="btn btn-danger admin-reject" data-id="${b.id}">Reject</button>` : ''}</td>
    `;
    adminTableBody.appendChild(tr);
  });

  // attach handlers
  adminTableBody.querySelectorAll('.admin-approve').forEach(btn => btn.addEventListener('click', async (e)=>{ await adminDecision(btn.dataset.id, 'approve'); }));
  adminTableBody.querySelectorAll('.admin-reject').forEach(btn => btn.addEventListener('click', async (e)=>{ if (!confirm('Reject booking ' + btn.dataset.id + '?')) return; await adminDecision(btn.dataset.id, 'reject'); }));
}

// compact admin mini list (right-side panel) — no actions here, just summary
function renderAdminMini(){
  if (!adminMiniBody) return;
  adminMiniBody.innerHTML = '';
  // show recent bookings (all statuses)
  const rows = bookingsList.slice().reverse(); // newest first
  rows.forEach(b => {
    const tr = document.createElement('tr');
    const pickup = b.location ? (Number(b.location.lat).toFixed(5) + ', ' + Number(b.location.lng).toFixed(5)) : '-';
    const name = b.customer ? b.customer.name : (b.name || 'Guest');
    const vehicle = b.vehicle ? b.vehicle.title : (b.vehicleId || '-');
    const date = b.date || '-';
    const status = b.status ? b.status.toUpperCase() : 'PENDING';
    tr.innerHTML = `
      <td style="padding:6px;vertical-align:top">${b.id}</td>
      <td style="padding:6px;vertical-align:top">${escapeHtml(name)}</td>
      <td style="padding:6px;vertical-align:top">${escapeHtml(vehicle)}</td>
      <td style="padding:6px;vertical-align:top">${date}</td>
      <td style="padding:6px;vertical-align:top">${pickup}</td>
      <td style="padding:6px;vertical-align:top;color:${status==='APPROVED'?'green':(status==='REJECTED'?'crimson':'#444')} ;font-weight:600">${status}</td>
    `;
    adminMiniBody.appendChild(tr);
  });
}

function escapeHtml(s){ return (''+s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

if (adminFilter) adminFilter.addEventListener('change', ()=> renderAdminDashboard());

// after fetching bookings we render them; admin dashboard will be rendered too when appropriate
// ensure admin dashboard updates after bookings load
