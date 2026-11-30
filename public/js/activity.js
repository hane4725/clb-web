
// =====================================================
// 1. LẤY ID HOẠT ĐỘNG TỪ ĐƯỜNG DẪN
// =====================================================

const urlParams = new URLSearchParams(window.location.search);
const activityId = urlParams.get('id');


// =====================================================
// 2. LẤY CÁC PHẦN TỬ HTML
// =====================================================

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

const userId = '1';

let daDangKy = false;
let hoatDongHienTai = null;


// =====================================================
// 4. HÀM HIỂN THỊ LỖI
// =====================================================

function hienThiLoi(thongBao) {
    activityError.hidden = false;
    activityError.textContent = thongBao;

    if (registerButton) {
        registerButton.disabled = true;
        registerButton.textContent = 'Không thể đăng ký';
    }
}


// =====================================================
// 5. HÀM ĐỊNH DẠNG NGÀY GIỜ
// =====================================================

function dinhDangNgayGio(ngayGio) {
    if (!ngayGio) {
        return 'Chưa cập nhật';
    }

    const date = new Date(ngayGio);

    if (Number.isNaN(date.getTime())) {
        return ngayGio;
    }

    return date.toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}


// =====================================================
// 6. HÀM LẤY THÔNG TIN HOẠT ĐỘNG TỪ API
// =====================================================

async function layThongTinHoatDong() {
    try {
        const response = await fetch(
            `/api/activities/${encodeURIComponent(activityId)}`
        );

        const activity = await response.json();

        if (!response.ok) {
            throw new Error(
                activity.error || 'Không thể tải thông tin hoạt động.'
            );
        }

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

        activityTitle.textContent =
            activity.title || 'Chưa có tên hoạt động';

        activityDescription.textContent =
            activity.description || 'Chưa có mô tả.';

        activityCategory.textContent =
            activity.category || 'Hoạt động CLB';

        activityLocation.textContent =
            activity.location || 'Chưa cập nhật';

        activityStart.textContent =
            dinhDangNgayGio(activity.start_at);

        activityStartFull.textContent =
            dinhDangNgayGio(activity.start_at);

        activityEnd.textContent =
            dinhDangNgayGio(activity.end_at);

        activityCapacity.textContent = capacity;
        activityTotalCapacity.textContent = capacity;
        activityRegistered.textContent = registeredCount;
        activityRemaining.textContent = remainingSeats;

        activityCreator.textContent =
            activity.created_by ?? 'Chưa cập nhật';

        return activity;

    } catch (error) {
        hienThiLoi(error.message);
        console.error('Lỗi lấy thông tin hoạt động:', error);

        return null;
    }
}


// =====================================================
// 7. HÀM KIỂM TRA TRẠNG THÁI ĐĂNG KÝ
// =====================================================

async function kiemTraTrangThaiDangKy() {
    try {
        const response = await fetch('/api/registrations/me', {
            headers: {
                'X-User-Id': userId
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.error || 'Không thể kiểm tra đăng ký.'
            );
        }

        daDangKy = result.data.some(
            item => String(item.id) === String(activityId)
        );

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
}


// =====================================================
// 9. HÀM ĐĂNG KÝ HOẠT ĐỘNG
// =====================================================

async function dangKyHoatDong() {
    const response = await fetch(
        `/api/activities/${encodeURIComponent(activityId)}/registrations`,
        {
            method: 'POST',
            headers: {
                'X-User-Id': userId
            }
        }
    );

    const result = await response.json();

    if (!response.ok) {
        const messages = {
            400: 'Dữ liệu đăng ký không hợp lệ.',
            404: 'Không tìm thấy hoạt động.',
            409: result.error || 'Không thể đăng ký hoạt động này.',
            500: 'Lỗi máy chủ. Vui lòng thử lại sau.'
        };

        throw new Error(
            messages[response.status] ||
            result.error ||
            'Đăng ký hoạt động thất bại!'
        );
    }

    return result;
}


// =====================================================
// 10. HÀM HỦY ĐĂNG KÝ
// =====================================================

async function huyDangKyHoatDong() {
    const response = await fetch(
        `/api/activities/${encodeURIComponent(activityId)}/registrations/me`,
        {
            method: 'DELETE',
            headers: {
                'X-User-Id': userId
            }
        }
    );

    let result = {};

    if (response.status !== 204) {
        const text = await response.text();

        if (text) {
            try {
                result = JSON.parse(text);
            } catch {
                result = {};
            }
        }
    }

    if (!response.ok) {
        throw new Error(
            result.error || 'Hủy đăng ký thất bại!'
        );
    }

    return result;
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

            daDangKy = true;

        } else {
            await huyDangKyHoatDong();

            registrationMessage.textContent =
                'Hủy đăng ký thành công!';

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
    }
});


// =====================================================
// 12. KHỞI TẠO TRANG CHI TIẾT HOẠT ĐỘNG
// =====================================================

async function khoiTaoTrang() {

    if (!activityId || !/^\d+$/.test(activityId)) {
        hienThiLoi('Mã hoạt động không hợp lệ!');
        return;
    }

    registerButton.disabled = true;
    registerButton.textContent = 'Đang tải...';

    const activity = await layThongTinHoatDong();

    if (!activity) {
        return;
    }

    await kiemTraTrangThaiDangKy();
}


// =====================================================
// 13. CHẠY CHƯƠNG TRÌNH
// =====================================================

khoiTaoTrang();
