import asyncHandler from "express-async-handler";
import FinanceRecord from "../models/finance.model.js";

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const [
    totalsResult,
    categoryTotals,
    monthlyTrends,
    recentActivity,
  ] = await Promise.all([
    FinanceRecord.aggregate([
      {
        $group: {
          _id: "$type",
          totalAmount: { $sum: "$amount" },
        },
      },
    ]),
    FinanceRecord.aggregate([
      {
        $group: {
          _id: { type: "$type", category: "$category" },
          totalAmount: { $sum: "$amount" },
        },
      },
      {
        $sort: { totalAmount: -1 },
      },
    ]),
    FinanceRecord.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$date" },
            month: { $month: "$date" },
            type: "$type",
          },
          totalAmount: { $sum: "$amount" },
        },
      },
      {
        $sort: { "_id.year": 1, "_id.month": 1 },
      },
    ]),
    FinanceRecord.find()
      .sort({ date: -1 })
      .limit(5)
      .populate("createdBy", "name email")
      .lean(),
  ]);

  const totalIncome = totalsResult.find((item) => item._id === "Income")?.totalAmount || 0;
  const totalExpense = totalsResult.find((item) => item._id === "Expense")?.totalAmount || 0;
  const netBalance = totalIncome - totalExpense;

  const formattedCategories = categoryTotals.map((item) => ({
    type: item._id.type,
    category: item._id.category,
    amount: item.totalAmount,
  }));

  const formattedTrends = monthlyTrends.map((item) => ({
    year: item._id.year,
    month: item._id.month,
    type: item._id.type,
    amount: item.totalAmount,
  }));

  res.status(200).json({
    success: true,
    data: {
      overview: {
        totalIncome,
        totalExpense,
        netBalance,
      },
      categoryWiseTotals: formattedCategories,
      monthlyTrends: formattedTrends,
      recentActivity,
    },
  });
});