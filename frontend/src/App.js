import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import SeatingPlan from './pages/SeatingPlan';
import InvigilatorApp from './pages/InvigilatorApp';
import StudentPortal from './pages/StudentPortal';
import AdminDashboard from './pages/AdminDashboard';
import UploadCSV from './pages/UploadCSV';
import ManageData from './pages/ManageData';
import GeneratePlans from './pages/GeneratePlans';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navbar />
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/admin" element={
              <ProtectedRoute role="admin">
                <AdminDashboard />
              </ProtectedRoute>
            } />
            <Route path="/admin/upload" element={
              <ProtectedRoute role="admin">
                <UploadCSV />
              </ProtectedRoute>
            } />
            <Route path="/admin/manage/:type" element={
              <ProtectedRoute role="admin">
                <ManageData />
              </ProtectedRoute>
            } />
            <Route path="/admin/generate-plans" element={
              <ProtectedRoute role="admin">
                <GeneratePlans />
              </ProtectedRoute>
            } />
            <Route path="/student" element={
              <ProtectedRoute role="student">
                <StudentPortal />
              </ProtectedRoute>
            } />
            <Route path="/invigilator" element={
              <ProtectedRoute role="invigilator">
                <InvigilatorApp />
              </ProtectedRoute>
            } />
            <Route path="/seating" element={
              <ProtectedRoute>
                <SeatingPlan />
              </ProtectedRoute>
            } />
            <Route path="/" element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;