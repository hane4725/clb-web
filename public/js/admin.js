/**
 * UHL ACTIVE - Admin Activities List Logic (Tuần 4 - FE-05)
 * Căn cứ: README.md dòng 429 & Definition of Done Sprint 4
 * Quy tắc an toàn: 0 innerHTML, chỉ dùng createElement, textContent, replaceChildren.
 */

import { api } from './api.js';
import {
  showLoading,
  showError,
  showEmpty,
  showToast,
  renderPagination,
  formatDateTime,
  buildQueryString,
  parseQueryParams,
} from './ui.js';

const statusContainer = document.getElementById('status-container');
const tableContainer = document.getElementById('table-container');
const tbody = document.getElementById('activities-tbody');
const paginationContainer = document.getElementById('pagination-container');

const searchForm = document.getElementById('admin-search-form');
const searchInput = document.getElementById('admin-search-input');
const searchResetBtn = document.getElementById('admin-search-reset');

const initialParams = parseQueryParams();
let currentPage = Math.max(1, parseInt(initialParams.page || '1', 10) || 1);
let currentQuery = (initialParams.q || '').trim();
const limit = 10;

if (searchInput && currentQuery) {
  searchInput.value = currentQuery;
}

/**
 * Đồng bộ trạng thái tìm kiếm và trang hiện tại lên URL trình duyệt
 */
function syncUrlState() {
  const urlQuery = buildQueryString({
    q: currentQuery,
    page: currentPage > 1 ? currentPage : '',
  });
  const nextUrl = `${window.location.pathname}${urlQuery}`;
  window.history.replaceState(null, '', nextUrl);
}

/**
 * Cập nhật hiển thị nút "Xóa lọc" theo trạng thái từ khóa
 */
function updateResetButton() {
  if (searchResetBtn) {
    searchResetBtn.hidden = currentQuery === '';
  }
}

/**
 * Tải danh sách hoạt động cho bảng quản trị theo từ khóa và trang
 *
 * @param {number} [page=1] - Trang cần tải
 */
async function loadActivities(page = 1) {
  currentPage = Math.max(1, page);
  updateResetButton();
  syncUrlState();

  tableContainer.style.display = 'none';
  paginationContainer.replaceChildren();
  paginationContainer.style.display = 'none';
  showLoading(statusContainer, 'Đang tải danh sách hoạt động...');

  try {
    const query = buildQueryString({ q: currentQuery, page: currentPage, limit });
    const res = await api('GET', `/api/activities${query}`);

    const items = Array.isArray(res) ? res : (res.data || res.activities || []);
    const totalPages = Math.max(1, Number(res.pagination?.totalPages || res.totalPages || 1));

    // Nếu vừa xóa mục cuối cùng ở trang > 1, tự động lùi về trang hợp lệ trước đó
    if (items.length === 0 && currentPage > 1) {
      await loadActivities(Math.min(currentPage - 1, totalPages));
      return;
    }

    if (items.length === 0) {
      const emptyMsg = currentQuery
        ? `Không tìm thấy hoạt động nào khớp với từ khóa "${currentQuery}".`
        : 'Chưa có hoạt động nào trong hệ thống.';
      showEmpty(statusContainer, emptyMsg);
      return;
    }

    statusContainer.replaceChildren();
    tableContainer.style.display = 'block';
    renderRows(items);

    renderPagination(paginationContainer, {
      currentPage,
      totalPages,
      onPageChange: (newPage) => loadActivities(newPage),
    });
  } catch (err) {
    showError(statusContainer, err.message || 'Không thể tải danh sách hoạt động.');
  }
}

/**
 * Vẽ các dòng dữ liệu hoạt động bằng DOM thuần (chống XSS)
 *
 * @param {Array<Object>} items - Danh sách hoạt động từ API
 */
function renderRows(items) {
  const fragment = document.createDocumentFragment();

  items.forEach((item) => {
    const tr = document.createElement('tr');

    // Cột ID
    const tdId = document.createElement('td');
    tdId.textContent = String(item.id).padStart(2, '0');

    // Cột Tên hoạt động
    const tdTitle = document.createElement('td');
    tdTitle.style.fontWeight = '600';
    const titleLink = document.createElement('a');
    titleLink.href = `activity.html?id=${encodeURIComponent(item.id)}`;
    titleLink.textContent = item.title || 'Chưa có tên hoạt động';
    titleLink.style.color = 'inherit';
    titleLink.style.textDecoration = 'none';
    tdTitle.appendChild(titleLink);

    // Cột Thời gian tổ chức (API trả về start_at)
    const tdTime = document.createElement('td');
    tdTime.textContent = formatDateTime(item.start_at || item.start_time) || 'Chưa cập nhật';

    // Cột Số người đăng ký (vd: 32/50)
    const tdSeats = document.createElement('td');
    const registered = item.registered_count ?? item.registeredCount ?? 0;
    const capacity = item.capacity ?? item.max_participants ?? 0;
    tdSeats.textContent = `${registered}/${capacity}`;

    // Cột Thao tác (Sửa & Xóa)
    const tdActions = document.createElement('td');
    const actionGroup = document.createElement('div');
    actionGroup.className = 'action-group';

    const editBtn = document.createElement('a');
    editBtn.href = `admin-edit.html?id=${encodeURIComponent(item.id)}`;
    editBtn.className = 'btn btn-sm btn-edit';
    editBtn.textContent = '✏️ Sửa';

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-sm btn-danger';
    deleteBtn.textContent = '🗑️ Xóa';
    deleteBtn.addEventListener('click', () => handleDelete(item, deleteBtn));

    actionGroup.append(editBtn, deleteBtn);
    tdActions.appendChild(actionGroup);

    tr.append(tdId, tdTitle, tdTime, tdSeats, tdActions);
    fragment.appendChild(tr);
  });

  tbody.replaceChildren(fragment);
}

/**
 * Xử lý xóa hoạt động sau khi xác nhận
 *
 * @param {Object} item - Đối tượng hoạt động
 * @param {HTMLButtonElement} btn - Nút xóa được bấm
 */
async function handleDelete(item, btn) {
  const confirmed = window.confirm(
    `Bạn có chắc chắn muốn xóa hoạt động "${item.title}" không?`
  );
  if (!confirmed) return;

  btn.disabled = true;
  try {
    await api('DELETE', `/api/activities/${encodeURIComponent(item.id)}`);
    showToast('Đã xóa hoạt động thành công!', 'success');
    await loadActivities(currentPage);
  } catch (err) {
    showToast(err.message || 'Xóa hoạt động thất bại.', 'danger');
    btn.disabled = false;
  }
}

if (searchForm) {
  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    currentQuery = searchInput ? searchInput.value.trim() : '';
    loadActivities(1);
  });
}

if (searchInput) {
  searchInput.addEventListener('input', () => {
    if (searchInput.value.trim() === '' && currentQuery !== '') {
      currentQuery = '';
      loadActivities(1);
    }
  });
}

if (searchResetBtn) {
  searchResetBtn.addEventListener('click', () => {
    if (searchInput) {
      searchInput.value = '';
      searchInput.focus();
    }
    currentQuery = '';
    loadActivities(1);
  });
}

loadActivities(currentPage);
