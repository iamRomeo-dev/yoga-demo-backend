import mongoose, { Document, Schema, Types } from "mongoose";

export interface IReservation extends Document {
  classId: Types.ObjectId;
  date: Date;
  email: string;
  isPresent: boolean;
  isPaid: boolean;
}

const ReservationSchema: Schema<IReservation> = new Schema<IReservation>(
  {
    classId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Class",
      required: true,
    },
    date: { type: Date, required: true },
    email: {
      type: String,
      required: true,
    },
    isPresent: { type: Boolean, default: false },
    isPaid: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ReservationSchema.path("createdAt").immutable(true);

export const ReservationModel = mongoose.model<IReservation>(
  "Reservation",
  ReservationSchema
);
