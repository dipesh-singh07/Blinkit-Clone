const { isApiRequest } = require("../utils/cartHelper");

const authorizeRoles = (...allowedRoles) => {
    return (req, res, next) => {
        if (!req.user || !allowedRoles.includes(req.user.role)) {
            if (!isApiRequest(req)) {
                return res.status(403).render("error", {
                    user: req.user || null,
                    cartCount: 0,
                    title: "Access Forbidden - Blinkit",
                    statusCode: 403,
                    message: "You do not have permission to access this page."
                });
            }
            return res.status(403).json({
                success: false,
                message: `Access forbidden for role '${req.user ? req.user.role : "guest"}'.`
            });
        }
        next();
    };
};

module.exports = authorizeRoles;
