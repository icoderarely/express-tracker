import express from "express";
import { authMiddleware } from "../middleware/auth.middleware.js";
import {
  addIncome,
  deleteIncome,
  downloadIncomeExcel,
  getAllIncome,
  getIncomeOverview,
  updateIncome,
} from "../controllers/income.controller.js";

const incomeRouter = express.Router();

incomeRouter.post("/add", authMiddleware, addIncome);
incomeRouter.get("/get", authMiddleware, getAllIncome);

incomeRouter.put("/update/:id", authMiddleware, updateIncome);
incomeRouter.get("/download", authMiddleware, downloadIncomeExcel);

incomeRouter.delete("/delete/:id", authMiddleware, deleteIncome);
incomeRouter.get("/overview", authMiddleware, getIncomeOverview);

export default incomeRouter;
