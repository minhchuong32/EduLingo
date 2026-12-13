import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import InputField from '../../components/common/InputField';
import Button from '../../components/common/Button';
import { authService } from '../../services/auth.service';
import AuthLayout from '../../components/layout/AuthLayout';

const Login = () => {
  const [formData, setFormData] = useState({ identifier: '', password: '' });
  const [errors, setErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');
  const googleWrapperRef = useRef(null);
  const [googleBtnWidth, setGoogleBtnWidth] = useState(() =>
    typeof window !== 'undefined' ? Math.min(400, Math.max(240, window.innerWidth - 48)) : 320
  );

  useEffect(() => {
    const el = googleWrapperRef.current;
    if (!el) return;

    const updateWidth = () => {
      const measured = Math.floor(el.getBoundingClientRect().width);
      if (measured > 0) {
        setGoogleBtnWidth(Math.min(400, Math.max(220, measured)));
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const navigate = useNavigate();

  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) {
      setErrors((prev) => ({ ...prev, [id]: '' }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.identifier) {
      newErrors.identifier = 'Vui lòng nhập tên đăng nhập hoặc email';
    }

    if (!formData.password) {
      newErrors.password = 'Vui lòng nhập mật khẩu';
    } else if (formData.password.length < 6) {
      newErrors.password = 'Mật khẩu phải có ít nhất 6 ký tự';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError('');

    if (!validate()) return;

    setIsLoading(true);
    try {
      const response = await authService.login(formData.identifier, formData.password);
      const redirectUrl = response.data?.redirect_url || response.redirect_url;

      if (redirectUrl) {
        localStorage.setItem('isLoggedIn', 'true');
        const role = redirectUrl.includes('admin') ? 'admin'
          : redirectUrl.includes('teacher') ? 'teacher'
          : 'user';
        localStorage.setItem('role', role);
        if (role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate(redirectUrl);
        }
      } else {
        navigate('/');
      }
    } catch (error) {
      setApiError(error.message || 'Đăng nhập thất bại. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSuccess = async (credential) => {
    setApiError('');
    setIsLoading(true);
    try {
      const response = await authService.googleLogin(credential);
      const redirectUrl = response.data?.redirect_url || response.redirect_url;

      if (redirectUrl) {
        localStorage.setItem('isLoggedIn', 'true');
        const role = redirectUrl.includes('admin') ? 'admin'
          : redirectUrl.includes('teacher') ? 'teacher'
          : 'user';
        localStorage.setItem('role', role);
        if (role === 'admin') {
          navigate('/admin/dashboard');
        } else {
          navigate(redirectUrl);
        }
      } else {
        navigate('/');
      }
    } catch (error) {
      setApiError(error.message || 'Đăng nhập Google thất bại. Vui lòng thử lại.');
    } finally {
      setIsLoading(false);
    }
  };

  const MailIcon = (
    <svg className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
    </svg>
  );

  const LockIcon = (
    <svg className="h-5 w-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
    </svg>
  );

  return (
    <AuthLayout
      title="Chào mừng trở lại"
      subtitle="Vui lòng nhập thông tin của bạn để tiếp tục hành trình."
    >
          {/* Toggle Login/Register */}
          <div className="flex p-1 bg-gray-100/80 rounded-xl mb-8">
            <button className="flex-1 py-2.5 text-sm font-semibold rounded-lg bg-white shadow-sm text-gray-900 transition-all">
              Đăng nhập
            </button>
            <Link to="/register" className="flex-1 py-2.5 text-sm font-medium rounded-lg text-gray-500 hover:text-gray-900 text-center transition-all">
              Đăng ký
            </Link>
          </div>

          {apiError && (
            <div className="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start">
              <svg className="w-5 h-5 mr-2 shrink-0 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              {apiError}
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <InputField
              id="identifier"
              type="text"
              label="Email hoặc Tên đăng nhập"
              placeholder="ten@congty.com hoặc taikhoan"
              value={formData.identifier}
              onChange={handleChange}
              error={errors.identifier}
              autoComplete="username"
              icon={MailIcon}
            />

            <InputField
              id="password"
              type="password"
              label="Mật khẩu"
              placeholder="••••••••"
              value={formData.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="current-password"
              icon={LockIcon}
              labelRight={
                <Link to="/forgot-password" className="font-semibold text-brand-600 hover:text-brand-700 transition-colors">
                  Quên mật khẩu?
                </Link>
              }
            />

            <Button
              type="submit"
              isLoading={isLoading}
              className="!bg-brand-600 hover:!bg-brand-700 min-h-[44px] !py-3 !rounded-xl text-base shadow-md w-full transition-all"
            >
              Đăng nhập
            </Button>
          </form>

          {/* Divider */}
          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-200"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase font-semibold">
              <span className="bg-white px-4 text-gray-400 tracking-wider">Hoặc tiếp tục với</span>
            </div>
          </div>

          {/* Social Logins */}
          <div ref={googleWrapperRef} className="w-full flex justify-center overflow-hidden">
            <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || 'YOUR_GOOGLE_CLIENT_ID'}>
              <div className="flex justify-center w-full">
                <GoogleLogin
                  onSuccess={(credentialResponse) => {
                    handleGoogleSuccess(credentialResponse.credential);
                  }}
                  onError={() => {
                    setApiError('Khởi tạo đăng nhập Google thất bại.');
                  }}
                  type="standard"
                  theme="outline"
                  size="large"
                  text="continue_with"
                  shape="pill"
                  width={String(googleBtnWidth)}
                />
              </div>
            </GoogleOAuthProvider>
          </div>

          <p className="text-xs text-center text-gray-500 mt-10 max-w-xs mx-auto leading-relaxed">
            Bằng cách tiếp tục, bạn đồng ý với <Link to="/terms-of-service" className="text-[#2f6345] font-semibold hover:underline">Điều khoản dịch vụ</Link> và <Link to="/privacy-policy" className="text-[#2f6345] font-semibold hover:underline">Chính sách bảo mật</Link> của EduLingo.
          </p>
    </AuthLayout>
  );
};

export default Login;
