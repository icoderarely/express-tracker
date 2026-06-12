import Income from "../models/income.model.js";
import z from "zod";
import XLSX from "xlsx";

import { getDateRange } from "../utils/dataFilter.js";

// add income validation
const addIncomeValidation = z.object({
  amount: z.number().min(0),
  description: z.string().min(3).max(200),
  category: z.string().min(3).max(200),
  type: z.enum(["income", "expense"]).default("income"),
});

// add income
export const addIncome = async (req, res) => {
  const result = addIncomeValidation.safeParse(req.body);
  if (!result.success) {
    return res
      .status(400)
      .json({ success: false, message: result.error.message });
  }
  const { amount, description, category } = result.data;
  const income = await Income.create({
    amount,
    description,
    category,
    userId: req.user.id,
  });
  return res.status(201).json({ success: true, income });
};

// get income
export const getAllIncome = async (req, res) => {
  const userId = req.user._id;
  const income = await Income.find({ userId }).sort({ createdAt: -1 });

  res.json({ success: true, income });
};

// update income
export const updateIncome = async (req, res) => {
  const { id } = req.params;
  const userId = req.user._id;
  const result = req.body;
  if (!result.success) {
    return res
      .status(400)
      .json({ success: false, message: result.error.message });
  }

  const { description, amount } = result;

  const updatedIncome = await Income.findOneAndUpdate(
    {
      _id: id,
      userId,
    },
    { description: description, amount: amount },
    { new: true },
  );
  if (!updatedIncome) {
    return res
      .status(404)
      .json({ success: false, message: "Income not found" });
  }

  res.json({ success: true, data: updatedIncome });
};

// delete income
export const deleteIncome = async (req, res) => {
  const income = await Income.findByIdAndDelete(req.params.id);
  if (!income) {
    return res.status(404).json({
      success: false,
      message: "Income not found",
    });
  }
  return res.json({
    success: true,
    message: "Income deleted successfully",
  });
};

// download excel sheet
export const downloadIncomeExcel = async (req, res) => {
  const userId = req.user._id;
  const income = await Income.find({ userId });
  const plainData = income.map((inc) => ({
    Description: inc.description,
    Amount: inc.amount,
    Category: inc.category,
    Date: new Date(inc.date).toLocaleDateString(),
  }));

  const worksheet = XLSX.utils.json_to_sheet(plainData);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Income");
  XLSX.writeFile(workbook, "income_details.xlsx");
  res.download("income_details.xlsx");
};

// to get income overview
export const getIncomeOverview = async (req, res) => {
  const userId = req.user._id;
  const { range = "monthly" } = req.query;
  const { start, end } = getDateRange(range);

  const incomes = await Income.find({
    userId,
    date: { $gte: start, $lte: end },
  }).sort({ createdAt: -1 });

  const totalIncome = incomes.reduce((acc, cur) => acc + cur.amount, 0);
  const averageIncome = incomes.length > 0 ? totalIncome / incomes.length : 0;
  const numberOfTransactions = incomes.length;

  const recentTransactions = incomes.slice(0, 9);

  res.json({
    success: true,
    data: {
      totalIncome,
      averageIncome,
      numberOfTransactions,
      recentTransactions,
      range,
    },
  });
};
