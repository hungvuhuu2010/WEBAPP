const TXT_PATH = 'apps.txt';
let allApps = [];

const el = {
    loadingOverlay: document.getElementById('loadingOverlay'),
    loadingText: document.getElementById('loadingText'),
    dashboardView: document.getElementById('dashboardView'),
    viewerView: document.getElementById('viewerView'),
    appGrid: document.getElementById('appGrid'),
    appCountBadge: document.getElementById('appCountBadge'),
    searchInput: document.getElementById('searchInput'),
    categoryFilter: document.getElementById('categoryFilter'),
    statusMessage: document.getElementById('statusMessage'),
    reloadTxtBtn: document.getElementById('reloadTxtBtn'),
    txtFileInput: document.getElementById('txtFileInput'),
    backBtn: document.getElementById('backBtn'),
    refreshFrameBtn: document.getElementById('refreshFrameBtn'),
    fullscreenBtn: document.getElementById('fullscreenBtn'),
    openExternalBtn: document.getElementById('openExternalBtn'),
    viewerIcon: document.getElementById('viewerIcon'),
    viewerTitle: document.getElementById('viewerTitle'),
    viewerUrlText: document.getElementById('viewerUrlText'),
    appFrame: document.getElementById('appFrame'),
    frameSpinner: document.getElementById('frameSpinner'),
	viewerHeader: document.getElementById('viewerHeader'),
	hideHeaderBtn: document.getElementById('hideHeaderBtn'),
	floatingToolbarBtn: document.getElementById('floatingToolbarBtn'),
};

function showStatus(msg) {
    if (!msg) {
        el.statusMessage.hidden = true;
        el.statusMessage.textContent = '';
        return;
    }
    el.statusMessage.textContent = msg;
    el.statusMessage.hidden = false;
}

function parseAppsTxt(text) {
    const lines = text.split(/\r?\n/);
    const apps = [];

    for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line || line.startsWith('#')) continue;

        const parts = line.split('|').map(item => item.trim());
        if (parts.length < 3) continue;

        const [name, description, url, icon = '🌐', category = 'Chung'] = parts;
        if (!name || !url) continue;

        apps.push({ name, description, url, icon, category });
    }
    return apps;
}

function updateCategoryOptions() {
    const current = el.categoryFilter.value;
    const categories = [...new Set(allApps.map(app => app.category))];

    el.categoryFilter.innerHTML = '<option value="ALL">Tất cả danh mục</option>';
    categories.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        el.categoryFilter.appendChild(opt);
    });

    if (categories.includes(current)) {
        el.categoryFilter.value = current;
    }
}

function renderApps() {
    const keyword = el.searchInput.value.trim().toLowerCase();
    const category = el.categoryFilter.value;

    const filtered = allApps.filter(app => {
        const matchCat = category === 'ALL' || app.category === category;
        const matchKey = !keyword ||
            app.name.toLowerCase().includes(keyword) ||
            app.description.toLowerCase().includes(keyword) ||
            app.category.toLowerCase().includes(keyword);
        return matchCat && matchKey;
    });

    el.appCountBadge.textContent = `${filtered.length} / ${allApps.length} ứng dụng`;

    if (filtered.length === 0) {
        el.appGrid.innerHTML = `
            <div class="empty-state">
                <p>Không tìm thấy ứng dụng phù hợp.</p>
            </div>
        `;
        return;
    }

    el.appGrid.innerHTML = '';
    filtered.forEach(app => {
        const card = document.createElement('div');
        card.className = 'app-card';
        card.innerHTML = `
            <div class="app-icon"></div>
            <div class="app-details">
                <h3></h3>
                <span class="app-category"></span>
                <p></p>
                <button class="btn btn-primary btn-sm">Mở ứng dụng</button>
            </div>
        `;

        card.querySelector('.app-icon').textContent = app.icon;
        card.querySelector('h3').textContent = app.name;
        card.querySelector('.app-category').textContent = app.category;
        card.querySelector('p').textContent = app.description || 'Không có mô tả.';
        card.querySelector('button').addEventListener('click', () => openApp(app));

        el.appGrid.appendChild(card);
    });
}

async function loadAppsFromServer() {
    el.loadingText.textContent = 'Đang đọc file apps.txt...';
    el.loadingOverlay.hidden = false;
    showStatus('');

    try {
        const res = await fetch(`${TXT_PATH}?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const text = await res.text();
        allApps = parseAppsTxt(text);
        updateCategoryOptions();
        renderApps();
    } catch (err) {
        allApps = [];
        updateCategoryOptions();
        renderApps();
        showStatus('Không tự đọc được apps.txt (thường do mở trực tiếp bằng file://). Hãy chạy qua Live Server / hosting, hoặc bấm "Nạp file .txt" để chọn thủ công.');
    } finally {
        el.loadingOverlay.hidden = true;
    }
}

function openApp(app) {
    el.viewerIcon.textContent = app.icon;
    el.viewerTitle.textContent = app.name;
    el.viewerUrlText.textContent = app.url;
    el.openExternalBtn.href = app.url;

    el.dashboardView.hidden = true;
    el.viewerView.hidden = false;
    el.frameSpinner.hidden = false;

	// Tự động ẩn thanh tiêu đề để full không gian
    el.viewerHeader.classList.add('is-hidden');

    el.appFrame.src = app.url;
}

function closeViewer() {
    if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
    }
    el.appFrame.src = 'about:blank';
    el.viewerView.hidden = true;
    el.dashboardView.hidden = false;
}

// Sự kiện
// Sự kiện tải iframe
if (el.appFrame && el.frameSpinner) {
    el.appFrame.addEventListener('load', function () {
        el.frameSpinner.hidden = true;
    });
} else {
    console.error('Không tìm thấy appFrame hoặc frameSpinner trong index.html');
}

el.backBtn.addEventListener('click', closeViewer);

el.refreshFrameBtn.addEventListener('click', () => {
    const currentSrc = el.appFrame.getAttribute('src');
    if (!currentSrc || currentSrc === 'about:blank') return;

    el.frameSpinner.hidden = false;
    try {
        el.appFrame.contentWindow.location.reload();
    } catch {
        el.appFrame.src = currentSrc;
    }
});

el.fullscreenBtn.addEventListener('click', async () => {
    try {
        if (!document.fullscreenElement) {
            await el.viewerView.requestFullscreen();
        } else {
            await document.exitFullscreen();
        }
    } catch {
        // Bỏ qua nếu trình duyệt chặn fullscreen
    }
});

document.addEventListener('fullscreenchange', () => {
    const isFs = document.fullscreenElement === el.viewerView;
    el.fullscreenBtn.textContent = isFs ? '⤢ Thoát toàn màn hình' : '⛶ Toàn màn hình';
});

el.searchInput.addEventListener('input', renderApps);
el.categoryFilter.addEventListener('change', renderApps);
el.reloadTxtBtn.addEventListener('click', loadAppsFromServer);

el.txtFileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
        const text = await file.text();
        allApps = parseAppsTxt(text);
        updateCategoryOptions();
        renderApps();

        if (allApps.length === 0) {
            showStatus('File đã chọn không có dòng ứng dụng hợp lệ (cần ít nhất: Tên | Mô tả | URL).');
        } else {
            showStatus('');
        }
    } catch {
        showStatus('Không thể đọc nội dung file đã chọn.');
    } finally {
        e.target.value = '';
    }
});

el.floatingToolbarBtn.addEventListener('click', () => {
    el.viewerHeader.classList.remove('is-hidden');
});

el.hideHeaderBtn.addEventListener('click', () => {
    el.viewerHeader.classList.add('is-hidden');
});

// Nhấn phím Esc để bật/tắt thanh tiêu đề khi không ở chế độ toàn màn hình
document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !el.viewerView.hidden && !document.fullscreenElement) {
        el.viewerHeader.classList.toggle('is-hidden');
    }
});

// Khởi chạy
loadAppsFromServer();

