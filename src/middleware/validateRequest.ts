import type { NextFunction, Request, Response } from "express";
import * as z from "zod";

export const validateRequest = (schema: z.ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {

        const result = schema.safeParse({...req.body, ...req.params});

        if (!result.success) {
            return res.status(400).json({
                message: result.error.issues[0]?.message
            });
        }

        next();
    };
};
