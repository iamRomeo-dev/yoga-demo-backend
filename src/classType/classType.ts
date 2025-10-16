import mongoose, { Document, Schema } from "mongoose";

export interface IClassType extends Document {
  name: string;
  description: string;
  color: string;
}

const ClassTypeSchema: Schema<IClassType> = new Schema<IClassType>(
  {
    name: { type: String },
    description: { type: String },
    color: { type: String },
  },
  { timestamps: true }
);

ClassTypeSchema.path("createdAt").immutable(true);

export const ClassTypeModel = mongoose.model<IClassType>(
  "ClassType",
  ClassTypeSchema
);
