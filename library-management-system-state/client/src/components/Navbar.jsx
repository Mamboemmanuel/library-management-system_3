import { Link, useNavigate } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

export default function Navbar() {
  const { items } = useReadingList();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="container header-inner">
        <Link to="/" className="brand-link">
          City Library Catalog
        </Link>

        <nav className="nav-links" aria-label="Main navigation">
          <Link to="/" className="nav-link">
            Catalog
          </Link>
          <Link to="/bookings" className="nav-link">
            Book a Space
          </Link>
          <Link to="/reading-list" className="nav-link reading-list-link">
            Reading List ({items.length})
          </Link>

          {token ? (
            <button type="button" onClick={handleLogout} className="nav-btn">
              Logout
            </button>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Login
              </Link>
              <Link to="/register" className="nav-link">
                Register
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
