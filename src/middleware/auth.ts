import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from 'jsonwebtoken';
import config from "../config/env.js";
import { pool } from "../config/db.js";
import type { Role } from "../types/index.js";

const auth = (...roles: Role[]) => {
    return async (req: Request, res: Response, next: NextFunction) => {
        try {
            const token = req.headers.authorization;

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized Access"
                })
            }

            const decode = jwt.verify(token, config.jwt_token as string) as JwtPayload;
            const user = await pool.query(`
               SELECT * FROM users
               WHERE id = $1 
                `, [decode.id])

            if (user.rowCount === 0) {
                return res.status(404).json({
                    success: false,
                    message: "User not found"
                })
            }

            if (roles.length && !roles.includes(user.rows[0].role)) {
                return res.status(401).json({
                    success: false,
                    message: "Unauthorized Access"
                })
            }

            req.user = decode;

            next();
        }
        catch(error){
            next(error);
        }
    }

}

export default auth;