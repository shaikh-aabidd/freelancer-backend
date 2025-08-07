import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const verifyRole = (requiredRoles) =>
  asyncHandler(async (req, _, next) => {
    const userRole = req.user?.role;

    const rolesArray = Array.isArray(requiredRoles)
      ? requiredRoles
      : [requiredRoles];

    if (!rolesArray.includes(userRole)) {
      throw new ApiError(403, `Forbidden: Requires role(s): ${rolesArray.join(", ")}`);
    }

    next();
  });

export { verifyRole };
