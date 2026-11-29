import type { Request, Response } from "express";
import { eventService } from "./event.service.js";

const createEvent = async (req: Request, res: Response) => {
    try {
        const user_id = req.user?.id
        const result = await eventService.createEventIntoDB({ ...req.body, user_id });

        res.status(201).json({
            success: true,
            message: "Event Created Successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

const getAllEvent = async (req: Request, res: Response) => {
    try {
        const result = await eventService.getAllEventFromDB();

        res.status(200).json({
            success: true,
            message: "Events Retrieved Successfully",
            data: result.rows
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

const getOneEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const result = await eventService.getOneEventFromDB(id as string);

        res.status(200).json({
            success: true,
            message: "Event Retrieved Successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

const updateEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user_id = req.user?.id;
        const result = await eventService.updateEventIntoDB(id as string, {...req.body,user_id})

        res.status(200).json({
            success: true,
            message: "Event Updated Successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

const deleteEvent = async(req: Request, res: Response)=>{
try{
    const {id} = req.params;
    const user_id = req.user?.id;

    const result = await eventService.deleteEventFromDB(id as string, user_id)
       res.status(200).json({
            success: true,
            message: "Event Deleted Successfully",
            data: result.rows[0]
        })
    }
    catch (error: any) {
        res.status(500).json({
            success: false,
            message: error.message,
            error: error
        })
    }
}

export const eventController = {
    createEvent,
    getAllEvent,
    getOneEvent,
    updateEvent,
    deleteEvent
}