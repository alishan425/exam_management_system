import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
  const { user } = useAuth();

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {user.role === 'student' ? (
          <>
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Student Portal</h2>
              <p className="text-gray-600 mb-4">Access your exam information and admit cards</p>
              <Link to="/student" className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700">
                Go to Student Portal
              </Link>
            </div>
          </>
        ) : (
          <>
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Invigilator App</h2>
              <p className="text-gray-600 mb-4">Scan QR codes and verify student seating</p>
              <Link to="/invigilator" className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
                Open Scanner
              </Link>
            </div>
            
            <div className="bg-white p-6 rounded-lg shadow-md">
              <h2 className="text-xl font-semibold mb-4">Seating Plans</h2>
              <p className="text-gray-600 mb-4">Generate and manage exam seating arrangements</p>
              <Link to="/seating" className="bg-purple-600 text-white px-4 py-2 rounded hover:bg-purple-700">
                Manage Seating
              </Link>
            </div>
          </>
        )}
        
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">System Info</h2>
          <div className="space-y-2">
            <p><strong>Name:</strong> {user.name}</p>
            <p><strong>Email:</strong> {user.email}</p>
            <p><strong>Role:</strong> {user.role}</p>
            {user.role === 'student' && (
              <>
                <p><strong>Student ID:</strong> {user.studentId}</p>
                <p><strong>Semester:</strong> {user.semester}</p>
                <p><strong>Section:</strong> {user.section}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;