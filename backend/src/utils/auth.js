import crypto from "node:crypto";

const TOKEN_SECRET = process.env.ADMIN_SECRET || "medicare_admin_secret_key_2026_hms";
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(String(password), salt, 64).toString("hex");
    return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
    if (!storedHash || !String(storedHash).includes(":")) return false;
    const [salt, keyHex] = String(storedHash).split(":");
    const derived = crypto.scryptSync(String(password), salt, 64);
    const keyBuf = Buffer.from(keyHex, "hex");
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
}

function base64UrlEncode(input) {
    return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input) {
    return Buffer.from(input, "base64url").toString("utf-8");
}

export function signAdminToken(admin) {
    const header = base64UrlEncode(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = base64UrlEncode(
        JSON.stringify({
            sub: admin.id,
            username: admin.username,
            name: admin.name,
            email: admin.email,
            role: admin.role || "Hospital Admin",
            exp: Date.now() + TOKEN_TTL_MS
        })
    );
    const signature = crypto
        .createHmac("sha256", TOKEN_SECRET)
        .update(`${header}.${payload}`)
        .digest("base64url");
    return `${header}.${payload}.${signature}`;
}

export function verifyAdminToken(token) {
    if (!token || typeof token !== "string") return null;
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const [header, payload, sig] = parts;

    const expectedSig = crypto
        .createHmac("sha256", TOKEN_SECRET)
        .update(`${header}.${payload}`)
        .digest("base64url");

    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length) return null;
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

    try {
        const parsed = JSON.parse(base64UrlDecode(payload));
        if (!parsed.exp || parsed.exp < Date.now()) return null;
        return parsed;
    } catch {
        return null;
    }
}

export function extractAdmin(req) {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    return verifyAdminToken(token);
}

export function requireAdmin(req, res, next) {
    const admin = extractAdmin(req);
    if (!admin) {
        return res.status(401).json({
            error: "Admin authentication required. Please log in to continue."
        });
    }
    req.admin = admin;
    next();
}
