import React from 'react';
import { BookOpen } from 'lucide-react';

const TeacherFooter = () => {
  return (
    <footer className="bg-[#1a2e21] text-white mt-12">
      <div className="max-w-7xl mx-auto px-8 py-12 grid grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 bg-white/10 rounded-lg flex items-center justify-center">
              <BookOpen size={15} className="text-[#10B981]" />
            </div>
            <span className="font-bold text-base">EduLingo</span>
          </div>
          <p className="text-gray-400 text-xs leading-relaxed">Học tiếng Anh thông minh và hiệu quả cùng lộ trình cá nhân hóa tại EduLingo.</p>
        </div>
        {[
          { title: 'HỌC TẬP', links: ['Tất cả khóa học', 'Lộ trình học tập', 'Kỳ thi thử IELTS', 'Thư viện tài liệu'] },
          { title: 'CÔNG TY', links: ['Về chúng tôi', 'Tuyển dụng', 'Blog giáo dục', 'Liên hệ'] },
          { title: 'PHÁP LÝ', links: ['Điều khoản dịch vụ', 'Chính sách bảo mật', 'Chính sách hoàn tiền', 'Câu hỏi thường gặp'] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-bold text-xs tracking-wider text-gray-400 mb-4">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l}><a href="#" className="text-gray-300 hover:text-white text-xs transition-colors">{l}</a></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 text-center py-4 text-xs text-gray-500">
        © 2024 EduLingo. All rights reserved.
      </div>
    </footer>
  );
};

export default TeacherFooter;
