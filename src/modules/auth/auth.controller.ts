import type { Request, Response } from "express";
import { authService } from "./auth.service.js";

const createUser = async (req: Request, res: Response) => {
    try {
        const result = await authService.createUserIntoDB(req.body);

        res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        if (error.code === "23505") {
            return res.status(409).json({
                success: false,
                message: "Email already registered"
            });
        }

        // Invalid role
        if (error.code === "23514") {
            return res.status(400).json({
                success: false,
                message: "Invalid user role"
            });
        }

        res.status(500).json({
            success: false,
            message: "Internal server error"
        });

        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

const loginUser = async(req: Request, res: Response)=>{
    try{
        const result = await authService.loginUserFromDB(req.body);

        res.status(200).json({
            success: true,
            message: "Login successful",
            data: result
        })
    }
    catch(error : any){
          res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }

}

export const authController = {
    createUser,
    loginUser
}