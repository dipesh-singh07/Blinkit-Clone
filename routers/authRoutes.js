const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { auth } = require("../middleware/auth");

router.get("/register", authController.getRegisterPage);
router.get("/login", authController.getLoginPage);
router.get("/dashboard", auth, authController.getDashboardPage);

router.post("/register", authController.register);
router.post("/login", authController.login);
router.put("/profile", auth, authController.updateProfile);
router.all("/logout", authController.logout);

module.exports = router;
