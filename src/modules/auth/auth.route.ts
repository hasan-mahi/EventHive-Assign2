import { Router } from "express";
import { authController } from "./auth.controller.js";
import { validateRequest } from "../../middleware/validateRequest.js";
import { authValidation } from "../../utils/auth.validation.js";

const router = Router();

router.post('/signup', validateRequest(authValidation.registerSchema), authController.createUser);
router.post('/login', validateRequest(authValidation.loginSchema), authController.loginUser)

export const authRouter = router;