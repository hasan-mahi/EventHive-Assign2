import { Router } from "express";
import { userController } from "./auth.controller.js";

const router = Router();

router.post('/signup', userController.createUser);
router.post('/login', userController.loginUser)

export const userRouter = router;