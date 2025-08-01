import mongoose, { Schema, Document } from "mongoose";

// Interface for tracking session invalidation
export interface IUserSessionInvalidation extends Document {
  userId: string;
  invalidateAllBefore: Date;
  createdAt: Date;
  updatedAt: Date;
}

const UserSessionInvalidationSchema = new Schema<IUserSessionInvalidation>(
  {
    userId: { type: String, required: true, unique: true },
    invalidateAllBefore: { type: Date, required: true },
  },
  {
    timestamps: true,
  }
);

// Create index for efficient lookups
UserSessionInvalidationSchema.index({ userId: 1 });

export const UserSessionInvalidation =
  mongoose.models.UserSessionInvalidation ||
  mongoose.model<IUserSessionInvalidation>(
    "UserSessionInvalidation",
    UserSessionInvalidationSchema
  );
