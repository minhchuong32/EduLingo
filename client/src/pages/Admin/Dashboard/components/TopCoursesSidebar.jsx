import React from 'react';
import { Medal } from 'lucide-react';

const RANK_COLORS = ['#f59e0b', '#94a3b8', '#cd7f32', '#045e3f', '#045e3f'];
const RANK_LABELS = ['🥇', '🥈', '🥉', '4', '5'];

/**
 * TopCoursesSidebar – ranked list of top 5 courses.
 *
 * Props:
 *   courses  [{ _id, title, salesCount, totalRevenue, thumbnailUrl }]
 */
const TopCoursesSidebar = ({ courses = [] }) => (
  <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
    <div className="px-6 py-4 border-b border-gray-100">
      <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide flex items-center gap-2">
        <Medal size={16} style={{ color: '#045e3f' }} />
        Top 5 Khoá học
      </h3>
    </div>

    {courses.length === 0 ? (
      <div className="p-6 text-center text-gray-400 text-sm">Chưa có dữ liệu</div>
    ) : (
      <ul className="divide-y divide-gray-50">
        {courses.map((course, i) => (
          <li
            key={course._id}
            className="flex items-center gap-4 px-6 py-4 hover:bg-[#f0faf4] transition-colors duration-150"
          >
            {/* Rank badge */}
            <span className="text-xl w-7 text-center flex-shrink-0 font-bold">
              {RANK_LABELS[i]}
            </span>

            {/* Thumbnail */}
            <div className="w-11 h-11 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
              {course.thumbnailUrl ? (
                <img
                  src={course.thumbnailUrl}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#e8f5ee]">
                  <span className="text-[#045e3f] font-black text-lg">E</span>
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-800 truncate">{course.title}</p>
              <p className="text-xs text-gray-500 mt-0.5">
                {course.salesCount} lượt mua · ₫{Number(course.totalRevenue).toLocaleString('vi-VN')}
              </p>
            </div>
          </li>
        ))}
      </ul>
    )}
  </div>
);

export default TopCoursesSidebar;
