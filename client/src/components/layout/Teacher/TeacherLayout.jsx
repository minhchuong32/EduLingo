import { useState, useEffect } from 'react';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { authService } from '../../../services/auth.service';
import TeacherHeader from './TeacherHeader';
import TeacherFooter from './TeacherFooter';

const TeacherLayout = () => {
  const [user, setUser] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchUser = async () => {
      const isLoggedIn = localStorage.getItem('isLoggedIn');
      const role = localStorage.getItem('role');
      if (isLoggedIn === 'true' && role === 'teacher') {
        try {
          const res = await authService.getProfile('teacher');
          setUser(res.data);
        } catch (error) {
          console.error('Failed to fetch teacher profile', error);
          localStorage.removeItem('isLoggedIn');
          localStorage.removeItem('role');
          navigate('/login');
        }
      } else if (isLoggedIn !== 'true') {
        navigate('/login');
      } else {
        // Wrong role — send to appropriate page
        navigate('/');
      }
    };
    fetchUser();
  }, [navigate]);

  const handleLogout = async () => {
    try { await authService.logout(); } catch { /* ignore logout error */ }
    localStorage.removeItem('isLoggedIn');
    localStorage.removeItem('role');
    setUser(null);
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#f5f7f5] font-sans text-gray-900 flex flex-col overflow-x-hidden">
      <TeacherHeader user={user} handleLogout={handleLogout} />

      {/* Main Content */}
      <main className="flex-1 pt-16">
        <div key={location.pathname} className="animate-page-enter">
          <Outlet />
        </div>
      </main>

      <TeacherFooter />
    </div>
  );
};

export default TeacherLayout;
