let currentUser = null;
let chartInstance = null;

// Admin table state
let adminUsers = [];
let sortCol = 'username';
let sortAsc = true;
let currentPage = 1;
const itemsPerPage = 5;

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const authMsg = document.getElementById('auth-msg');
const navLinks = document.getElementById('nav-links');
const navUser = document.getElementById('nav-user');

async function apiCall(endpoint, method = 'GET', body = null) {
    const headers = { 'Content-Type': 'application/json' };
    const options = { method, headers };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`/api${endpoint}`, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'API Error');
    return data;
}

async function register() {
    try {
        const data = await apiCall('/auth/register', 'POST', {
            username: document.getElementById('reg-user').value,
            password: document.getElementById('reg-pass').value,
            invite_code: document.getElementById('reg-invite').value
        });
        authMsg.innerHTML = `Registered! Setup 2FA with secret: <span class="font-mono text-white bg-gray-800 px-2 rounded">${data.user.twoFactorSecret}</span>`;
    } catch (e) {
        authMsg.innerText = e.message;
    }
}

async function login() {
    try {
        await apiCall('/auth/login', 'POST', {
            username: document.getElementById('login-user').value,
            password: document.getElementById('login-pass').value,
            token: document.getElementById('login-token').value
        });
        authMsg.innerText = '';
        checkAuth();
    } catch (e) {
        authMsg.innerText = e.message;
    }
}

function logout() {
    // In a real app we'd call a /logout endpoint to clear the HttpOnly cookie
    // For this demo, we'll just force a client side state reset and wait for cookie expiry,
    // or simulate it by reloading. Let's just reload.
    document.cookie = "jwt=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
    window.location.reload();
}

async function checkAuth() {
    try {
        currentUser = await apiCall('/users/profile');

        authSection.classList.add('hidden');
        dashboardSection.classList.remove('hidden');
        navLinks.classList.remove('hidden');
        navUser.textContent = currentUser.username;

        updateProfileUI();
        loadChat();
        renderChart();

        if (currentUser.role === 'Admin' || currentUser.role === 'Moderator') {
            document.getElementById('admin-panel').classList.remove('hidden');
            loadAdminUsers();
        }
    } catch (e) {
        // Not logged in or token invalid
        authSection.classList.remove('hidden');
        dashboardSection.classList.add('hidden');
        navLinks.classList.add('hidden');
    }
}

function updateProfileUI() {
    document.getElementById('prof-class').textContent = currentUser.user_class;
    document.getElementById('prof-ratio').textContent = currentUser.ratio;
    document.getElementById('prof-bonus').textContent = currentUser.seedbonus;
    document.getElementById('prof-passkey').textContent = currentUser.passkey;
}

async function resetPasskey() {
    if(!confirm("Revoking your passkey will invalidate all current torrent sessions and log you out. Proceed?")) return;
    try {
        await apiCall('/users/passkey/reset', 'POST');
        alert('Passkey revoked. Please log in again.');
        window.location.reload();
    } catch (e) {
        alert(e.message);
    }
}

async function loadChat() {
    if (!currentUser) return;
    try {
        const messages = await apiCall('/chat');
        const box = document.getElementById('chat-box');
        box.innerHTML = '';
        messages.forEach(m => {
            const div = document.createElement('div');

            const timeSpan = document.createElement('span');
            timeSpan.className = 'text-gray-500 mr-2';
            timeSpan.textContent = `[${new Date(m.created_at).toLocaleTimeString()}]`;

            const userSpan = document.createElement('span');
            userSpan.className = `mr-2 font-bold ${m.user_class === 'Admin' ? 'text-red-500' : 'text-accent'}`;
            userSpan.textContent = `${m.username}:`;

            const msgSpan = document.createElement('span');
            msgSpan.className = 'text-gray-300';
            msgSpan.textContent = m.message;

            div.appendChild(timeSpan);
            div.appendChild(userSpan);
            div.appendChild(msgSpan);
            box.appendChild(div);
        });
        box.scrollTop = box.scrollHeight;
    } catch (e) {
        console.error(e);
    }
}

async function sendChat() {
    const input = document.getElementById('chat-input');
    const msg = input.value;
    if (!msg) return;
    try {
        await apiCall('/chat', 'POST', { message: msg });
        input.value = '';
        loadChat();
    } catch (e) {
        alert(e.message);
    }
}

// Chart Visualization
function renderChart() {
    const ctx = document.getElementById('ratioChart').getContext('2d');
    if (chartInstance) chartInstance.destroy();

    // In a real app, this would be historical data. Here we visualize current stats.
    const up = currentUser.uploaded / (1024*1024*1024); // GB
    const down = currentUser.downloaded / (1024*1024*1024); // GB

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Uploaded (GB)', 'Downloaded (GB)'],
            datasets: [{
                data: [up || 1, down || 1], // fallback for empty states
                backgroundColor: ['#BB86FC', '#CF6679'],
                borderColor: '#121212',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: { position: 'bottom', labels: { color: '#ccc' } }
            }
        }
    });
}

// Admin Logic
async function generateInvite() {
    try {
        const data = await apiCall('/admin/invites/generate', 'POST');
        document.getElementById('admin-invite-code').textContent = data.invite_code;
    } catch (e) {
        alert(e.message);
    }
}

async function loadAdminUsers() {
    try {
        adminUsers = await apiCall('/admin/users');
        renderAdminUsers();
    } catch (e) {
        console.error(e);
    }
}

function sortUsers(col) {
    if (sortCol === col) {
        sortAsc = !sortAsc;
    } else {
        sortCol = col;
        sortAsc = true;
    }
    renderAdminUsers();
}

function renderAdminUsers() {
    const search = document.getElementById('user-search').value.toLowerCase();

    // Filter
    let filtered = adminUsers.filter(u => u.username.toLowerCase().includes(search));

    // Sort
    filtered.sort((a, b) => {
        let valA = a[sortCol];
        let valB = b[sortCol];
        if (typeof valA === 'string') valA = valA.toLowerCase();
        if (typeof valB === 'string') valB = valB.toLowerCase();

        if (valA < valB) return sortAsc ? -1 : 1;
        if (valA > valB) return sortAsc ? 1 : -1;
        return 0;
    });

    // Paginate
    const totalPages = Math.ceil(filtered.length / itemsPerPage) || 1;
    if (currentPage > totalPages) currentPage = totalPages;
    document.getElementById('page-num').textContent = `${currentPage} / ${totalPages}`;

    const start = (currentPage - 1) * itemsPerPage;
    const paginated = filtered.slice(start, start + itemsPerPage);

    // Render
    const tbody = document.getElementById('admin-users-list');
    tbody.innerHTML = '';

    paginated.forEach(u => {
        const tr = document.createElement('tr');
        tr.className = 'hover:bg-gray-800 transition-colors';

        const tdUser = document.createElement('td');
        tdUser.className = 'px-4 py-2 font-medium';
        tdUser.textContent = u.username;

        const tdRole = document.createElement('td');
        tdRole.className = 'px-4 py-2 text-gray-400';
        tdRole.textContent = u.role;

        const tdWarn = document.createElement('td');
        tdWarn.className = `px-4 py-2 ${u.warnings > 0 ? 'text-yellow-500' : 'text-gray-500'}`;
        tdWarn.textContent = u.warnings;

        const tdStatus = document.createElement('td');
        tdStatus.className = 'px-4 py-2';
        const statusSpan = document.createElement('span');
        statusSpan.className = `text-xs px-2 py-1 rounded ${u.is_banned ? 'bg-red-900 text-red-200' : 'bg-green-900 text-green-200'}`;
        statusSpan.textContent = u.is_banned ? 'Banned' : 'Active';
        tdStatus.appendChild(statusSpan);

        const tdActions = document.createElement('td');
        tdActions.className = 'px-4 py-2 text-right';
        const banBtn = document.createElement('button');
        banBtn.className = 'text-xs text-red-400 hover:text-red-300 bg-gray-900 px-2 py-1 rounded border border-gray-700';
        banBtn.textContent = 'Ban';
        banBtn.onclick = () => alert('Action requires confirmation modal in full version.');
        tdActions.appendChild(banBtn);

        tr.appendChild(tdUser);
        tr.appendChild(tdRole);
        tr.appendChild(tdWarn);
        tr.appendChild(tdStatus);
        tr.appendChild(tdActions);
        tbody.appendChild(tr);
    });
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderAdminUsers();
    }
}

function nextPage() {
    const search = document.getElementById('user-search').value.toLowerCase();
    const filtered = adminUsers.filter(u => u.username.toLowerCase().includes(search));
    const totalPages = Math.ceil(filtered.length / itemsPerPage);
    if (currentPage < totalPages) {
        currentPage++;
        renderAdminUsers();
    }
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    // Auth
    document.getElementById('btn-login')?.addEventListener('click', login);
    document.getElementById('btn-register')?.addEventListener('click', register);
    document.getElementById('btn-logout')?.addEventListener('click', logout);

    // Dashboard
    document.getElementById('btn-reset-passkey')?.addEventListener('click', resetPasskey);
    document.getElementById('btn-send-chat')?.addEventListener('click', sendChat);

    // Admin
    document.getElementById('btn-gen-invite')?.addEventListener('click', generateInvite);
    document.getElementById('user-search')?.addEventListener('input', renderAdminUsers);
    document.getElementById('btn-prev-page')?.addEventListener('click', prevPage);
    document.getElementById('btn-next-page')?.addEventListener('click', nextPage);

    // Sort
    document.getElementById('sort-username')?.addEventListener('click', () => sortUsers('username'));
    document.getElementById('sort-role')?.addEventListener('click', () => sortUsers('role'));
    document.getElementById('sort-warnings')?.addEventListener('click', () => sortUsers('warnings'));

    // Init
    checkAuth();
    setInterval(loadChat, 10000);
});
