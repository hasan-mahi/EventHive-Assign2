import type { Request, Response } from "express";

const bookTicket = async(req:Request, res: Response)=>{
    res.send("booking")
}

export const bookingController = {
    bookTicket
}