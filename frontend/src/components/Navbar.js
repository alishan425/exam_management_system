import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  const getRoleDisplay = (role) => {
    switch (role) {
      case 'student':
        return 'Student';
      case 'invigilator':
        return 'Invigilator';
      case 'admin':
        return 'Administrator';
      default:
        return 'User';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'student':
        return 'bg-green-500';
      case 'invigilator':
        return 'bg-purple-500';
      case 'admin':
        return 'bg-red-500';
      default:
        return 'bg-blue-500';
    }
  };

  return (
    <nav className="bg-blue-600 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-xl font-bold hover:text-blue-200 transition duration-200">
              Exam Management System
            </Link>
            <span className={`${getRoleColor(user.role)} px-3 py-1 rounded-full text-sm font-medium`}>
              {getRoleDisplay(user.role)}
            </span>
          </div>
          
          <div className="flex items-center space-x-6">
            {/* Navigation Links based on role */}
            {user.role === 'admin' && (
              <Link 
                to="/admin" 
                className="hover:text-blue-200 transition duration-200 font-medium"
              >
                Admin Dashboard
              </Link>
            )}
            {user.role === 'student' && (
              <Link 
                to="/student" 
                className="hover:text-blue-200 transition duration-200 font-medium"
              >
                Student Portal
              </Link>
            )}
            {user.role === 'invigilator' && (
              <Link 
                to="/invigilator" 
                className="hover:text-blue-200 transition duration-200 font-medium"
              >
                Invigilator App
              </Link>
            )}
            
            {/* User Info and Logout */}
            <div className="flex items-center space-x-4 border-l border-blue-500 pl-4">
              <div className="text-right">
                <p className="font-medium">{user.name}</p>
                <p className="text-blue-200 text-sm">{user.email}</p>
              </div>
              <button
                onClick={handleLogout}
                className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded transition duration-200 font-medium"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;