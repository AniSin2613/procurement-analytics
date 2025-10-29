import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

const Navigation = () => {
  const location = useLocation();
  const { user, logout } = useAuth();

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="nav-sidebar">
      <div className="nav-title">
        <h2>Procurement Analytics</h2>
      </div>
      
      <ul className="nav-menu">
        <li className="nav-item">
          <Link 
            to="/" 
            className={`nav-link ${isActive('/') ? 'active' : ''}`}
          >
            Dashboard
          </Link>
        </li>
        <li className="nav-item">
          <Link 
            to="/spend" 
            className={`nav-link ${isActive('/spend') ? 'active' : ''}`}
          >
            Spend Analysis
          </Link>
        </li>
        <li className="nav-item">
          <Link 
            to="/suppliers" 
            className={`nav-link ${isActive('/suppliers') ? 'active' : ''}`}
          >
            Supplier Performance
          </Link>
        </li>
      </ul>
      
      <div className="user-info">
        <p><strong>{user?.username}</strong></p>
        <p>{user?.role}</p>
        <button onClick={logout} className="logout-btn">
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navigation;