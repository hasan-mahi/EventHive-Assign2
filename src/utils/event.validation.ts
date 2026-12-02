import * as z from 'zod';

const createEventSchema = z.object({
    title: z.string().min(1, "Title is required"),
    description: z.string().min(1, "Description is required"),
    category: z.string().min(1, "Category is required"),
    date: z.string().min(1, "Date is required"),
    location: z.string().min(1, "Location is required"),
    total_seats: z.number().int().positive(),
    price: z.number().nonnegative()
})

const updateEventSchema = z.object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    date: z.string().min(1).optional(),
    location: z.string().min(1).optional(),
    total_seats: z.number().int().positive().optional(),
    price: z.number().nonnegative().optional()
}).refine(
    (data) => Object.values(data).some(value => value !== undefined),
    "At least one field is required"
);

const getSingleEventSchema = z.object({
    id: z.coerce.string().regex(/^[1-9]\d*$/, "Invalid event ID")
});

export const eventValidation = {
    createEventSchema,
    updateEventSchema,
    getSingleEventSchema
}