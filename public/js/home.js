/**
 * UHL ACTIVE - Home Page Logic (Sprint 2 - Tuần 2)
 * Căn cứ: Bước 6 Tuần 2 (Gọi fetch('/api/health') và hiển thị kết quả)
 * Quy tắc an toàn: Không dùng innerHTML với dữ liệu động, dùng textContent chống XSS.
 */
import { api } from './api.js';
import { showLoading, showError, showEmpty, renderPagination } from './ui.js';
// Hàm gọi API Health Check của máy chủ Node.js
async function checkServerHealth() {
  const dotEl = document.getElementById('health-dot');
  const pulseEl = document.getElementById('health-pulse');
  const statusTitleEl = document.getElementById('health-status-title');
  const statusDescEl = document.getElementById('health-status-desc');
  const uptimeValEl = document.getElementById('metric-uptime');
  const timeValEl = document.getElementById('metric-time');
  const btnRefresh = document.getElementById('btn-refresh-health');



  // Đặt trạng thái đang tải (Loading state)
  if (statusTitleEl) statusTitleEl.textContent = 'Đang kiểm tra kết nối API...';
  if (statusDescEl) statusDescEl.textContent = 'Đang gửi request GET /api/health tới máy chủ Node.js...';
  if (dotEl) {
    dotEl.className = 'health-dot';
    dotEl.style.background = '#f59e0b'; // Màu cam chờ
  }
  if (btnRefresh) {
    btnRefresh.disabled = true;
    btnRefresh.textContent = '⏳ Đang kiểm tra...';
  }

  try {
    const startTime = performance.now();
    const res = await fetch('/api/health', {
      headers: { 'Accept': 'application/json' },
      cache: 'no-cache'
    });
    const duration = Math.round(performance.now() - startTime);

    if (!res.ok) {
      throw new Error(`Máy chủ phản hồi mã lỗi HTTP: ${res.status}`);
    }

    const data = await res.json();

    // Hiển thị kết quả thành công
    if (dotEl) {
      dotEl.className = 'health-dot healthy';
      dotEl.style.background = '';
    }
    if (pulseEl) pulseEl.style.display = 'block';

    if (statusTitleEl) {
      statusTitleEl.textContent = 'Hệ thống máy chủ hoạt động tốt';
    }

    if (statusDescEl) {
      statusDescEl.textContent = `${data.message || 'Node.js Web Server phản hồi 200 OK'} · Độ trễ: ${duration}ms`;
    }

    // Hiển thị các thông số chi tiết
    if (uptimeValEl) {
      const uptimeSec = data.uptime || 0;
      const hours = Math.floor(uptimeSec / 3600);
      const minutes = Math.floor((uptimeSec % 3600) / 60);
      const seconds = uptimeSec % 60;
      uptimeValEl.textContent = `${hours}h ${minutes}m ${seconds}s`;
    }

    if (timeValEl) {
      const date = data.timestamp ? new Date(data.timestamp) : new Date();
      timeValEl.textContent = date.toLocaleTimeString('vi-VN');
    }

    console.log('✅ [Health Check OK]:', data);

  } catch (error) {
    console.error('❌ [Health Check Failed]:', error);

    // Hiển thị trạng thái lỗi
    if (dotEl) {
      dotEl.className = 'health-dot error';
      dotEl.style.background = '#ef4444';
    }
    if (pulseEl) pulseEl.style.display = 'none';

    if (statusTitleEl) {
      statusTitleEl.textContent = 'Mất kết nối tới Server Node.js';
    }

    if (statusDescEl) {
      statusDescEl.textContent = 'Không thể gọi GET /api/health. Hãy kiểm tra server đã chạy lệnh "npm run dev" chưa.';
    }

    if (uptimeValEl) uptimeValEl.textContent = 'N/A';
    if (timeValEl) timeValEl.textContent = '--:--:--';
  } finally {
    if (btnRefresh) {
      btnRefresh.disabled = false;
      btnRefresh.textContent = '🔄 Làm mới';
    }
  }
}

// Khởi chạy khi DOM sẵn sàng
document.addEventListener('DOMContentLoaded', () => {
  // 1. Chạy Health Check ngay khi vào trang
  checkServerHealth();

  // 2. Gắn sự kiện nút bấm Làm mới Health Check
  const btnRefresh = document.getElementById('btn-refresh-health');
  if (btnRefresh) {
    btnRefresh.addEventListener('click', checkServerHealth);
  }

  // 3. Xử lý tương tác các nút bộ lọc Thể loại
  const pills = document.querySelectorAll('.pill-btn');
  pills.forEach((pill) => {
    pill.addEventListener('click', () => {
      pills.forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');

      const category = pill.getAttribute('data-category');
      const keyword = category === 'all' ? '' : pill.textContent.trim();

      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.value = keyword;
      }
      updateUrlParams(keyword, 1);
      loadActivities(keyword, 1);
    });
  });

  // ==========================================
  // 4. XỬ LÝ DANH SÁCH HOẠT ĐỘNG, TÌM KIẾM & PHÂN TRANG ([FE-03])
  // ==========================================
  const searchBtn = document.getElementById('btn-search');
  const searchInput = document.getElementById('search-input');
  const activityGrid = document.getElementById('activity-grid') || document.querySelector('.activity-grid');
  const paginationWrapper = document.getElementById('pagination-wrapper') || document.querySelector('.pagination-wrapper');
  const sectionCount = document.getElementById('section-count') || document.querySelector('.section-count');

  const LIMIT = 6;

  const cardThemes = [
    { bg: 'linear-gradient(135deg, #fecdd3, #fda4af)', icon: '🩸', tagClass: 'tag-volunteer', tagName: 'Tình nguyện' },
    { bg: 'linear-gradient(135deg, #bae6fd, #7dd3fc)', icon: '💻', tagClass: 'tag-tech', tagName: 'Học thuật' },
    { bg: 'linear-gradient(135deg, #a7f3d0, #6ee7b7)', icon: '⚽', tagClass: 'tag-sports', tagName: 'Hoạt động' },
    { bg: 'linear-gradient(135deg, #ddd6fe, #c4b5fd)', icon: '🌱', tagClass: 'tag-volunteer', tagName: 'Cộng đồng' },
    { bg: 'linear-gradient(135deg, #fef08a, #fde047)', icon: '💡', tagClass: 'tag-tech', tagName: 'Sáng tạo' },
    { bg: 'linear-gradient(135deg, #fed7aa, #fdba74)', icon: '🎸', tagClass: 'tag-sports', tagName: 'Văn hóa' }
  ];

  function getCardTheme(item, index) {
    const title = (item.title || '').toLowerCase();
    if (title.includes('học thuật') || title.includes('hội thảo') || title.includes('workshop')) {
      return { bg: 'linear-gradient(135deg, #bae6fd, #7dd3fc)', icon: '💻', tagClass: 'tag-tech', tagName: 'Học thuật' };
    }
    if (title.includes('thể thao') || title.includes('bóng đá') || title.includes('cờ vua')) {
      return { bg: 'linear-gradient(135deg, #a7f3d0, #6ee7b7)', icon: '⚽', tagClass: 'tag-sports', tagName: 'Thể thao' };
    }
    if (title.includes('tình nguyện') || title.includes('hiến máu') || title.includes('chủ nhật xanh')) {
      return { bg: 'linear-gradient(135deg, #fecdd3, #fda4af)', icon: '🩸', tagClass: 'tag-volunteer', tagName: 'Tình nguyện' };
    }
    if (title.includes('văn hóa') || title.includes('nhạc') || title.includes('acoustic') || title.includes('dạ hội')) {
      return { bg: 'linear-gradient(135deg, #fed7aa, #fdba74)', icon: '🎸', tagClass: 'tag-sports', tagName: 'Văn hóa' };
    }
    if (title.includes('kỹ năng') || title.includes('lãnh đạo') || title.includes('tư vấn') || title.includes('hướng nghiệp')) {
      return { bg: 'linear-gradient(135deg, #fef08a, #fde047)', icon: '💡', tagClass: 'tag-tech', tagName: 'Kỹ năng' };
    }
    return cardThemes[index % cardThemes.length];
  }

  function formatDateTime(startStr, endStr) {
    if (!startStr) return 'Đang cập nhật thời gian';
    const start = new Date(startStr);
    if (isNaN(start.getTime())) return startStr;

    const datePart = start.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const startTime = start.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });

    if (endStr) {
      const end = new Date(endStr);
      if (!isNaN(end.getTime())) {
        const endTime = end.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
        return `${datePart} · ${startTime} - ${endTime}`;
      }
    }
    return `${datePart} · ${startTime}`;
  }

  function updateUrlParams(q, page) {
    const params = new URLSearchParams(window.location.search);
    if (q) {
      params.set('q', q);
    } else {
      params.delete('q');
    }
    params.set('page', page);
    window.history.pushState({ q, page }, '', `${window.location.pathname}?${params.toString()}`);
  }

  async function loadActivities(q = '', page = 1) {
    if (!activityGrid) return;

    // 1. Trạng thái Đang tải
    showLoading(activityGrid, 'Đang tải danh sách hoạt động...');
    if (paginationWrapper) paginationWrapper.replaceChildren();

    try {
      const { data: items, pagination } = await api('GET', `/api/activities?q=${encodeURIComponent(q)}&page=${page}&limit=${LIMIT}`);

      if (sectionCount) {
        sectionCount.textContent = `Hiển thị ${items.length} / ${pagination.total} hoạt động`;
      }

      // 2. Trạng thái Không tìm thấy hoạt động nào
      if (items.length === 0) {
        const emptyMsg = q
          ? `Không tìm thấy hoạt động nào khớp với từ khóa "${q}". Vui lòng thử lại.`
          : 'Hiện tại chưa có hoạt động nào trong hệ thống.';
        showEmpty(activityGrid, emptyMsg);
        return;
      }

      // Xóa nội dung cũ trong lưới hoạt động một cách an toàn
      activityGrid.replaceChildren();

      // Render từng thẻ Card bằng DOM an toàn (Triệt tiêu 100% nguy cơ XSS)
      items.forEach((item, index) => {
        const theme = getCardTheme(item, index);
        const timeStr = formatDateTime(item.start_at, item.end_at);
        const capacity = Number(item.capacity ?? 0);
        const remaining = Number(item.remaining_seats ?? Math.max(0, capacity - Number(item.registered_count ?? 0)));

        // 1. Thẻ article bọc ngoài
        const card = document.createElement('article');
        card.className = 'activity-card';
        card.style.cursor = 'pointer';
        card.addEventListener('click', () => {
          window.location.href = `activity.html?id=${item.id}`;
        });

        // 2. Banner và Icon phía trên
        const imgWrapper = document.createElement('div');
        imgWrapper.className = 'card-img-wrapper';
        imgWrapper.style.background = theme.bg;

        const iconEl = document.createElement('div');
        iconEl.style.fontSize = '60px';
        iconEl.style.textAlign = 'center';
        iconEl.style.lineHeight = '180px';
        iconEl.textContent = theme.icon;

        const badge = document.createElement('span');
        badge.className = `card-badge ${theme.tagClass}`;
        badge.textContent = item.category || theme.tagName;

        imgWrapper.appendChild(iconEl);
        imgWrapper.appendChild(badge);
        card.appendChild(imgWrapper);

        // 3. Phần thân Card
        const cardBody = document.createElement('div');
        cardBody.className = 'card-body';

        // Tiêu đề hoạt động (DÙNG textContent CHỐNG XSS)
        const titleEl = document.createElement('h3');
        titleEl.className = 'card-title';
        titleEl.textContent = item.title;
        cardBody.appendChild(titleEl);

        // Danh sách thông tin (Địa điểm, Thời gian)
        const metaList = document.createElement('div');
        metaList.className = 'card-meta-list';

        // Thông tin địa điểm
        const locItem = document.createElement('div');
        locItem.className = 'meta-item';
        const locIcon = document.createElement('span');
        locIcon.className = 'meta-icon';
        locIcon.textContent = '📍 ';
        const locText = document.createElement('span');
        locText.textContent = item.location || 'Đang cập nhật địa điểm';
        locItem.appendChild(locIcon);
        locItem.appendChild(locText);
        metaList.appendChild(locItem);

        // Thông tin thời gian
        const timeItem = document.createElement('div');
        timeItem.className = 'meta-item';
        const timeIcon = document.createElement('span');
        timeIcon.className = 'meta-icon';
        timeIcon.textContent = '⏰ ';
        const timeText = document.createElement('span');
        timeText.textContent = timeStr;
        timeItem.appendChild(timeIcon);
        timeItem.appendChild(timeText);
        metaList.appendChild(timeItem);

        cardBody.appendChild(metaList);

        // 4. Phần chân Card (Số chỗ và nút Xem chi tiết)
        const cardFooter = document.createElement('div');
        cardFooter.className = 'card-footer';

        const capBadge = document.createElement('div');
        capBadge.className = 'capacity-badge';
        const capIcon = document.createElement('span');
        capIcon.textContent = '👥 ';
        const capText = document.createElement('span');
        capText.textContent = `Còn ${remaining} / ${capacity} chỗ`;
        capBadge.appendChild(capIcon);
        capBadge.appendChild(capText);

        const detailLink = document.createElement('a');
        detailLink.href = `activity.html?id=${item.id}`;
        detailLink.className = 'btn-detail-link';
        detailLink.textContent = 'Xem chi tiết →';
        detailLink.addEventListener('click', (e) => e.stopPropagation());

        cardFooter.appendChild(capBadge);
        cardFooter.appendChild(detailLink);
        cardBody.appendChild(cardFooter);

        // Gắn card vào lưới giao diện
        card.appendChild(cardBody);
        activityGrid.appendChild(card);
      });

      // Vẽ thanh phân trang bằng hàm dùng chung từ ui.js
      renderPagination(paginationWrapper, {
        currentPage: pagination.page,
        totalPages: pagination.totalPages,
        onPageChange: (newPage) => {
          updateUrlParams(q, newPage);
          loadActivities(q, newPage);
        }
      });

    } catch (error) {
      console.error('Lỗi tải danh sách hoạt động:', error);
      if (sectionCount) sectionCount.textContent = 'Lỗi tải dữ liệu';
      showError(activityGrid, error.message || 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.');
    }
  }

  if (searchBtn && searchInput) {
    const triggerSearch = () => {
      const keyword = searchInput.value.trim();
      updateUrlParams(keyword, 1);
      loadActivities(keyword, 1);
    };

    searchBtn.addEventListener('click', triggerSearch);

    searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        triggerSearch();
      }
    });
  }

  // Hỗ trợ nút Back / Forward trên trình duyệt đồng bộ lại danh sách theo URL
  window.addEventListener('popstate', () => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q') || '';
    const page = Number(params.get('page')) || 1;
    if (searchInput) searchInput.value = q;
    loadActivities(q, page);
  });

  // Khởi chạy lần đầu khi mở trang
  const initialUrlParams = new URLSearchParams(window.location.search);
  const initialQ = initialUrlParams.get('q') || '';
  const initialPage = Number(initialUrlParams.get('page')) || 1;

  if (searchInput) searchInput.value = initialQ;
  loadActivities(initialQ, initialPage);
});
