import React, { useState } from 'react';
import { useDispatch } from 'react-redux';
import { approveInstructor, rejectInstructor } from '../../../../store/adminDashboardSlice';
import { CheckCircle, XCircle, Clock, User } from 'lucide-react';

const BASE_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:8081';

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

/**
 * PendingApprovalsTable – lists instructors awaiting approval with Approve/Reject actions.
 *
 * Props:
 *   rows   [{ _id, username, email, profile: { fullName, avatarUrl }, createdAt }]
 */
const PendingApprovalsTable = ({ rows = [] }) => {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (msg, ok = true) => {
    setToast({ msg, ok });
    setTimeout(() => setToast(null), 3000);
  };

  const handle = async (userId, action) => {
    setBusy((b) => ({ ...b, [userId]: true }));
    try {
      const thunk = action === 'approve' ? approveInstructor : rejectInstructor;
      await dispatch(thunk(userId)).unwrap();
      showToast(
        action === 'approve'
          ? 'Đã phê duyệt giảng viên ✓'
          : 'Đã từ chối giảng viên',
        action === 'approve'
      );
    } catch (err) {
      showToast(err || 'Có lỗi xảy ra', false);
    } finally {
      setBusy((b) => ({ ...b, [userId]: false }));
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-2">
          <Clock size={16} style={{ color: '#045e3f' }} />
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">
            Phê duyệt giảng viên
          </h3>
        </div>
        <span
          className="text-xs font-bold px-2.5 py-1 rounded-full"
          style={{ background: 'rgba(4,94,63,0.10)', color: '#045e3f' }}
        >
          {rows.length} chờ duyệt
        </span>
      </div>

      {/* Toast */}
      {toast && (
        <div
          className={`mx-4 mt-3 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
            toast.ok
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {rows.length === 0 ? (
        <div className="px-6 py-12 text-center text-gray-400 text-sm">
          <CheckCircle size={32} className="mx-auto mb-2 opacity-30" />
          Không có giảng viên nào chờ duyệt
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Giảng viên
                </th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  Ngày đăng ký
                </th>
                <th className="px-6 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">
                  Hành động
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {rows.map((u) => {
                const fullName = u.profile?.fullName || u.username;
                const avatar = u.profile?.avatarUrl;
                const isBusy = busy[u._id];
                return (
                  <tr
                    key={u._id}
                    className="hover:bg-gray-50 transition-colors duration-150"
                  >
                    {/* Avatar + name */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {avatar ? (
                          <img
                            src={`${BASE_URL}${avatar}`}
                            alt={fullName}
                            className="w-9 h-9 rounded-full object-cover ring-2 ring-gray-100"
                          />
                        ) : (
                          <div
                            className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                            style={{ background: 'rgba(4,94,63,0.12)' }}
                          >
                            <User size={16} style={{ color: '#045e3f' }} />
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-gray-800 text-sm">{fullName}</p>
                          <p className="text-xs text-gray-400">@{u.username}</p>
                        </div>
                      </div>
                    </td>

                    {/* Email */}
                    <td className="px-6 py-4 text-gray-600 text-xs">{u.email}</td>

                    {/* Date */}
                    <td className="px-6 py-4 text-gray-500 text-xs">{formatDate(u.createdAt)}</td>

                    {/* Actions */}
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          id={`approve-instructor-${u._id}`}
                          onClick={() => handle(u._id, 'approve')}
                          disabled={isBusy}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white transition-all duration-200 hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{ background: '#045e3f' }}
                        >
                          <CheckCircle size={13} />
                          Duyệt
                        </button>
                        <button
                          id={`reject-instructor-${u._id}`}
                          onClick={() => handle(u._id, 'reject')}
                          disabled={isBusy}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
                          style={{
                            background: 'rgba(239,68,68,0.08)',
                            color: '#dc2626',
                          }}
                        >
                          <XCircle size={13} />
                          Từ chối
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default PendingApprovalsTable;
