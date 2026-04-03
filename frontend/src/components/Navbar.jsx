import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className="bg-gray-900 border-b border-gray-800 px-6 py-3 flex items-center justify-between sticky top-0 z-50">
      <Link to="/dashboard" className="flex items-center gap-2 text-white font-bold text-lg">
        {/* Simple video icon */}
        <span className="text-brand-500 text-2xl">▶</span>
        VideoVault
      </Link>

      <div className="flex items-center gap-6">
        <Link to="/dashboard" className="text-gray-300 hover:text-white text-sm">Library</Link>
        {(user?.role === 'editor' || user?.role === 'admin') && (
          <Link to="/upload" className="text-gray-300 hover:text-white text-sm">Upload</Link>
        )}
        {user?.role === 'admin' && (
          <Link to="/admin" className="text-gray-300 hover:text-white text-sm">Admin</Link>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm text-white font-medium">{user?.name}</p>
          <p className="text-xs text-gray-400 capitalize">{user?.role}</p>
        </div>
        <button
          onClick={handleLogout}
          className="bg-gray-700 hover:bg-gray-600 text-white text-sm px-3 py-1.5 rounded-lg"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
