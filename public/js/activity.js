
// =====================================================
// 1. LẤY ID HOẠT ĐỘNG TỪ ĐƯỜNG DẪN
// =====================================================

const urlParams = new URLSearchParams(window.location.search);
const activityId = urlParams.get('id');
import { api } from './api.js';
import {
    showLoading,
    showError,
    showEmpty,
    showToast,
    formatDateTime,
    formatRemainingSeats,
} from './ui.js';

// =====================================================
// 2. LẤY CÁC PHẦN TỬ HTML
// =====================================================
const activityState = document.getElementById('activity-state');
const activityContent = document.getElementById('activity-content');
const activityTitle = document.getElementById('activity-title');
const activityDescription = document.getElementById('activity-description');
const activityError = document.getElementById('activity-error');

const registerButton = document.getElementById('btn-register');
const registrationMessage = document.getElementById('registration-message');

const activityCategory = document.getElementById('activity-category');
const activityLocation = document.getElementById('activity-location');
const activityStart = document.getElementById('activity-start');
const activityCapacity = document.getElementById('activity-capacity');

const activityCreator = document.getElementById('activity-creator');
const activityStartFull = document.getElementById('activity-start-full');
const activityEnd = document.getElementById('activity-end');
const activityTotalCapacity = document.getElementById('activity-total-capacity');
const activityRegistered = document.getElementById('activity-registered');
const activityRemaining = document.getElementById('activity-remaining');


// =====================================================
// 3. THÔNG TIN NGƯỜI DÙNG THỬ NGHIỆM
// =====================================================


let daDangKy = false;
let hoatDongHienTai = null;


// =====================================================
// 4. HÀM HIỂN THỊ TRẠNG THÁI (LỖI / KHÔNG TÌM THẤY)
// =====================================================

function hienThiTrangThai(thongBao, isEmpty = false) {
    if (activityContent) activityContent.hidden = true;
    if (activityError) activityError.hidden = true;

    if (activityState) {
        if (isEmpty) {
            showEmpty(activityState, thongBao);
        } else {
            showError(activityState, thongBao);
        }

        const backWrap = document.createElement('div');
        backWrap.style.textAlign = 'center';
        backWrap.style.marginTop = '16px';

        const backLink = document.createElement('a');
        backLink.href = 'index.html#activities';
        backLink.className = 'btn btn-outline';
        backLink.textContent = '← Quay lại danh sách hoạt động';

        backWrap.appendChild(backLink);
        activityState.appendChild(backWrap);
    }

    if (registerButton) {
        registerButton.disabled = true;
        registerButton.textContent = 'Không thể đăng ký';
    }
}

// =====================================================
// 5. HÀM LẤY THÔNG TIN HOẠT ĐỘNG TỪ API
// =====================================================
async function layThongTinHoatDong() {
    try {
        const activity = await api(
            'GET',
            `/api/activities/${encodeURIComponent(activityId)}`
        );

        hoatDongHienTai = activity;

        const capacity = Number(activity.capacity) || 0;
        const registeredCount = Number(activity.registered_count) || 0;
        const remainingSeats = Math.max(
            0,
            activity.remaining_seats !== null &&
                activity.remaining_seats !== undefined
                ? Number(activity.remaining_seats)
                : capacity - registeredCount
        );

        activityTitle.textContent = activity.title || 'Chưa có tên hoạt động';
        activityDescription.textContent = activity.description || 'Chưa có mô tả.';
        activityCategory.textContent = activity.category || 'Hoạt động CLB';
        activityLocation.textContent = activity.location || 'Chưa cập nhật';

        activityStart.textContent = formatDateTime(activity.start_at) || 'Chưa cập nhật';
        activityStartFull.textContent = formatDateTime(activity.start_at) || 'Chưa cập nhật';
        activityEnd.textContent = formatDateTime(activity.end_at) || 'Chưa cập nhật';

        activityCapacity.textContent = formatRemainingSeats(capacity, registeredCount);
        activityTotalCapacity.textContent = capacity;
        activityRegistered.textContent = registeredCount;
        activityRemaining.textContent = remainingSeats;
        activityCreator.textContent = activity.created_by ?? 'Chưa cập nhật';

        if (activityState) activityState.replaceChildren();
        if (activityContent) activityContent.hidden = false;

        return activity;
    } catch (error) {
        hienThiTrangThai(error.message, error.status === 404);
        console.error('Lỗi lấy thông tin hoạt động:', error);
        return null;
    }
}

// =====================================================
// 6. HÀM KIỂM TRA TRẠNG THÁI ĐĂNG KÝ
// =====================================================
async function kiemTraTrangThaiDangKy() {
    try {
        const result = await api('GET', '/api/registrations/me');
        const list = Array.isArray(result?.data) ? result.data : [];

        daDangKy = list.some(item => String(item.id) === String(activityId));
        capNhatNutDangKy();
    } catch (error) {
        console.error('Lỗi kiểm tra đăng ký:', error);
        registrationMessage.textContent = error.message;
        registerButton.disabled = true;
    }
}


// =====================================================
// 8. HÀM CẬP NHẬT NÚT ĐĂNG KÝ
// =====================================================

function capNhatNutDangKy() {
    if (!hoatDongHienTai) {
        registerButton.disabled = true;
        return;
    }

    const capacity = Number(hoatDongHienTai.capacity) || 0;

    const registeredCount =
        Number(hoatDongHienTai.registered_count) || 0;

    const remainingSeats = Math.max(
        0,
        hoatDongHienTai.remaining_seats !== null &&
            hoatDongHienTai.remaining_seats !== undefined
            ? Number(hoatDongHienTai.remaining_seats)
            : capacity - registeredCount
    );

    if (daDangKy) {
        registerButton.textContent = 'Hủy đăng ký';
        registerButton.disabled = false;

    } else if (remainingSeats <= 0) {
        registerButton.textContent = 'Đã hết chỗ';
        registerButton.disabled = true;

    } else {
        registerButton.textContent = 'Đăng ký hoạt động';
        registerButton.disabled = false;
    }
    registerButton.classList.toggle('is-registered', daDangKy);
}


// =====================================================
// 9. HÀM ĐĂNG KÝ HOẠT ĐỘNG
// =====================================================

async function dangKyHoatDong() {
    return api('POST', `/api/activities/${encodeURIComponent(activityId)}/registrations`);
}


// =====================================================
// 10. HÀM HỦY ĐĂNG KÝ
// =====================================================

async function huyDangKyHoatDong() {
    return api('DELETE', `/api/activities/${encodeURIComponent(activityId)}/registrations/me`);
}


// =====================================================
// 11. XỬ LÝ KHI BẤM NÚT ĐĂNG KÝ / HỦY ĐĂNG KÝ
// =====================================================

registerButton.addEventListener('click', async function () {
    try {
        registerButton.disabled = true;
        registrationMessage.textContent = '';

        if (!daDangKy) {
            await dangKyHoatDong();

            registrationMessage.textContent =
                'Đăng ký hoạt động thành công!';
            showToast('Đăng ký hoạt động thành công!', 'success');

            daDangKy = true;

        } else {
            await huyDangKyHoatDong();

            registrationMessage.textContent =
                'Hủy đăng ký thành công!';
            showToast('Hủy đăng ký thành công!', 'info');

            daDangKy = false;
        }

        const activity = await layThongTinHoatDong();

        if (activity) {
            capNhatNutDangKy();
        }

    } catch (error) {
        registrationMessage.textContent = error.message;

        console.error('Lỗi thao tác đăng ký:', error);

        registerButton.disabled = false;
        showToast(error.message, 'danger');
    }
});


// =====================================================
// 12. KHỞI TẠO TRANG CHI TIẾT HOẠT ĐỘNG
// =====================================================

async function khoiTaoTrang() {

    if (!activityId || !/^\d+$/.test(activityId)) {
        hienThiTrangThai('Mã hoạt động không hợp lệ!', true);
        return;
    }

    if (activityContent) activityContent.hidden = true;
    if (activityState) showLoading(activityState, 'Đang tải thông tin hoạt động...');

    registerButton.disabled = true;
    registerButton.textContent = 'Đang tải...';

    const activity = await layThongTinHoatDong();
    if (!activity) return;

    await kiemTraTrangThaiDangKy();
}


// =====================================================
// 13. CHẠY CHƯƠNG TRÌNH
// =====================================================

khoiTaoTrang();
