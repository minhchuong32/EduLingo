import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import adminDashboardReducer from "./adminDashboardSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    adminDashboard: adminDashboardReducer,
  },
});
