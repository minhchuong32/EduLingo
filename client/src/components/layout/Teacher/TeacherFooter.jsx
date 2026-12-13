import Logo from "../../brand/Logo";
import { BRAND } from "../../../config/brand";

const TeacherFooter = () => {
  return (
    <footer className="bg-[#1a2e21] text-white mt-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-8 text-sm">
        <div>
          <div className="mb-4">
            <Logo variant="full" size="sm" tone="light" />
          </div>
          <p className="text-gray-400 text-xs leading-relaxed">
            {BRAND.tagline}. Học tiếng Anh thông minh và hiệu quả cùng lộ trình cá nhân hóa tại{" "}
            {BRAND.name}.
          </p>
        </div>
        {[
          {
            title: "HỌC TẬP",
            links: ["Tất cả khóa học", "Lộ trình học tập", "Kỳ thi thử IELTS", "Thư viện tài liệu"],
          },
          {
            title: "CÔNG TY",
            links: ["Về chúng tôi", "Tuyển dụng", "Blog giáo dục", "Liên hệ"],
          },
          {
            title: "PHÁP LÝ",
            links: [
              "Điều khoản dịch vụ",
              "Chính sách bảo mật",
              "Chính sách hoàn tiền",
              "Câu hỏi thường gặp",
            ],
          },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-bold text-xs tracking-wider text-gray-400 mb-4">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l}>
                  <a href="#" className="text-gray-300 hover:text-white text-xs transition-colors">
                    {l}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-400">
        © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
      </div>
    </footer>
  );
};

export default TeacherFooter;
