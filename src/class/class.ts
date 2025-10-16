import mongoose, { Document, Schema, Types } from "mongoose";
import { IClient } from "../client/client";
import { IReservation } from "../reservation/reservation";

export interface IClass extends Document {
  classType: Types.ObjectId;
  date: Date;
  from: string;
  to: string;
  location: string;
  maxPeople: number;
  clients: Array<IClient>;
  reservations: Array<IReservation>;
}

const ClassSchema: Schema<IClass> = new Schema<IClass>(
  {
    classType: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ClassType",
      required: true,
    },
    date: { type: Date, required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    location: { type: String, default: "Salle de yoga" },
    maxPeople: { type: Number },
    clients: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Client",
        },
      ],
      default: [],
    },
    reservations: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Reservation",
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

ClassSchema.path("createdAt").immutable(true);

export const ClassModel = mongoose.model<IClass>("Class", ClassSchema);
