export const PUBLIC_PORT = 5175
export const ADMIN_PORT = 5176
export const BACKEND_PORT = 8001

export const PUBLIC_BASE_URL = `http://localhost:${PUBLIC_PORT}`
export const ADMIN_BASE_URL = `http://localhost:${ADMIN_PORT}`
export const BACKEND_BASE_URL = `http://127.0.0.1:${BACKEND_PORT}`

/** Same creds the backend's own PHPUnit suite uses in `APP_ENV=test` (see `.env.test`). */
export const ADMIN_EMAIL = 'admin@example.com'
export const ADMIN_PASSWORD = 'admin'
