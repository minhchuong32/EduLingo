import { configureStore } from "@reduxjs/toolkit";
import authReducer from "../store/authSlice";
import adminDashboardReducer from "../store/adminDashboardSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    adminDashboard: adminDashboardReducer,
  },
});

