import { Router } from "express";
import {
  createBookingController,
  getBookingByIdController,
  listBookingsController,
  updateBookingStatusController,
} from "../controllers/bookingController";
import {
  bookingsQuerySchema,
  createBookingSchema,
  updateBookingStatusSchema,
} from "../lib/validators";
import { asyncHandler, validate } from "../middleware/validate";

export const bookingRouter = Router();

bookingRouter.get(
  "/",
  validate({ query: bookingsQuerySchema }),
  asyncHandler(listBookingsController)
);

bookingRouter.post(
  "/",
  validate({ body: createBookingSchema }),
  asyncHandler(createBookingController)
);

bookingRouter.get("/:id", asyncHandler(getBookingByIdController));

bookingRouter.patch(
  "/:id/status",
  validate({ body: updateBookingStatusSchema }),
  asyncHandler(updateBookingStatusController)
);
