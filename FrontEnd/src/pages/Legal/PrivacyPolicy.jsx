import React from 'react';
import { Link } from 'react-router-dom';

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gray-50/50 pt-28 pb-16 font-sans animate-fade-in-up">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Breadcrumbs */}
        <nav className="flex mb-6 text-sm text-gray-500" aria-label="Breadcrumb">
          <Link to="/" className="hover:text-[#2f6345] transition-colors">Trang chủ</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium">Chính sách bảo mật</span>
        </nav>

        {/* Content Card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-green-900/5 p-8 md:p-12">
          <h1 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-6 tracking-tight">
            Chính Sách Bảo Mật Thông Tin
          </h1>
          <p className="text-gray-500 text-sm mb-8">Cập nhật lần cuối: 20 tháng 6, 2026</p>

          <div className="prose prose-green max-w-none text-gray-700 space-y-6 leading-relaxed">
            <p>
              Chào mừng bạn đến với <strong>EduLingo</strong>. Chúng tôi coi trọng quyền riêng tư của bạn và cam kết bảo vệ thông tin cá nhân của người học. Chính sách này giải thích cách chúng tôi thu thập, sử dụng và bảo vệ thông tin của bạn khi đăng ký tài khoản và mua các khóa học trực tuyến trên nền tảng của chúng tôi.
            </p>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">1. Thông tin chúng tôi thu thập</h2>
            <p>Khi bạn tương tác với nền tảng EduLingo, chúng tôi có thể thu thập các loại thông tin sau:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Thông tin tài khoản:</strong> Họ tên, email, tên đăng nhập, mật khẩu được mã hóa.</li>
              <li><strong>Thông tin thanh toán:</strong> Lịch sử giao dịch mua khóa học, mã giao dịch. (Chúng tôi KHÔNG lưu trữ trực tiếp thông tin thẻ ngân hàng hay tài khoản thanh toán của bạn; toàn bộ được xử lý qua cổng thanh toán đối tác uy tín, bảo mật).</li>
              <li><strong>Thông tin học tập:</strong> Lịch sử học từ vựng, kết quả bài thi thử, điểm số, tệp ghi âm giọng nói (nếu sử dụng tính năng luyện phát âm) và thời gian học tập.</li>
              <li><strong>Dữ liệu kỹ thuật:</strong> Địa chỉ IP, loại trình duyệt, hệ điều hành và lịch sử tương tác trên hệ thống qua cookie.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">2. Mục đích sử dụng thông tin</h2>
            <p>Chúng tôi sử dụng thông tin cá nhân thu thập được cho các mục đích:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Cung cấp tài khoản học tập và quản lý quyền truy cập khóa học đã mua.</li>
              <li>Hỗ trợ xử lý giao dịch mua bán khóa học và phát hành hóa đơn (nếu có).</li>
              <li>Cá nhân hóa lộ trình học tiếng Anh bằng công nghệ phân tích thông minh (AI).</li>
              <li>Gửi thông báo cập nhật bài học, khóa học mới hoặc các chương trình ưu đãi đặc biệt phù hợp với nhu cầu của bạn.</li>
              <li>Nâng cao bảo mật hệ thống và giải quyết các khiếu nại, sự cố kỹ thuật.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">3. Thời gian và phương thức lưu trữ</h2>
            <p>
              Dữ liệu của bạn được lưu trữ an toàn trong cơ sở dữ liệu đám mây của chúng tôi. Chúng tôi áp dụng các công nghệ bảo mật tiêu chuẩn để ngăn ngừa việc truy cập bất hợp pháp. Dữ liệu cá nhân sẽ được lưu trữ cho đến khi bạn yêu cầu xóa tài khoản hoặc khi không còn mục đích sử dụng theo quy định của pháp luật.
            </p>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">4. Chia sẻ thông tin với bên thứ ba</h2>
            <p>
              EduLingo cam kết không bán, trao đổi hoặc cho thuê thông tin cá nhân của bạn cho bên thứ ba vì mục đích thương mại. Chúng tôi chỉ chia sẻ thông tin trong các trường hợp cần thiết sau:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Đối tác thanh toán:</strong> Cần thiết để thực hiện thanh toán mua khóa học.</li>
              <li><strong>Yêu cầu pháp lý:</strong> Tiết lộ thông tin khi được yêu cầu bởi cơ quan có thẩm quyền tuân theo pháp luật hiện hành.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">5. Quyền lợi của bạn</h2>
            <p>Bạn có toàn quyền đối với dữ liệu cá nhân của mình, bao gồm:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Truy cập, xem và cập nhật thông tin cá nhân trong mục cấu hình tài khoản.</li>
              <li>Yêu cầu tạm ngưng hoặc xóa vĩnh viễn tài khoản học tập (đồng nghĩa với việc hủy truy cập các khóa học đã mua).</li>
              <li>Từ chối nhận email thông tin quảng cáo bất kỳ lúc nào bằng cách nhấp vào liên kết "Hủy đăng ký" ở cuối email.</li>
            </ul>

            <h2 className="text-xl font-bold text-gray-900 pt-4 border-t border-gray-100">6. Liên hệ chúng tôi</h2>
            <p>
              Nếu bạn có bất kỳ câu hỏi hoặc phản hồi nào về Chính sách bảo mật này, vui lòng liên hệ qua email: <strong>support@edulingo.edu.vn</strong> hoặc hotline chăm sóc khách hàng trực tuyến của chúng tôi.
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

export default PrivacyPolicy;
