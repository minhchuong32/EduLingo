import React from 'react';
import { Link } from 'react-router-dom';

const TermsOfService = () => {
  return (
    <div className="min-h-screen bg-gray-50/50 pt-28 pb-16 font-sans animate-fade-in-up">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav className="flex mb-6 text-sm text-gray-500" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#2f6345] transition-colors">Trang chủ</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium">Điều khoản dịch vụ</span>
        </nav>

        {/* Content Card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-green-900/5 p-8 md:p-12">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-6 tracking-tight">
            Điều Khoản Dịch Vụ
          </h1>
          <p className="text-gray-500 text-sm mb-8">Cập nhật lần cuối: 20 tháng 6, 2026</p>

          <div className="prose prose-green max-w-none text-gray-700 space-y-6 leading-relaxed">
            <p>
              Chào mừng bạn đến với nền tảng học tiếng Anh trực tuyến <strong>EduLingo</strong>. Bằng việc truy cập trang web, tạo tài khoản và mua sắm khóa học tại EduLingo, bạn đồng ý tuân thủ các Điều khoản dịch vụ dưới đây. Vui lòng đọc kỹ trước khi sử dụng dịch vụ của chúng tôi.
            </p>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">1. Tài khoản người dùng</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Bạn phải cung cấp thông tin chính xác, đầy đủ khi đăng ký tài khoản (họ tên, email).</li>
              <li>Bạn có trách nhiệm bảo mật mật khẩu của mình và chịu mọi trách nhiệm cho hoạt động diễn ra dưới tài khoản của bạn.</li>
              <li>Nghiêm cấm việc chia sẻ chung tài khoản học tập cho nhiều người sử dụng. Nếu phát hiện vi phạm, hệ thống có quyền khóa tài khoản vĩnh viễn mà không hoàn tiền.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">2. Quyền sở hữu trí tuệ và Bản quyền khóa học</h2>
            <p>
              Tất cả các tài liệu học tập, bao gồm bài học video, giáo trình, bài tập từ vựng, âm thanh, hình ảnh và công cụ tương tác trên EduLingo đều thuộc sở hữu độc quyền của chúng tôi hoặc được cấp phép hợp pháp.
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Bạn chỉ được sử dụng tài liệu khóa học cho mục đích cá nhân, phi thương mại.</li>
              <li>Nghiêm cấm các hành vi sao chép, tải về (trừ khi có tính năng cho phép tải), phát tán hoặc bán lại nội dung khóa học dưới bất kỳ hình thức nào.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">3. Chính sách thanh toán và Mua khóa học</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Giá các khóa học trực tuyến được niêm yết rõ ràng trên trang web. Chúng tôi có quyền điều chỉnh giá hoặc mở các chương trình khuyến mãi theo từng thời kỳ.</li>
              <li>Giao dịch mua khóa học sẽ có hiệu lực ngay khi hệ thống đối tác của chúng tôi xác nhận đã nhận đủ số tiền thanh toán từ bạn.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">4. Chính sách Đổi / Trả và Hoàn tiền khóa học</h2>
            <p>Để đảm bảo quyền lợi tối đa cho học viên, chúng tôi áp dụng chính sách hoàn trả khóa học như sau:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Thời gian áp dụng:</strong> Học viên có quyền yêu cầu hoàn trả học phí trong vòng <strong>7 ngày</strong> kể từ ngày đăng ký mua khóa học thành công.</li>
              <li><strong>Điều kiện hoàn tiền:</strong> Khóa học chưa được học quá <strong>20%</strong> tổng lượng nội dung bài giảng.</li>
              <li><strong>Hình thức xử lý:</strong> Sau khi nhận yêu cầu hợp lệ qua email hỗ trợ, chúng tôi sẽ hoàn trả 100% số tiền đã đóng vào tài khoản ngân hàng của bạn trong vòng 3-5 ngày làm việc.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">5. Giới hạn trách nhiệm</h2>
            <p>
              Chúng tôi luôn nỗ lực duy trì hệ thống chạy ổn định và cập nhật nội dung tốt nhất. Tuy nhiên, EduLingo không đảm bảo dịch vụ không bao giờ gián đoạn do các sự cố đường truyền internet hoặc bảo trì hệ thống ngoài tầm kiểm soát. Chúng tôi sẽ cố gắng khắc phục sự cố nhanh nhất có thể.
            </p>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">6. Điều chỉnh và bổ sung điều khoản</h2>
            <p>
              EduLingo có quyền sửa đổi hoặc thay thế các điều khoản dịch vụ này bất kỳ lúc nào. Mọi sự thay đổi lớn sẽ được thông báo trực tiếp trên trang chủ hoặc qua email của bạn trước ít nhất 3 ngày trước khi áp dụng.
            </p>
          </div>

          <div className="mt-12 pt-8 border-t border-gray-100 flex justify-center">
            <Link 
              to="/register" 
              className="px-8 py-3 rounded-full bg-[#1f3f2d] hover:bg-[#152a1e] text-white text-base font-semibold transition-all shadow-md"
            >
              Quay lại đăng ký
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
