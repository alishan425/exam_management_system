import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';

const UploadCSV = () => {
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState(null);
  const [selectedSession, setSelectedSession] = useState('2025');

  const handleFileUpload = async (type, file) => {
    if (!file) {
      alert('Please select a file');
      return;
    }

    setUploading(true);
    setUploadResult(null);

    const formData = new FormData();
    formData.append('file', file);

    try {
      const token = localStorage.getItem('token');
      let endpoint = '';

      switch (type) {
        case 'students':
          endpoint = '/api/admin/upload/students';
          break;
        case 'rooms':
          endpoint = '/api/admin/upload/rooms';
          break;
        case 'datesheet':
          endpoint = '/api/admin/upload/datesheet';
          formData.append('sessionYear', selectedSession);
          break;
        case 'invigilators':
          endpoint = '/api/admin/upload/invigilators';
          break;
        default:
          throw new Error('Invalid upload type');
      }

      const response = await axios.post(`http://localhost:5000${endpoint}`, formData, {
        headers: {
          'x-auth-token': token,
          'Content-Type': 'multipart/form-data'
        }
      });

      setUploadResult({
        success: true,
        message: response.data.message,
        summary: response.data.summary
      });
    } catch (error) {
      setUploadResult({
        success: false,
        message: error.response?.data?.message || 'Upload failed',
        errors: error.response?.data?.errors || []
      });
    } finally {
      setUploading(false);
    }
  };

  const UploadSection = ({ title, type, description, sampleFormat }) => (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <h3 className="text-xl font-semibold mb-4">{title}</h3>
      <p className="text-gray-600 mb-4">{description}</p>
      
      <div className="bg-gray-50 p-4 rounded-lg mb-4">
        <h4 className="font-semibold mb-2">CSV Format:</h4>
        <pre className="text-sm bg-white p-3 rounded border">{sampleFormat}</pre>
      </div>

      {type === 'datesheet' && (
        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Select Session
          </label>
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="2022">2022 Session</option>
            <option value="2023">2023 Session</option>
            <option value="2024">2024 Session</option>
            <option value="2025">2025 Session</option>
          </select>
        </div>
      )}

      <div className="flex items-center space-x-4">
        <input
          type="file"
          accept=".csv"
          onChange={(e) => handleFileUpload(type, e.target.files[0])}
          className="flex-1"
          disabled={uploading}
        />
        {uploading && (
          <div className="text-blue-600">Uploading...</div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link to="/admin" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Upload Data via CSV</h1>
          <p className="text-gray-600 mt-2">Upload your data in the specified CSV formats</p>
        </div>

        {uploadResult && (
          <div className={`p-4 rounded-lg mb-6 ${
            uploadResult.success ? 'bg-green-100 border border-green-400 text-green-800' : 'bg-red-100 border border-red-400 text-red-800'
          }`}>
            <h4 className="font-semibold">{uploadResult.success ? 'Success!' : 'Error!'}</h4>
            <p>{uploadResult.message}</p>
            {uploadResult.summary && (
              <div className="mt-2">
                <p>Total: {uploadResult.summary.total} | Success: {uploadResult.summary.success} | Errors: {uploadResult.summary.errors}</p>
                {uploadResult.summary.errorDetails && uploadResult.summary.errorDetails.length > 0 && (
                  <div className="mt-2">
                    <h5 className="font-semibold">Error Details:</h5>
                    <ul className="list-disc list-inside text-sm">
                      {uploadResult.summary.errorDetails.slice(0, 5).map((error, index) => (
                        <li key={index}>{error}</li>
                      ))}
                      {uploadResult.summary.errorDetails.length > 5 && (
                        <li>... and {uploadResult.summary.errorDetails.length - 5} more errors</li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        <UploadSection
          title="Upload Students"
          type="students"
          description="Upload student data including registration numbers, names, semesters, sessions, and sections."
          sampleFormat={`name,student_reg_no,semester,session,section,email,course\nJohn Doe,2022-CS-001,5,2022,A,john@student.com,Computer Science\nJane Smith,2022-CS-002,5,2022,B,jane@student.com,Computer Science`}
        />

        <UploadSection
          title="Upload Rooms"
          type="rooms"
          description="Upload exam room data with room names, number of rows, and seats per row."
          sampleFormat={`RoomName,Number_of_Rows,No_of_seats_in_one_row\nMain Hall,10,15\nLab A,5,10\nRoom 101,8,12`}
        />

        <UploadSection
          title="Upload Date Sheet"
          type="datesheet"
          description="Upload exam schedule for the selected session including exam names, dates, times, and examiner names."
          sampleFormat={`exam_name,exam_date,exam_time,examiner_name,course_code,total_marks,duration\nPhysics Midterm,2024-12-20,10:00 AM,Dr. Smith,PHY101,100,180\nMathematics Final,2024-12-22,02:00 PM,Prof. Johnson,MATH201,100,180`}
        />

        <UploadSection
          title="Upload Invigilators"
          type="invigilators"
          description="Upload invigilator data with names and contact information."
          sampleFormat={`name,contact_no,email\nProfessor Ali,03001234567,ali@university.com\nDr. Sarah,03119876543,sarah@university.com`}
        />
      </div>
    </div>
  );
};

export default UploadCSV;