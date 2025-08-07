import {Router} from "express"
import { 
    login,
    registerUser,
    logout,
    refreshAccessToken,
    changeCurrentPassword,
    updateAccountDetails,
    getCurrentUser,
    deleteUser,
    getAllUsers,
    updateUserRole,
} from "../controllers/user.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyRole } from "../middlewares/roleCheck.middleware.js";
import {upload} from "../middlewares/multer.middleware.js"


const router = Router();

router.post("/register", upload.single("profileImage"), registerUser);
router.route("/login").post(login);
router.route("/logout",verifyJWT).post(logout);
router.route("/refresh-access-token",verifyJWT).post(refreshAccessToken);
router.route("/change-password").patch(verifyJWT,changeCurrentPassword);
router.route("/update-account-details").patch(verifyJWT,upload.single("profileImage"),updateAccountDetails);
router.route("/me").get(verifyJWT,getCurrentUser);

//admin only
router.route("/delete-user/:userId").delete(verifyJWT, verifyRole('admin'), deleteUser);
router.route("/get-all-users").get(verifyJWT, verifyRole('admin'), getAllUsers);
router.route("/update-role/:userId").patch(verifyJWT, verifyRole('admin'), updateUserRole);

export default router;