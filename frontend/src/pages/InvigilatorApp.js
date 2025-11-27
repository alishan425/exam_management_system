import React, { useState, useEffect } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import axios from 'axios';

const InvigilatorApp = () => {
  const [scanResult, setScanResult] = useState(null);
  const [currentDesk, setCurrentDesk] = useState('');
  const [attendanceLog, setAttendanceLog] = useState([]);
  const [dutySchedule, setDutySchedule] = useState([]);
  const [activeTab, setActiveTab] = useState('scanner'); // 'scanner' or 'schedule'

  useEffect(() => {
    fetchDutySchedule();
    
    // Initialize QR Scanner
    const scanner = new Html5QrcodeScanner('qr-reader', {
      qrbox: {
        width: 250,
        height: 250,
      },
      fps: 5,
    });

    scanner.render(success, error);

    function success(result) {
      scanner.clear();
      handleQRScan(result);
    }

    function error(err) {
      // console.warn(err);
    }

    // Cleanup function
    return () => {
      scanner.clear().catch(error => {
        console.error("Failed to clear html5QrcodeScanner. ", error);
      });
    };
  }, []);

  const fetchDutySchedule = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/invigilators/schedule', {
        headers: { 'x-auth-token': token }
      });
      setDutySchedule(response.data);
    } catch (error) {
      console.error('Error fetching duty schedule:', error);
    }
  };

  const handleQRScan = async (qrData) => {
    try {
      const token = localStorage.getItem('token');
      const invigilatorId = JSON.parse(localStorage.getItem('user')).id;

      const response = await axios.post('/api/seating/verify', {
        qrData,
        currentDesk,
        invigilatorId
      }, {
        headers: { 'x-auth-token': token }
      });

      setScanResult(response.data);
      setAttendanceLog(prev => [response.data, ...prev.slice(0, 9)]); // Keep only last 10 records
    } catch (error) {
      console.error('Scan error:', error);
      setScanResult({
        verified: false,
        error: 'Failed to verify student'
      });
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Invigilator Portal</h1>
      
      {/* Tab Navigation */}
      <div className="mb-6">
        <div className="flex border-b border-gray-200">
          <button
            className={`py-2 px-4 font-medium ${
              activeTab === 'scanner'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('scanner')}
          >
            QR Scanner
          </button>
          <button
            className={`py-2 px-4 font-medium ${
              activeTab === 'schedule'
                ? 'border-b-2 border-blue-500 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
            onClick={() => setActiveTab('schedule')}
          >
            Duty Schedule
          </button>
        </div>
      </div>

      {activeTab === 'scanner' ? (
        /* QR Scanner Section */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* QR Scanner */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">QR Code Scanner</h2>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Desk Number
              </label>
              <input
                type="text"
                value={currentDesk}
                onChange={(e) => setCurrentDesk(e.target.value.toUpperCase())}
                placeholder="e.g., A15"
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div id="qr-reader" className="mb-4"></div>
          </div>

          {/* Scan Result */}
          <div className="bg-white p-6 rounded-lg shadow-md">
            <h2 className="text-xl font-semibold mb-4">Verification Result</h2>
            
            {scanResult && (
              <div className={`p-4 rounded-lg ${
                scanResult.verified && scanResult.isCorrectSeat 
                  ? 'bg-green-100 border border-green-400' 
                  : 'bg-red-100 border border-red-400'
              }`}>
                {scanResult.verified ? (
                  <>
                    {scanResult.isCorrectSeat ? (
                      <div className="text-green-800">
                        <div className="flex items-center mb-2">
                          <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                          <span className="font-semibold">Verified Successfully</span>
                        </div>
                        <p><strong>Name:</strong> {scanResult.student.name}</p>
                        <p><strong>Student ID:</strong> {scanResult.student.studentId}</p>
                        <p><strong>Semester:</strong> {scanResult.student.semester}</p>
                        <p><strong>Section:</strong> {scanResult.student.section}</p>
                        <p><strong>Assigned Desk:</strong> {scanResult.assignedDesk}</p>
                      </div>
                    ) : (
                      <div className="text-red-800">
                        <div className="flex items-center mb-2">
                          <svg className="w-6 h-6 mr-2" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                          </svg>
                          <span className="font-semibold">Wrong Seat!</span>
                        </div>
                        <p><strong>Student:</strong> {scanResult.student.name}</p>
                        <p><strong>Assigned Desk:</strong> {scanResult.assignedDesk}</p>
                        <p><strong>Current Desk:</strong> {scanResult.scannedDesk}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-red-800">
                    <p>Verification failed: {scanResult.error}</p>
                  </div>
                )}
              </div>
            )}

            {!scanResult && (
              <div className="text-gray-500 text-center py-8">
                <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <p>Scan a student QR code to see verification results</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Duty Schedule Section */
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-semibold mb-4">My Duty Schedule</h2>
          {dutySchedule.length > 0 ? (
            <div className="space-y-4">
              {dutySchedule.map((duty, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 transition-colors">
                  <h3 className="font-semibold text-lg text-blue-600">{duty.exam_name}</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-2 text-sm">
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z" clipRule="evenodd" />
                      </svg>
                      <strong>Date:</strong> {new Date(duty.date).toLocaleDateString()}
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                      </svg>
                      <strong>Time:</strong> {duty.time}
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4 4a2 2 0 012-2h8a2 2 0 012 2v12a1 1 0 110 2h-3a1 1 0 01-1-1v-2a1 1 0 00-1-1H9a1 1 0 00-1 1v2a1 1 0 01-1 1H4a1 1 0 110-2V4zm3 1h2v2H7V5zm2 4H7v2h2V9zm2-4h2v2h-2V5zm2 4h-2v2h2V9z" clipRule="evenodd" />
                      </svg>
                      <strong>Venue:</strong> {duty.venue_name}
                    </div>
                    <div className="flex items-center">
                      <svg className="w-4 h-4 mr-2 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" />
                      </svg>
                      <strong>Location:</strong> {duty.venue_location || 'Main Campus'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p>No duty assignments found.</p>
            </div>
          )}
        </div>
      )}

      {/* Attendance Log */}
      <div className="mt-8 bg-white p-6 rounded-lg shadow-md">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">Recent Scans</h2>
          {attendanceLog.length > 0 && (
            <span className="text-sm text-gray-500">
              Total: {attendanceLog.length}
            </span>
          )}
        </div>
        <div className="overflow-x-auto">
          {attendanceLog.length > 0 ? (
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Assigned Desk
                  </th>
                  <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Scanned Desk
                  </th>
                  <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {attendanceLog.map((log, index) => (
                  <tr key={index} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {log.student?.name || 'N/A'}
                      </div>
                      <div className="text-sm text-gray-500">
                        {log.student?.studentId || 'N/A'}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.assignedDesk || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {log.scannedDesk || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        log.isCorrectSeat 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {log.isCorrectSeat ? 'Correct' : 'Wrong Seat'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date().toLocaleTimeString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p>No scans yet. Start scanning student QR codes to see records here.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default InvigilatorApp;