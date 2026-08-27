import { Link, useLocation, useNavigate } from 'react-router-dom';

function initials(username) {
  if (!username) return '?';
  return username.slice(0, 2).toUpperCase();
}

export default function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const currentUser = JSON.parse(localStorage.getItem('auth_user') || 'null');

  function handleLogout() {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    navigate('/login');
  }

  const navLink = (to, label) => {
    const isActive = location.pathname === to;
    return (
      <Link
        to={to}
        className={`text-sm px-3 py-1.5 rounded-md transition-colors ${
          isActive
            ? 'bg-gray-900 text-white font-medium'
            : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
        }`}
      >
        {label}
      </Link>
    );
  };

  return (
    <nav className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b border-gray-200">
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="w-7 h-7 rounded-md bg-gray-900 text-white flex items-center justify-center text-xs font-bold">
            CC
          </div>
          <span className="text-sm font-semibold text-gray-900 group-hover:text-gray-600 transition-colors">
            Channel Config
          </span>
        </Link>

        <div className="flex items-center gap-1">
          {currentUser?.is_admin && navLink('/team', 'Team')}
          {navLink('/account', 'My Account')}

          <div className="w-px h-6 bg-gray-200 mx-2" />

          {currentUser && (
            <div className="flex items-center gap-2 pl-1 pr-1">
              <div className="w-7 h-7 rounded-full bg-gray-100 border border-gray-200 flex items-center justify-center text-[10px] font-semibold text-gray-600">
                {initials(currentUser.username)}
              </div>
              <span className="text-sm text-gray-700 hidden sm:inline">{currentUser.username}</span>
            </div>
          )}

          <button
            onClick={handleLogout}
            className="text-sm px-3 py-1.5 rounded-md text-red-500 hover:text-white hover:bg-red-500 font-medium transition-colors ml-1"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
