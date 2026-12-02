import * as z from "zod";

const createBookingSchema = z.object({
    event_id: z.number().int().positive(),
    tickets_booked: z.number().int().positive()
});

const cancelBookingSchema = z.object({
    id: z.string().regex(/^[1-9]\d*$/, "Invalid booking ID")
});

export const bookingValidation = {
    createBookingSchema,
    cancelBookingSchema
};