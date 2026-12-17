import mongoose, { model, Schema } from "mongoose";

const recordSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: [true, "Please add an amount"],
    },
    type: {
      type: String,
      required: [true, "Please add a type (e.g., Income, Expense)"],
    },
    category: {
      type: String,
      required: [true, "Please add a category (e.g., Food, Salary, Utilities)"],
    },
    date: {
      type: Date,
      default: Date.now,
    },
    description: {
      type: String,
    },
  },
  { timestamps: true }
);

recordSchema.index({ user: 1, date: -1 });

export default model("Record", recordSchema);
