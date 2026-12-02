import type { NextFunction, Request, Response } from "express";
import { bookingService } from "./booking.service.js";

const bookTicket = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user_id = req.user?.id;
        const result = await bookingService.bookTicketIntoDB(user_id, req.body);

        res.status(201).json({
            success: true,
            message: "Tickets booked successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
next(error)
    }
}

const userBooking = async (req: Request, res: Response, next: NextFunction
) => {
    try {
        const user_id = req.user?.id;
        const result = await bookingService.userBookingFromDB(user_id);

        res.status(200).json({
            success: true,
            message: "Booking retrieved successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
next(error)
    }
}

const cancelBooking = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;
        const user_id = req.user?.id;

        const result = await bookingService.cancelBookingIntoDB(id as string, user_id);

        res.status(200).json({
            success: true,
            message: "Booking cancelled successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
next(error);
    }
}

export const bookingController = {
    bookTicket,
    userBooking,
    cancelBooking
}