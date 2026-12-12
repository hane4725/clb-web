import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { pool } from '../db.js';
import { isValidEmail } from '../utils.js';
import { sendJson } from '../router.js';

/**
 * requireAuth()          -> chỉ cần đăng nhập
 * requireAuth('ADMIN')   -> cần đúng vai trò
 * Gắn req.user = { id, role } rồi gọi handler gốc.
 */
export function requireAuth(...allowedRoles) {
    return (handler) => async (req, res, ...args) => {
        const secret = process.env.JWT_SECRET;

        if (!secret) {
            return sendJson(res, 500, {
                error: 'Máy chủ chưa được cấu hình JWT_SECRET'
            });
        }

        const match = (req.headers.authorization || '').match(/^Bearer\s+(\S+)$/i);

        if (!match) {
            return sendJson(res, 401, {
                error: 'Thiếu hoặc sai định dạng Bearer token'
            });
        }

        let decoded;

        try {
            decoded = jwt.verify(match[1], secret);
        } catch {
            return sendJson(res, 401, {
                error: 'Token không hợp lệ hoặc đã hết hạn'
            });
        }

        const id = Number(decoded?.sub);

        if (!Number.isInteger(id) || id <= 0 || !decoded.role) {
            return sendJson(res, 401, { error: 'Token không hợp lệ' });
        }

        if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
            return sendJson(res, 403, {
                error: 'Bạn không có quyền truy cập tài nguyên này'
            });
        }

        req.user = { id, role: decoded.role };
        return handler(req, res, ...args);
    };
}
/**
 * POST /api/auth/login
 * Đăng nhập và cấp JWT
 */
export async function login(req, res, { readJson, sendJson }) {
    const body = await readJson(req);

    // Kiểm tra body phải là một đối tượng JSON
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return sendJson(res, 400, {
            error: 'Dữ liệu gửi lên không hợp lệ'
        });
    }

    const email = typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : '';

    const password = typeof body.password === 'string'
        ? body.password
        : '';

    // Kiểm tra email và mật khẩu
    if (!isValidEmail(email) || !password) {
        return sendJson(res, 400, {
            error: 'Email hoặc mật khẩu không hợp lệ'
        });
    }

    const secret = process.env.JWT_SECRET;

    if (!secret) {
        return sendJson(res, 500, {
            error: 'Máy chủ chưa được cấu hình JWT_SECRET'
        });
    }

    // Tìm tài khoản trong database
    const [rows] = await pool.execute(
        `SELECT id, email, full_name, password_hash, role
         FROM users
         WHERE email = ?
         LIMIT 1`,
        [email]
    );

    // Không tiết lộ email có tồn tại hay không
    if (rows.length === 0) {
        return sendJson(res, 401, {
            error: 'Email hoặc mật khẩu không chính xác'
        });
    }

    const user = rows[0];

    // So sánh mật khẩu nhập vào với bcrypt hash
    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.password_hash
    );

    if (!isPasswordCorrect) {
        return sendJson(res, 401, {
            error: 'Email hoặc mật khẩu không chính xác'
        });
    }

    // Tạo JWT sau khi xác thực thành công
    const token = jwt.sign(
        {
            sub: String(user.id),
            email: user.email,
            role: user.role
        },
        secret,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || '1h'
        }
    );

    // Không trả password_hash về phía client
    return sendJson(res, 200, {
        message: 'Đăng nhập thành công',
        token,
        user: {
            id: user.id,
            email: user.email,
            full_name: user.full_name,
            role: user.role
        }
    });
}

/**
 * GET /api/auth/me
 * Xác thực JWT và lấy thông tin người dùng hiện tại
 */
export async function getMe(req, res, { sendJson }) {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        return sendJson(res, 500, {
            error: 'Máy chủ chưa được cấu hình JWT_SECRET'
        });
    }

    // Đọc Authorization: Bearer <token>
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
        return sendJson(res, 401, {
            error: 'Thiếu hoặc sai định dạng Bearer token'
        });
    }

    let decoded;

    try {
        decoded = jwt.verify(match[1], secret);
    } catch {
        return sendJson(res, 401, {
            error: 'Token không hợp lệ hoặc đã hết hạn'
        });
    }

    // Kiểm tra payload của token
    if (!decoded || typeof decoded !== 'object') {
        return sendJson(res, 401, {
            error: 'Token không hợp lệ'
        });
    }

    const userId = Number(decoded.sub);

    if (!Number.isInteger(userId) || userId <= 0) {
        return sendJson(res, 401, {
            error: 'Token không hợp lệ'
        });
    }

    // Lấy thông tin mới nhất từ database
    const [rows] = await pool.execute(
        `SELECT id, email, full_name, role
         FROM users
         WHERE id = ?
         LIMIT 1`,
        [userId]
    );

    if (rows.length === 0) {
        return sendJson(res, 401, {
            error: 'Tài khoản không còn tồn tại'
        });
    }

    return sendJson(res, 200, {
        user: rows[0]
    });
}