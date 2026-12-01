/**
 * UHL ACTIVE - Admin Create / Edit Activity Logic (Tuần 4 - FE-05)
 * Căn cứ: README.md dòng 429 & Definition of Done Sprint 4
 * Quy tắc an toàn: 0 innerHTML, chỉ dùng createElement, textContent, replaceChildren.
 */

import { api } from './api.js';
import {
  parseQueryParams,
  validateActivityForm,
  showLoading,
  showError,
  showToast,
} from './ui.js';

const { id } = parseQueryParams();
const isEditMode = id !== undefined && id !== '';

const pageTitle = document.getElementById('page-title');
const pageSubtitle = document.getElementById('page-subtitle');
const formAlert = document.getElementById('form-alert');
const form = document.getElementById('activity-form');
const submitBtn = document.getElementById('submit-btn');

/**
 * Chuyển chuỗi ngày giờ từ API sang giá trị hợp lệ của input datetime-local
 *
 * @param {string} isoString - Chuỗi thời gian từ API
 * @returns {string} - Chuỗi dạng YYYY-MM-DDTHH:mm
 */
function toDateTimeLocalValue(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Hiển thị thông báo lỗi tải biểu mẫu kèm nút quay về danh sách quản trị
 *
 * @param {string} message - Nội dung lỗi cần hiển thị
 */
function showLoadError(message) {
  form.style.display = 'none';
  showError(formAlert, message);

  const backWrap = document.createElement('div');
  backWrap.style.marginTop = '14px';

  const backLink = document.createElement('a');
  backLink.href = 'admin.html';
  backLink.className = 'btn btn-outline';
  backLink.textContent = '← Quay lại danh sách quản trị';

  backWrap.appendChild(backLink);
  formAlert.appendChild(backWrap);
}

/**
 * Tải thông tin hoạt động cũ khi ở chế độ Chỉnh sửa
 */
async function initEditMode() {
  if (!isEditMode) return;

  if (!/^\d+$/.test(id)) {
    pageTitle.textContent = 'Chỉnh sửa hoạt động';
    pageSubtitle.textContent = 'Không thể tải thông tin hoạt động';
    showLoadError('Mã hoạt động không hợp lệ!');
    return;
  }

  pageTitle.textContent = 'Chỉnh sửa hoạt động';
  pageSubtitle.textContent = `Cập nhật thông tin cho hoạt động #${id}`;
  form.style.display = 'none';
  showLoading(formAlert, 'Đang tải thông tin hoạt động...');

  try {
    const item = await api('GET', `/api/activities/${encodeURIComponent(id)}`);

    form.title.value = item.title || '';
    form.description.value = item.description || '';
    form.location.value = item.location || '';
    form.start_time.value = toDateTimeLocalValue(item.start_at || item.start_time);
    form.end_time.value = toDateTimeLocalValue(item.end_at || item.end_time);
    form.capacity.value = item.capacity ?? '';

    formAlert.replaceChildren();
    form.style.display = 'block';
  } catch (err) {
    showLoadError(err.message || 'Không tìm thấy dữ liệu hoạt động.');
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  formAlert.replaceChildren();

  const rawData = {
    title: form.title.value.trim(),
    description: form.description.value.trim(),
    location: form.location.value.trim(),
    start_time: form.start_time.value,
    end_time: form.end_time.value,
    capacity: Number(form.capacity.value),
  };

  // Validate bổ sung bằng hàm dùng chung trong ui.js
  const { valid, errors } = validateActivityForm(rawData);
  if (!rawData.location) {
    errors.location = 'Vui lòng nhập địa điểm tổ chức.';
  }

  if (!valid || Object.keys(errors).length > 0) {
    const firstErrorMsg = Object.values(errors)[0];
    showError(formAlert, firstErrorMsg);
    return;
  }

  const apiPayload = {
    title: rawData.title,
    description: rawData.description,
    location: rawData.location,
    start_at: rawData.start_time,
    end_at: rawData.end_time,
    capacity: rawData.capacity,
  };

  submitBtn.disabled = true;
  submitBtn.textContent = 'Đang lưu...';

  try {
    if (isEditMode) {
      await api('PATCH', `/api/activities/${encodeURIComponent(id)}`, apiPayload);
      showToast('Cập nhật hoạt động thành công!', 'success');
    } else {
      await api('POST', '/api/activities', apiPayload);
      showToast('Tạo hoạt động mới thành công!', 'success');
    }

    setTimeout(() => {
      window.location.href = 'admin.html';
    }, 600);
  } catch (err) {
    showError(formAlert, err.message || 'Có lỗi xảy ra khi lưu hoạt động.');
    submitBtn.disabled = false;
    submitBtn.textContent = 'Lưu hoạt động';
  }
});

initEditMode();
