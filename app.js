/*
 * CÁC HÀM THAY THẾ/BỔ SUNG CHO app.js
 * Mô hình: mở website thật bằng liên kết target="_blank", không dùng iframe.
 * Định dạng apps.txt: Tên | Mô tả | URL | Icon | Danh mục
 */

let apps = [];

// Đọc và phân tích nội dung apps.txt
function parseAppsTxt(content) {
    return content
        .split(/\r?\n/)
        .map(line => line.trim())
        .filter(line => line && !line.startsWith('#'))
        .map(line => {
            const parts = line.split('|').map(part => part.trim());
            if (parts.length < 5) return null;

            const [name, description, rawUrl, icon, category] = parts;
            try {
                const url = new URL(rawUrl);
                if (!['http:', 'https:'].includes(url.protocol)) return null;
                return { name, description, url: url.href, icon, category };
            } catch {
                return null;
            }
        })
        .filter(Boolean);
}

// Tải danh sách từ apps.txt cùng thư mục với index.html
async function loadApps() {
    const status = document.getElementById('statusMessage');
    const grid = document.getElementById('appGrid');

    try {
        const response = await fetch(`apps.txt?t=${Date.now()}`, { cache: 'no-store' });
        if (!response.ok) throw new Error(`Không tải được apps.txt (${response.status})`);

        apps = parseAppsTxt(await response.text());
        renderApps();
        showStatus(apps.length ? '' : 'Không tìm thấy ứng dụng hợp lệ trong apps.txt.');
    } catch (error) {
        apps = [];
        renderApps();
        showStatus('Không thể tải apps.txt. Hãy kiểm tra máy chủ hoặc dùng nút “Nạp file .txt”.');
        console.error(error);
    }
}

// Hiển thị danh sách shortcut; nhấn thẻ sẽ mở trang thật ở tab mới
function renderApps() {
    const grid = document.getElementById('appGrid');
    updateCategoryFilter();
    const search = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const category = document.getElementById('categoryFilter')?.value || 'ALL';

    const filtered = apps.filter(app => {
        const matchesSearch = `${app.name} ${app.description} ${app.category}`
            .toLowerCase().includes(search);
        return matchesSearch && (category === 'ALL' || app.category === category);
    });

    document.getElementById('appCountBadge').textContent = `${apps.length} ứng dụng`;

    if (!filtered.length) {
        grid.innerHTML = '<div class="empty-state">Không tìm thấy ứng dụng phù hợp.</div>';
        return;
    }

    grid.innerHTML = filtered.map(app => `
        <a class="app-card"
           style="color:inherit;text-decoration:none"
           href="${escapeHtml(app.url)}"
           target="_blank"
           rel="noopener noreferrer"
           title="Mở ${escapeHtml(app.name)} trong tab mới">
            <span class="app-icon">${escapeHtml(app.icon)}</span>
            <div class="app-details">
                <h3>${escapeHtml(app.name)}</h3>
                <span class="app-category">${escapeHtml(app.category)}</span>
                <p>${escapeHtml(app.description)}</p>
            </div>
        </a>
    `).join('');

}

// Cập nhật danh mục từ dữ liệu apps.txt, giữ lựa chọn hiện tại nếu còn tồn tại
function updateCategoryFilter() {
    const select = document.getElementById('categoryFilter');
    if (!select) return;

    const current = select.value || 'ALL';
    const categories = [...new Set(apps.map(app => app.category))].sort((a, b) => a.localeCompare(b, 'vi'));

    select.innerHTML = '<option value="ALL">Tất cả danh mục</option>' +
        categories.map(category =>
            `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
        ).join('');

    select.value = categories.includes(current) ? current : 'ALL';
}

// Nạp danh sách từ file .txt do người dùng chọn trên máy
async function handleTxtFile(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
        apps = parseAppsTxt(await file.text());
        updateCategoryFilter();
        renderApps();
        showStatus(`Đã nạp ${apps.length} ứng dụng từ ${file.name}.`);
    } catch (error) {
        showStatus('Không đọc được file đã chọn.');
        console.error(error);
    }
    event.target.value = '';
}

function showStatus(message) {
    const status = document.getElementById('statusMessage');
    if (!status) return;
    status.textContent = message;
    status.hidden = !message;
}

// Mã hóa nội dung trước khi đưa vào HTML
function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
}

// Khởi tạo sự kiện cho Dashboard shortcut
function initShortcutDashboard() {
    document.getElementById('searchInput')?.addEventListener('input', renderApps);
    document.getElementById('categoryFilter')?.addEventListener('change', renderApps);
    document.getElementById('reloadTxtBtn')?.addEventListener('click', loadApps);
    document.getElementById('txtFileInput')?.addEventListener('change', handleTxtFile);

    // Ẩn giao diện iframe cũ nếu vẫn còn trong index.html
    const viewer = document.getElementById('viewerView');
    if (viewer) viewer.hidden = true;
    const dashboard = document.getElementById('dashboardView');
    if (dashboard) dashboard.hidden = false;

    loadApps();
}

document.addEventListener('DOMContentLoaded', initShortcutDashboard);
