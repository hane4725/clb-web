# Ma trận phân quyền hệ thống UHL Active

> **Tài liệu:** `docs/phan-quyen.md` (Sprint 5 · Issue `#42` `[PM-01]` · Ref `#9`)  
> **Căn cứ:** `README.md` mục 10 (dòng 469, 471, 473, 474, 491, 495), `db/001_init.sql` (`users.role`), `docs/yeu-cau.md` (F1–F5)  
> **Nguyên tắc cốt lõi:** Phân quyền được kiểm tra bắt buộc ở **Backend (`requireAuth`)**, tuyệt đối **không tin dữ liệu hay trạng thái nút bấm từ Frontend**.

---

## 1. Định nghĩa các vai trò trong hệ thống

Căn cứ cột `role ENUM('ADMIN', 'MEMBER')` trong bảng `users` (`db/001_init.sql`):

| Vai trò | Mã `role` trong CSDL / JWT | Mô tả nghiệp vụ |
| --- | --- | --- |
| **Khách** | *(Không có token)* | Người chưa đăng nhập hoặc token hết hạn/không hợp lệ. Chỉ được xem thông tin công khai và đăng nhập. |
| **Thành viên** | `MEMBER` | Sinh viên/thành viên CLB. Được xem hoạt động, tự đăng ký/hủy đăng ký, xem lịch sử của bản thân và nộp minh chứng tham gia cho chính mình. |
| **Quản trị CLB** | `ADMIN` | Ban chủ nhiệm/Quản trị viên. Được toàn quyền quản lý hoạt động (tạo, sửa, xóa), xem danh sách sinh viên đã đăng ký và duyệt/từ chối minh chứng. |

---

## 2. Quy ước trạng thái cho phép & mã lỗi HTTP

| Ký hiệu trong ma trận | Ý nghĩa | Mã HTTP trả về |
| --- | --- | --- |
| **Được** | Vai trò được phép thực hiện chức năng / gọi API | `200`, `201`, `204` *(hoặc lỗi nghiệp vụ `400`, `404`, `409`)* |
| **Không (401)** | Chưa đăng nhập, thiếu header `Authorization: Bearer <token>`, hoặc token sai/hết hạn | `401 Unauthorized` |
| **Không (403)** | Đã đăng nhập hợp lệ nhưng sai vai trò hoặc cố thao tác lên tài nguyên của người khác | `403 Forbidden` |

---

## 3. Ma trận phân quyền theo API Endpoint (Backend)

> **Lưu ý Tuần 5:** Bỏ hoàn toàn cơ chế giả lập header `X-User-Id` của Tuần 3. Mọi API có yêu cầu xác thực đều phải bọc middleware `requireAuth(...)` đọc JWT từ header `Authorization: Bearer <token>`.

| Nhóm | Chức năng | Method & Endpoint | Khách (Chưa đăng nhập) | Thành viên (`MEMBER`) | Quản trị CLB (`ADMIN`) | Middleware yêu cầu |
| :---: | :--- | :--- | :---: | :---: | :---: | :--- |
| **HT** | Kiểm tra trạng thái server | `GET /api/health` | **Được** | **Được** | **Được** | Công khai |
| **F4** | Đăng nhập lấy JWT | `POST /api/auth/login` | **Được** | **Được** | **Được** | Công khai |
| **F4** | Lấy thông tin tài khoản đang đăng nhập | `GET /api/auth/me` | **Không** `(401)` | **Được** | **Được** | `requireAuth()` |
| **F1** | Xem danh sách, tìm kiếm, phân trang hoạt động | `GET /api/activities` | **Được** | **Được** | **Được** | Công khai |
| **F2** | Xem chi tiết một hoạt động | `GET /api/activities/:id` | **Được** | **Được** | **Được** | Công khai |
| **F3** | Tạo mới hoạt động | `POST /api/activities` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |
| **F3** | Chỉnh sửa thông tin hoạt động | `PATCH /api/activities/:id` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |
| **F3** | Xóa hoạt động | `DELETE /api/activities/:id` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |
| **F2** | Đăng ký tham gia hoạt động *(cho chính mình)* | `POST /api/activities/:id/registrations` | **Không** `(401)` | **Được** | **Được** *(cho chính mình)* | `requireAuth()` |
| **F2** | Hủy đăng ký hoạt động *(của chính mình)* | `DELETE /api/activities/:id/registrations/me` | **Không** `(401)` | **Được** | **Được** *(của chính mình)* | `requireAuth()` |
| **F2** | Xem danh sách hoạt động **của chính mình** đã đăng ký | `GET /api/registrations/me` | **Không** `(401)` | **Được** | **Được** | `requireAuth()` |
| **F3** | Xem danh sách toàn bộ người đã đăng ký của hoạt động | `GET /api/activities/:id/registrations` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |
| **F5** | Nộp minh chứng tham gia (ảnh/PDF ≤ 5 MB) *(cho chính mình)* | `POST /api/activities/:id/evidences` | **Không** `(401)` | **Được** | **Được** *(cho chính mình)* | `requireAuth()` |
| **F5** | Xem trạng thái minh chứng **của chính mình** | `GET /api/evidences/me` | **Không** `(401)` | **Được** | **Được** | `requireAuth()` |
| **F5** | Xem danh sách minh chứng toàn hệ thống (lọc `status=PENDING`) | `GET /api/evidences` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |
| **F5** | Duyệt hoặc từ chối minh chứng (`APPROVED` / `REJECTED`) | `PATCH /api/evidences/:id` | **Không** `(401)` | **Không** `(403)` | **Được** | `requireAuth('ADMIN')` |

---

## 4. Ma trận phân quyền theo Trang & Giao diện (Frontend)

| Trang / Thành phần UI | Khách (Chưa đăng nhập) | Thành viên (`MEMBER`) | Quản trị CLB (`ADMIN`) | Hành xử giao diện bắt buộc |
| :--- | :---: | :---: | :---: | :--- |
| `index.html` (Trang chủ & tìm kiếm) | **Được** | **Được** | **Được** | Ẩn nút/menu Quản trị với Khách và `MEMBER`; chỉ hiện link tới `admin.html` / `evidences.html` khi `role === 'ADMIN'`. |
| `activity.html` (Xem chi tiết) | **Được** *(chỉ xem)* | **Được** | **Được** | Chưa đăng nhập mà bấm Đăng ký/Nộp minh chứng → nhắc hoặc chuyển sang `login.html`. |
| `activity.html` (Form nộp minh chứng) | **Không** | **Được** *(nếu đã đăng ký)* | **Được** *(nếu đã đăng ký)* | Chỉ hiện form upload khi đã đăng nhập và đã đăng ký hoạt động đó; hiển thị trạng thái `PENDING` / `APPROVED` / `REJECTED`. |
| `login.html` (Đăng nhập) | **Được** | **Được** | **Được** | Lưu JWT vào `localStorage`; đăng nhập xong chuyển hướng phù hợp (`ADMIN` có thể vào `admin.html` hoặc `index.html`). |
| `admin.html` (Bảng quản lý hoạt động) | **Không** | **Không** | **Được** | Nếu chưa có token hoặc API trả `401` → chuyển hướng về `login.html`. Nếu là `MEMBER` (`403`) → chặn thao tác và quay về `index.html`. |
| `admin-edit.html` (Form tạo/sửa hoạt động) | **Không** | **Không** | **Được** | Như `admin.html`: tự chuyển về `login.html` khi `401`, chặn `MEMBER`. |
| `evidences.html` (Trang duyệt minh chứng) | **Không** | **Không** | **Được** | Chỉ `ADMIN` truy cập và thấy nút Duyệt / Từ chối; Khách và `MEMBER` bị chuyển hướng ra ngoài. |

---

## 5. Quy tắc sở hữu dữ liệu & Chống vượt quyền (Security Rules)

Để vượt qua buổi **Tấn công chéo** (`README.md` dòng 476) và chống lỗi **IDOR**:

1. **Xác định danh tính duy nhất từ JWT:**
   - Server chỉ lấy `userId = req.user.id` và `userRole = req.user.role` sau khi verify chữ ký JWT bằng secret key.
   - Bỏ qua hoặc từ chối mọi giá trị `user_id`, `role`, `created_by`, `reviewed_by` do client cố tình gửi kèm trong body hoặc header (`X-User-Id`).
2. **Quyền sở hữu của Thành viên (`MEMBER`):**
   - Thành viên chỉ được đăng ký và hủy đăng ký cho **chính `req.user.id`** của mình.
   - Khi nộp minh chứng (`POST /api/activities/:id/evidences`), server phải kiểm tra `registrations` theo `(activity_id, req.user.id)`. Nếu thành viên chưa đăng ký hoạt động đó (hoặc truyền `registration_id` của người khác) → từ chối (`403` hoặc `404` nếu không tồn tại đăng ký của bản thân).
   - Khi xem minh chứng/file đã nộp, thành viên chỉ xem được minh chứng thuộc về `req.user.id` của chính mình.
3. **Chống giả mạo trên Frontend (`localStorage`):**
   - Nếu người dùng tự mở DevTools sửa `user.role` trong `localStorage` từ `'MEMBER'` thành `'ADMIN'` để làm hiện nút Tạo/Sửa/Xóa/Duyệt và bấm gọi API → Backend vẫn giải mã JWT gốc (chữ ký server không thể tự sửa), thấy `role === 'MEMBER'` và trả về **`403 Forbidden`**.
4. **An toàn upload file minh chứng (`formidable`):**
   - Chỉ nhận file ảnh (`.jpg`, `.jpeg`, `.png`) hoặc `.pdf`, kích thước tối đa **5 MB**.
   - Đổi tên file bằng tên ngẫu nhiên/UUID an toàn khi lưu vào `uploads/`, không dùng tên file gốc từ client để tránh Path Traversal hoặc ghi đè file.
   - Kiểm tra cả phần mở rộng lẫn `mimetype` thực tế để chặn file thực thi đổi đuôi (ví dụ `.exe` đổi thành `.jpg`).

---

## 6. Đối chiếu Test tự động bắt buộc (DoD `QA-01`)

Căn cứ `README.md` dòng 474 & 491: *"Mỗi ô 'Không' trong ma trận có ≥ 1 test kiểm tra trả 403"* (và `401` với trường hợp chưa đăng nhập) trên CSDL test riêng `clb_test`:

| Mã kiểm thử | Ô "Không" tương ứng trong ma trận | Kịch bản kiểm thử bắt buộc | Mã HTTP kỳ vọng |
| :--- | :--- | :--- | :---: |
| `AUTH-401-01` | Khách gọi `GET /api/auth/me` | Gửi request không có token hoặc token sai chữ ký | `401` |
| `AUTH-401-02` | Khách gọi API tạo/sửa/xóa HĐ | Gọi `POST`, `PATCH`, `DELETE /api/activities` không có token | `401` |
| `AUTH-401-03` | Khách gọi API đăng ký / hủy / xem của tôi | Gọi `POST/DELETE .../registrations`, `GET /api/registrations/me` không có token | `401` |
| `AUTH-401-04` | Khách gọi API minh chứng | Gọi `POST .../evidences`, `GET /api/evidences`, `PATCH /api/evidences/:id` không có token | `401` |
| `PERM-403-01` | `MEMBER` tạo hoạt động | `MEMBER` gọi `POST /api/activities` | `403` |
| `PERM-403-02` | `MEMBER` sửa hoạt động | `MEMBER` gọi `PATCH /api/activities/:id` | `403` |
| `PERM-403-03` | `MEMBER` xóa hoạt động | `MEMBER` gọi `DELETE /api/activities/:id` | `403` |
| `PERM-403-04` | `MEMBER` xem danh sách người đăng ký | `MEMBER` gọi `GET /api/activities/:id/registrations` | `403` |
| `PERM-403-05` | `MEMBER` xem toàn bộ minh chứng chờ duyệt | `MEMBER` gọi `GET /api/evidences?status=PENDING` | `403` |
| `PERM-403-06` | `MEMBER` duyệt / từ chối minh chứng | `MEMBER` gọi `PATCH /api/evidences/:id` | `403` |
| `PERM-403-07` | Chống giả mạo role / IDOR | `MEMBER` gửi kèm `"role": "ADMIN"` trong body hoặc header `X-User-Id: 1` để gọi API quản trị | `403` |

---

## 7. Tài khoản kiểm thử tham chiếu (`db/002_seed.sql`)

| Vai trò | Email đăng nhập | Mật khẩu gốc *(trước băm `bcryptjs`)* | Ghi chú |
| :--- | :--- | :--- | --- |
| `ADMIN` | `admin@clb.test` | `123456` | Tài khoản Quản trị mẫu |
| `ADMIN` | `hane@clb.test` | `123456` | Tài khoản Quản trị (PM) |
| `MEMBER` | `sinhvien01@clb.test` | `123456` | Thành viên dùng test quyền MEMBER |
| `MEMBER` | `sinhvien02@clb.test` | `123456` | Thành viên thứ 2 dùng test hết chỗ & IDOR |

---

## 8. Thống nhất của nhóm trước khi triển khai
- **PM soạn thảo:** `@hane4725` (Issue `#42`)
- **Xác nhận thống nhất của nhóm (Backend / Frontend / QA):**
  - [ ] Backend xác nhận tên role (`ADMIN`, `MEMBER`), danh sách endpoint & quy tắc `requireAuth` (`401` vs `403`).
  - [ ] Frontend xác nhận quy tắc ẩn nút, chuyển hướng `401`/`403` và trang `evidences.html`.
  - [ ] Kiểm thử xác nhận bộ test `401`/`403` tương ứng mọi ô **Không** trong ma trận.
