import type { NextFunction, Request, Response } from "express";
import { authService } from "./auth.service.js";

const createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await authService.createUserIntoDB(req.body);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        next(error)
    }
}

const loginUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await authService.loginUserFromDB(req.body);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        })
    }
    catch (error: any) {
        next(error)
    }

}

export const authController = {
    createUser,
    loginUser
}