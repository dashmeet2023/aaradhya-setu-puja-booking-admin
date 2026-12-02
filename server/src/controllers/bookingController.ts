import type { Request, Response } from "express";
import type {
  BookingsQuery,
  CreateBookingInput,
  UpdateBookingStatusInput,
} from "../lib/validators";
import { getValidated } from "../middleware/validate";
import * as bookingService from "../services/bookingService";

export async function listBookingsController(
  _req: Request,
  res: Response
): Promise<void> {
  const { query } = getValidated<unknown, BookingsQuery>(res);
  const result = await bookingService.listBookings(query);
  res.json(result);
}

export async function createBookingController(
  _req: Request,
  res: Response
): Promise<void> {
  const { body } = getValidated<CreateBookingInput>(res);
  const booking = await bookingService.createBooking(body);
  res.status(201).json({ booking });
}

export async function getBookingByIdController(
  req: Request,
  res: Response
): Promise<void> {
  const id = req.params.id ?? "";
  const detail = await bookingService.getBookingWithNotifications(id);
  res.json(detail);
}

export async function updateBookingStatusController(
  req: Request,
  res: Response
): Promise<void> {
  const id = req.params.id ?? "";
  const { body } = getValidated<UpdateBookingStatusInput>(res);
  const result = await bookingService.advanceBookingStatus(id, body.status);
  res.json(result);
}
