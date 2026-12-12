import {
    getActivities,
    getActivityById,
    createActivity,
    updateActivity,
    deleteActivity,
} from './routes/activities.js';

import {
    registerActivity,
    cancelRegistration,
    getRegistrations,
    getMyRegistrations
} from './routes/registrations.js';

import {
    login,
    getMe
} from './routes/auth.js';

import { requireAuth } from './routes/auth.js';

/**
 * Đọc body JSON từ request
 * Giới hạn kích thước 100 KB
 */
export async function readJson(req) {
    return new Promise((resolve, reject) => {
        let body = '';
        const MAX_SIZE = 100 * 1024;

        req.on('data', (chunk) => {
            body += chunk;

            if (body.length > MAX_SIZE) {
                const err = new Error('Payload too large');
                err.status = 413;
                reject(err);
                req.destroy();
            }
        });

        req.on('end', () => {
            if (!body.trim()) {
                return resolve({});
            }

            try {
                resolve(JSON.parse(body));
            } catch {
                const err = new Error('Dữ liệu JSON không hợp lệ');
                err.status = 400;
                reject(err);
            }
        });

        req.on('error', reject);
    });
}

/**
 * Gửi phản hồi JSON
 */
export function sendJson(res, status, data) {
    res.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
    });

    res.end(JSON.stringify(data));
}

/**
 * Bảng định tuyến API
 */
const routes = [
    // Activities
    {
        method: 'GET',
        pattern: /^\/api\/activities$/,
        handler: (req, res, { url }) =>
            getActivities(req, res, url)
    },
    {
        method: 'GET',
        pattern: /^\/api\/activities\/(\d+)$/,
        handler: (req, res, { params }) =>
            getActivityById(req, res, params[0])
    },
    {
        method: 'POST',
        pattern: /^\/api\/activities$/,
        handler: requireAuth('ADMIN')((req, res) =>
            createActivity(req, res))
    },
    {
        method: 'PATCH',
        pattern: /^\/api\/activities\/(\d+)$/,
        handler: requireAuth('ADMIN')((req, res, { params }) =>
            updateActivity(req, res, params[0]))
    },
    {
        method: 'DELETE',
        pattern: /^\/api\/activities\/(\d+)$/,
        handler: requireAuth('ADMIN')((req, res, { params }) =>
            deleteActivity(req, res, params[0]))
    },

    // Registrations
    {
        method: 'POST',
        pattern: /^\/api\/activities\/(\d+)\/registrations$/,
        handler: requireAuth()((req, res, { params }) =>
            registerActivity(req, res, params[0]))
    },
    {
        method: 'DELETE',
        pattern: /^\/api\/activities\/(\d+)\/registrations\/me$/,
        handler: requireAuth()((req, res, { params }) =>
            cancelRegistration(req, res, params[0]))
    },
    {
        method: 'GET',
        pattern: /^\/api\/activities\/(\d+)\/registrations$/,
        handler: requireAuth('ADMIN')((req, res, { params }) =>
            getRegistrations(req, res, params[0]))
    },
    {
        method: 'GET',
        pattern: /^\/api\/registrations\/me$/,
        handler: requireAuth()((req, res) =>
            getMyRegistrations(req, res))
    },

    // Authentication
    {
        method: 'POST',
        pattern: /^\/api\/auth\/login$/,
        handler: (req, res) =>
            login(req, res, { readJson, sendJson })
    },
    {
        method: 'GET',
        pattern: /^\/api\/auth\/me$/,
        handler: (req, res) =>
            getMe(req, res, { sendJson })
    },
];

/**
 * Điều phối API trung tâm
 */
export async function handleApi(req, res, url) {
    try {
        for (const route of routes) {
            const match = url.pathname.match(route.pattern);

            if (req.method === route.method && match) {
                return await route.handler(req, res, {
                    url,
                    params: match.slice(1)
                });
            }
        }

        sendJson(res, 404, {
            error: 'Không tìm thấy API'
        });
    } catch (error) {
        console.error('Lỗi xử lý API:', error);

        if (!res.headersSent) {
            sendJson(res, error.status || 500, {
                error: error.status
                    ? error.message
                    : 'Lỗi máy chủ nội bộ'
            });
        }
    }
}