const jwt = require("jsonwebtoken");
const authorizeRoles = require("./authorizeRoles");
const { isApiRequest } = require("../utils/cartHelper");

function getToken(req) {
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer ")) {
        return req.headers.authorization.split(" ")[1];
    }
    if (req.cookies && req.cookies.token) {
        return req.cookies.token;
    }
    return null;
}

const auth = (req, res, next) => {
    const token = getToken(req);
    if (!token) {
        if (!isApiRequest(req)) return res.redirect("/login");
        return res.status(401).json({ success: false, message: "Authentication required. Please log in." });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        res.locals.user = req.user;
        next();
    } catch (error) {
        if (!isApiRequest(req)) {
            res.clearCookie("token");
            return res.redirect("/login");
        }
        return res.status(401).json({ success: false, message: "Invalid or expired token." });
    }
};

const optionalAuth = (req, res, next) => {
    res.locals.currentPath = req.path;
    const token = getToken(req);
    if (!token) {
        req.user = null;
        res.locals.user = null;
        return next();
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET);
        res.locals.user = req.user;
    } catch (err) {
        req.user = null;
        res.locals.user = null;
    }
    next();
};

module.exports = { auth, optionalAuth, authorizeRoles, isApiRequest };
