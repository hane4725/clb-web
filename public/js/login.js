/**
 * UHL ACTIVE - Logic trang Đăng nhập (Tuần 4 - Bước 7 & Issue #31)
 * Căn cứ: README.md dòng 430 ("login.html: mới làm giao diện, tuần 5 mới nối xác thực")
 * Quy tắc an toàn: Tuyệt đối KHÔNG dùng innerHTML (DoD dòng 451 chống XSS).
 */

import { showError, showSuccess, showToast } from './ui.js';

document.addEventListener('DOMContentLoaded', () => {
    const loginForm = document.getElementById('login-form');
    const alertContainer = document.getElementById('login-alert');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const submitBtn = document.getElementById('btn-submit');

    if (!loginForm) return;

    loginForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = emailInput.value.trim();
        const password = passwordInput.value.trim();

        // 1. Kiểm tra validation cơ bản phía client
        if (!email) {
            showError(alertContainer, 'Vui lòng nhập địa chỉ email của bạn.');
            emailInput.focus();
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            showError(alertContainer, 'Định dạng email không hợp lệ (Ví dụ: sv@uhl.edu.vn).');
            emailInput.focus();
            return;
        }

        if (!password) {
            showError(alertContainer, 'Vui lòng nhập mật khẩu của bạn.');
            passwordInput.focus();
            return;
        }

        if (password.length < 6) {
            showError(alertContainer, 'Mật khẩu phải có độ dài tối thiểu 6 ký tự.');
            passwordInput.focus();
            return;
        }

        // 2. Phản hồi giao diện Tuần 4 (Chuẩn bị sẵn sàng cho Tuần 5 kết nối JWT)
        submitBtn.disabled = true;
        submitBtn.textContent = 'Đang xử lý...';

        setTimeout(() => {
            showSuccess(alertContainer, `Xin chào ${email}! Giao diện đăng nhập đã sẵn sàng kết nối API xác thực JWT ở Tuần 5.`);
            showToast('Giao diện login.html hoạt động tốt!', 'success', 3500);

            submitBtn.disabled = false;
            submitBtn.textContent = 'Đăng nhập hệ thống';
        }, 400);
    });
});