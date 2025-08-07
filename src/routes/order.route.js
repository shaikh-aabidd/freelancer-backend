import { Router } from "express";
import { 
    createOrder,
    getAllOrders,
    getOrderById,
    updateOrderStatus,
    deleteOrder
} from "../controllers/order.controller.js"; 

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyRole } from "../middlewares/roleCheck.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

// Common for both buyers and sellers
router.route("/")
    .post(verifyJWT, upload.none(), createOrder) // Buyer creates an order
    .get(verifyJWT, getAllOrders); // Buyer/Seller/Admin can get relevant orders (controller should filter based on role)

// Get a specific order
router.route("/:orderId")
    .get(verifyJWT, getOrderById); // Buyer or Seller (involved in the order) can access

// Seller updates status (like "in progress", "delivered")
router.route("/:orderId/status")
    .patch(verifyJWT, verifyRole("freelancer"), upload.none(), updateOrderStatus);

// Admin deletes any order
router.route("/:orderId")
    .delete(verifyJWT, verifyRole("admin"), deleteOrder);

export default router;
