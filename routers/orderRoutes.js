const express = require("express");
const router = express.Router();
const orderController = require("../controllers/orderController");
const { auth, authorizeRoles } = require("../middleware/auth");

router.get("/checkout", auth, orderController.getCheckoutPage);
router.get("/orders", auth, orderController.getMyOrdersPage);
router.post("/orders", auth, orderController.createOrder);
router.put("/orders/:id/cancel", auth, orderController.cancelOrder);

router.get("/admin", auth, authorizeRoles("admin"), orderController.getAdminDashboard);
router.put("/admin/orders/:id/status", auth, authorizeRoles("admin"), orderController.adminUpdateOrderStatus);

router.get("/delivery", auth, authorizeRoles("delivery", "admin"), orderController.getDeliveryDashboard);
router.put("/delivery/orders/:id/status", auth, authorizeRoles("delivery", "admin"), orderController.deliveryUpdateOrderStatus);

module.exports = router;
