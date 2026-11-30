
import { pool } from '../db.js';
import { sendJson } from '../router.js';

/**
 * Kiểm tra ID người dùng
 */
function validateUserId(req) {
    const rawUserId = req.headers['x-user-id'] || '1';
    const userId = Number(rawUserId);

    if (!Number.isInteger(userId) || userId <= 0) {
        return null;
    }

    return userId;
}

/**
 * 1. POST /api/activities/:id/registrations
 * Đăng ký tham gia hoạt động
 */
export async function registerActivity(req, res, activityId) {
    try {
        const userId = validateUserId(req);

        if (userId === null) {
            return sendJson(res, 400, {
                error: 'Mã người dùng không hợp lệ'
            });
        }

        const id = Number(activityId);

        if (!Number.isInteger(id) || id <= 0) {
            return sendJson(res, 400, {
                error: 'Mã hoạt động không hợp lệ'
            });
        }

        // Kiểm tra hoạt động tồn tại và số chỗ còn lại
        const [actRows] = await pool.query(
            `SELECT a.id, a.capacity, COUNT(r.id) AS registered_count
             FROM activities a
             LEFT JOIN registrations r ON a.id = r.activity_id
             WHERE a.id = ?
             GROUP BY a.id`,
            [id]
        );

        if (actRows.length === 0) {
            return sendJson(res, 404, {
                error: 'Không tìm thấy hoạt động'
            });
        }

        const activity = actRows[0];

        // Kiểm tra hết chỗ
        if (Number(activity.registered_count) >= Number(activity.capacity)) {
            return sendJson(res, 409, {
                error: 'Hoạt động đã hết chỗ'
            });
        }

        // Kiểm tra đăng ký trùng
        const [existing] = await pool.query(
            'SELECT id FROM registrations WHERE activity_id = ? AND user_id = ?',
            [id, userId]
        );

        if (existing.length > 0) {
            return sendJson(res, 409, {
                error: 'Bạn đã đăng ký hoạt động này rồi'
            });
        }

        // Ghi nhận đăng ký
        const [result] = await pool.query(
            'INSERT INTO registrations (activity_id, user_id) VALUES (?, ?)',
            [id, userId]
        );

        return sendJson(res, 201, {
            message: 'Đăng ký tham gia thành công',
            registration_id: result.insertId
        });

    } catch (error) {
        console.error('Lỗi đăng ký hoạt động:', error);

        return sendJson(res, 500, {
            error: 'Lỗi máy chủ khi đăng ký hoạt động'
        });
    }
}

/**
 * 2. DELETE /api/activities/:id/registrations/me
 * Hủy đăng ký
 */
export async function cancelRegistration(req, res, activityId) {
    try {
        const userId = validateUserId(req);

        if (userId === null) {
            return sendJson(res, 400, {
                error: 'Mã người dùng không hợp lệ'
            });
        }

        const id = Number(activityId);

        if (!Number.isInteger(id) || id <= 0) {
            return sendJson(res, 400, {
                error: 'Mã hoạt động không hợp lệ'
            });
        }

        const [result] = await pool.query(
            'DELETE FROM registrations WHERE activity_id = ? AND user_id = ?',
            [id, userId]
        );

        if (result.affectedRows === 0) {
            return sendJson(res, 404, {
                error: 'Bạn chưa đăng ký hoạt động này nên không thể hủy'
            });
        }

        return sendJson(res, 200, {
            message: 'Hủy đăng ký thành công'
        });

    } catch (error) {
        console.error('Lỗi hủy đăng ký:', error);

        return sendJson(res, 500, {
            error: 'Lỗi máy chủ khi hủy đăng ký'
        });
    }
}

/**
 * 3. GET /api/activities/:id/registrations
 * Danh sách người đăng ký
 */
export async function getRegistrations(req, res, activityId) {
    try {
        const id = Number(activityId);

        if (!Number.isInteger(id) || id <= 0) {
            return sendJson(res, 400, {
                error: 'Mã hoạt động không hợp lệ'
            });
        }

        const [rows] = await pool.query(
            `SELECT r.id, r.created_at, u.id AS user_id,
                    u.full_name, u.email
             FROM registrations r
             JOIN users u ON r.user_id = u.id
             WHERE r.activity_id = ?
             ORDER BY r.created_at ASC`,
            [id]
        );

        return sendJson(res, 200, {
            data: rows
        });

    } catch (error) {
        console.error('Lỗi lấy danh sách đăng ký:', error);

        return sendJson(res, 500, {
            error: 'Lỗi máy chủ khi lấy danh sách đăng ký'
        });
    }
}

/**
 * 4. GET /api/registrations/me
 * Danh sách hoạt động cá nhân đã đăng ký
 */
export async function getMyRegistrations(req, res) {
    try {
        const userId = validateUserId(req);

        if (userId === null) {
            return sendJson(res, 400, {
                error: 'Mã người dùng không hợp lệ'
            });
        }

        const [rows] = await pool.query(
            `SELECT a.*, r.id AS registration_id,
                    r.created_at AS registered_at
             FROM registrations r
             JOIN activities a ON r.activity_id = a.id
             WHERE r.user_id = ?
             ORDER BY r.created_at DESC`,
            [userId]
        );

        return sendJson(res, 200, {
            data: rows
        });

    } catch (error) {
        console.error('Lỗi lấy danh sách đăng ký cá nhân:', error);

        return sendJson(res, 500, {
            error: 'Lỗi máy chủ khi lấy danh sách đăng ký cá nhân'
        });
    }
}
