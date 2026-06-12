import express from "express";
import cors from "cors";
import "dotenv/config";
import { connectDB } from "./config/db.js";
import cookieParser from "cookie-parser";

import userRouter from "./routes/user.routes.js";
import incomeRouter from "./routes/income.routes.js";

const app = express();
const port = 4000;

// middlewares
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// db
const startServer = async () => {
  try {
    await connectDB();

    app.listen(port, () => {
      console.log(`Server started on http://localhost:${port}`);
    });
  } catch (error) {
    console.error(error);
  }
};

// routes
app.use("/api/v1/users", userRouter);
app.use("/api/v1/income", incomeRouter);

app.get("/health", (req, res) => {
  res.send("api working");
});

startServer();
