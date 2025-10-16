import mongoose, { Document, Schema } from "mongoose";

export interface ICardBought extends Document {
  name: string;
  totalSessions: number;
  remainingSessions: number;
  pricePaid: number;
  purchaseDate: Date;
  expirationDate?: Date;
}

const CardBoughtSchema = new Schema(
  {
    name: { type: String, required: true },
    totalSessions: { type: Number, required: true },
    remainingSessions: { type: Number, default: 0 },
    pricePaid: { type: Number, required: true },
    purchaseDate: { type: Date, default: Date.now },
    expirationDate: { type: Date },
  },
  { _id: true, timestamps: true }
);

export interface IClient extends Document {
  firstname: string;
  lastname: string;
  email: string;
  phoneNumber: string;
  hasToPay: number;
  cardsBought: ICardBought[];
  reservations: mongoose.Types.ObjectId[];
}

const ClientSchema: Schema<IClient> = new Schema(
  {
    firstname: { type: String },
    lastname: { type: String },
    email: { type: String, required: true },
    phoneNumber: { type: String },
    hasToPay: { type: Number },
    cardsBought: { type: [CardBoughtSchema], default: [] },
    reservations: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Reservation",
      },
    ],
  },
  { timestamps: true }
);

ClientSchema.path("createdAt").immutable(true);

export const ClientModel = mongoose.model<IClient>("Client", ClientSchema);
