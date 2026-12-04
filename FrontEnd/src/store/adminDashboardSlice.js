import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

const BASE_URL = import.meta.env.VITE_BACKEND_URL || "http://localhost:8081";

// ── Helpers ─────────────────────────────────────────────────────────────────
const buildQuery = ({ startDate, endDate } = {}) => {
  const params = new URLSearchParams();
  if (startDate) params.set("startDate", startDate);
  if (endDate) params.set("endDate", endDate);
  return params.toString();
};

// ── Thunks ───────────────────────────────────────────────────────────────────
export const fetchDashboard = createAsyncThunk(
  "adminDashboard/fetch",
  async (dateRange = {}, { rejectWithValue }) => {
    try {
      const qs = buildQuery(dateRange);
      const res = await fetch(`${BASE_URL}/v1/admin/dashboard?${qs}`, {
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Failed to fetch dashboard");
      return json;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const exportDashboard = createAsyncThunk(
  "adminDashboard/export",
  async (dateRange = {}, { rejectWithValue }) => {
    try {
      const qs = buildQuery(dateRange);
      const res = await fetch(
        `${BASE_URL}/v1/admin/dashboard?${qs}&export=true`,
        { credentials: "include" }
      );
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        throw new Error(json.message || "Export failed");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `admin-dashboard-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      return true;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const approveInstructor = createAsyncThunk(
  "adminDashboard/approveInstructor",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await fetch(
        `${BASE_URL}/v1/admin/instructors/${userId}/approve`,
        { method: "PATCH", credentials: "include" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Approval failed");
      return userId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

export const rejectInstructor = createAsyncThunk(
  "adminDashboard/rejectInstructor",
  async (userId, { rejectWithValue }) => {
    try {
      const res = await fetch(
        `${BASE_URL}/v1/admin/instructors/${userId}/reject`,
        { method: "PATCH", credentials: "include" }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.message || "Reject failed");
      return userId;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  }
);

// ── Default date range: last 30 days ─────────────────────────────────────────
const buildDefaultRange = () => {
  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - 30);
  return {
    startDate: start.toISOString().slice(0, 10),
    endDate: end.toISOString().slice(0, 10),
  };
};

// ── Slice ─────────────────────────────────────────────────────────────────────
const adminDashboardSlice = createSlice({
  name: "adminDashboard",
  initialState: {
    data: null,
    loading: false,
    exporting: false,
    error: null,
    exportError: null,
    dateRange: buildDefaultRange(),
  },
  reducers: {
    setDateRange(state, action) {
      state.dateRange = action.payload;
    },
    clearError(state) {
      state.error = null;
      state.exportError = null;
    },
    // Optimistic removal of an instructor from the pending list
    removeFromPending(state, action) {
      if (state.data?.pendingInstructorApprovals) {
        state.data.pendingInstructorApprovals =
          state.data.pendingInstructorApprovals.filter(
            (u) => u._id !== action.payload
          );
      }
    },
  },
  extraReducers: (builder) => {
    // fetchDashboard
    builder
      .addCase(fetchDashboard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchDashboard.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchDashboard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // exportDashboard
    builder
      .addCase(exportDashboard.pending, (state) => {
        state.exporting = true;
        state.exportError = null;
      })
      .addCase(exportDashboard.fulfilled, (state) => {
        state.exporting = false;
      })
      .addCase(exportDashboard.rejected, (state, action) => {
        state.exporting = false;
        state.exportError = action.payload;
      });

    // approveInstructor / rejectInstructor — remove from pending on success
    const removeOnSuccess = (state, action) => {
      if (state.data?.pendingInstructorApprovals) {
        state.data.pendingInstructorApprovals =
          state.data.pendingInstructorApprovals.filter(
            (u) => u._id !== action.payload
          );
      }
    };
    builder.addCase(approveInstructor.fulfilled, removeOnSuccess);
    builder.addCase(rejectInstructor.fulfilled, removeOnSuccess);
  },
});

export const { setDateRange, clearError, removeFromPending } =
  adminDashboardSlice.actions;

export default adminDashboardSlice.reducer;
