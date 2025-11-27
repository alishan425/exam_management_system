import React, { useState, useEffect } from 'react';
import axios from 'axios';

const StudentPortal = () => {
  const [student, setStudent] = useState(null);
  const [exams, setExams] = useState([]);
  const [admitCards, setAdmitCards] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = JSON.parse(localStorage.getItem('user'));
    setStudent(userData);
    fetchStudentData(userData.id);
  }, []);

  const fetchStudentData = async (studentId) => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      // Fetch exams with seating plans
      const examsResponse = await axios.get('http://localhost:5000/api/students/exams', {
        headers: { 'x-auth-token': token }
      });
      setExams(examsResponse.data);

      // Fetch admit cards with room assignments
      const admitResponse = await axios.get('http://localhost:5000/api/students/admit-cards', {
        headers: { 'x-auth-token': token }
      });
      setAdmitCards(admitResponse.data);
    } catch (error) {
      console.error('Error fetching student data:', error);
    } finally {
      setLoading(false);
    }
  };

  const downloadAdmitCard = (admitCard) => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Admit Card - ${admitCard.exam.name}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .admit-card { border: 2px solid #000; padding: 20px; max-width: 600px; margin: 0 auto; }
            .header { text-align: center; margin-bottom: 20px; }
            .student-info { margin-bottom: 20px; }
            .qr-code { text-align: center; margin: 20px 0; }
            .instructions { margin-top: 20px; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="admit-card">
            <div class="header">
              <h1>UNIVERSITY EXAMINATION</h1>
              <h2>ADMIT CARD</h2>
            </div>
            
            <div class="student-info">
              <p><strong>Name:</strong> ${admitCard.student.name}</p>
              <p><strong>Student ID:</strong> ${admitCard.student.studentId}</p>
              <p><strong>Semester:</strong> ${admitCard.student.semester}</p>
              <p><strong>Section:</strong> ${admitCard.student.section}</p>
              <p><strong>Exam:</strong> ${admitCard.exam.name}</p>
              <p><strong>Date:</strong> ${new Date(admitCard.exam.date).toLocaleDateString()}</p>
              <p><strong>Time:</strong> ${admitCard.exam.time}</p>
              <p><strong>Venue:</strong> ${admitCard.venue.name}</p>
              <p><strong>Desk Number:</strong> ${admitCard.deskNumber}</p>
            </div>

            <div class="qr-code">
              <img src="http://localhost:5000${admitCard.qrCode}" alt="QR Code" width="150" height="150" />
              <p>Scan this QR code at exam hall</p>
            </div>

            <div class="instructions">
              <h3>Instructions:</h3>
              <ul>
                <li>Bring this admit card to the examination hall</li>
                <li>Carry your university ID card</li>
                <li>Report 30 minutes before exam time</li>
                <li>Seating will be verified by QR code scan</li>
              </ul>
            </div>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading Student Portal...</div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Student Portal</h1>

      {student && (
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h2 className="text-xl font-semibold mb-4">Student Information</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-500">Name</label>
              <p className="text-lg font-semibold">{student.name}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Student ID</label>
              <p className="text-lg font-semibold">{student.studentId}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Semester</label>
              <p className="text-lg font-semibold">{student.semester}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-500">Section</label>
              <p className="text-lg font-semibold">{student.section}</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Exam Schedule */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">My Exam Schedule</h2>
          {exams.length > 0 ? (
            <div className="space-y-4">
              {exams.map(exam => {
                const admitCard = admitCards.find(ac => ac.exam?.name === exam.name);
                return (
                  <div key={exam.id} className="border border-gray-200 rounded-lg p-4">
                    <h3 className="font-semibold text-lg text-blue-600">{exam.name}</h3>
                    <p className="text-gray-600">{exam.course}</p>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-2 text-sm">
                      <div>
                        <strong>Date:</strong> {new Date(exam.date).toLocaleDateString()}
                      </div>
                      <div>
                        <strong>Time:</strong> {exam.time}
                      </div>
                      <div>
                        <strong>Duration:</strong> {exam.duration} mins
                      </div>
                      {admitCard && (
                        <div>
                          <strong>Room:</strong> {admitCard.venue?.name || 'Not assigned'}
                        </div>
                      )}
                    </div>
                    {admitCard && admitCard.deskNumber && (
                      <div className="mt-2 p-2 bg-green-50 rounded">
                        <strong>Desk Number:</strong> {admitCard.deskNumber}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500">No upcoming exams.</p>
          )}
        </div>

        {/* Admit Cards */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Admit Cards</h2>
          {admitCards.length > 0 ? (
            <div className="space-y-4">
              {admitCards.map(admitCard => (
                <div key={admitCard._id} className="border border-gray-200 rounded-lg p-4">
                  <h3 className="font-semibold text-lg">{admitCard.exam.name}</h3>
                  <div className="grid grid-cols-2 gap-2 text-sm mt-2">
                    <div>
                      <strong>Date:</strong> {new Date(admitCard.exam.date).toLocaleDateString()}
                    </div>
                    <div>
                      <strong>Venue:</strong> {admitCard.venue.name}
                    </div>
                    <div>
                      <strong>Desk:</strong> {admitCard.deskNumber}
                    </div>
                    <div>
                      <strong>Time:</strong> {admitCard.exam.time}
                    </div>
                  </div>
                  <button
                    onClick={() => downloadAdmitCard(admitCard)}
                    className="mt-3 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 text-sm"
                  >
                    Download Admit Card
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500">No admit cards available.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentPortal;