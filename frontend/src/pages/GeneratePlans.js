import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const GeneratePlans = () => {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [dateSheets, setDateSheets] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [invigilators, setInvigilators] = useState([]);
  const [selectedExams, setSelectedExams] = useState([]);
  const [roomAssignments, setRoomAssignments] = useState({});
  const [invigilatorAssignments, setInvigilatorAssignments] = useState({});
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (selectedSession) {
      fetchDateSheets();
    }
  }, [selectedSession]);

  const fetchInitialData = async () => {
    try {
      const token = localStorage.getItem('token');
      const [sessionsRes, roomsRes, invigilatorsRes] = await Promise.all([
        axios.get('http://localhost:5000/api/admin/sessions', {
          headers: { 'x-auth-token': token }
        }),
        axios.get('http://localhost:5000/api/admin/rooms', {
          headers: { 'x-auth-token': token }
        }),
        axios.get('http://localhost:5000/api/admin/invigilators', {
          headers: { 'x-auth-token': token }
        })
      ]);

      setSessions(sessionsRes.data);
      setRooms(roomsRes.data.rooms || roomsRes.data);
      setInvigilators(invigilatorsRes.data.invigilators || invigilatorsRes.data);
      
      if (sessionsRes.data.length > 0) {
        setSelectedSession(sessionsRes.data[0].session_year);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error loading data: ' + error.message);
    }
  };

  const fetchDateSheets = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await axios.get('http://localhost:5000/api/admin/datesheets', {
        headers: { 'x-auth-token': token },
        params: { session: selectedSession }
      });
      setDateSheets(response.data.dateSheets || response.data);
    } catch (error) {
      console.error('Error fetching date sheets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleExamSelection = (examId, checked) => {
    if (checked) {
      setSelectedExams(prev => [...prev, examId]);
    } else {
      setSelectedExams(prev => prev.filter(id => id !== examId));
      // Remove assignments for deselected exam
      setRoomAssignments(prev => {
        const newAssignments = { ...prev };
        delete newAssignments[examId];
        return newAssignments;
      });
      setInvigilatorAssignments(prev => {
        const newAssignments = { ...prev };
        delete newAssignments[examId];
        return newAssignments;
      });
    }
  };

  const handleRoomAssignment = (examId, roomId) => {
    setRoomAssignments(prev => ({
      ...prev,
      [examId]: roomId
    }));
  };

  const handleInvigilatorAssignment = (examId, invigilatorId) => {
    setInvigilatorAssignments(prev => ({
      ...prev,
      [examId]: invigilatorId
    }));
  };

  const generateSeatingPlans = async () => {
    if (selectedExams.length === 0) {
      alert('Please select at least one exam');
      return;
    }

    // Validate assignments
    for (const examId of selectedExams) {
      if (!roomAssignments[examId]) {
        alert(`Please assign a room for ${dateSheets.find(e => e.id === examId)?.exam_name}`);
        return;
      }
      if (!invigilatorAssignments[examId]) {
        alert(`Please assign an invigilator for ${dateSheets.find(e => e.id === examId)?.exam_name}`);
        return;
      }
    }

    try {
      setGenerating(true);
      const token = localStorage.getItem('token');
      
      const response = await axios.post('http://localhost:5000/api/admin/generate-seating', {
        session: selectedSession,
        examIds: selectedExams,
        roomAssignments,
        invigilatorAssignments
      }, {
        headers: { 'x-auth-token': token }
      });

      alert('Seating plans generated successfully!');
      navigate('/admin');
    } catch (error) {
      alert('Error generating seating plans: ' + error.message);
    } finally {
      setGenerating(false);
    }
  };

  const autoAssign = () => {
    const newRoomAssignments = {};
    const newInvigilatorAssignments = {};
    
    selectedExams.forEach((examId, index) => {
      // Assign rooms in round-robin fashion
      const roomIndex = index % rooms.length;
      newRoomAssignments[examId] = rooms[roomIndex]?.id;
      
      // Assign invigilators in round-robin fashion
      const invigilatorIndex = index % invigilators.length;
      newInvigilatorAssignments[examId] = invigilators[invigilatorIndex]?.id;
    });
    
    setRoomAssignments(newRoomAssignments);
    setInvigilatorAssignments(newInvigilatorAssignments);
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link to="/admin" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">Generate Seating Plans</h1>
          <p className="text-gray-600 mt-2">Create automatic seating arrangements for exams</p>
        </div>

        {/* Session Selection */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4">Select Session</h2>
          <select
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Select Session</option>
            {sessions.map(session => (
              <option key={session.id} value={session.session_year}>
                {session.session_year} Session
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-8">Loading exams...</div>
        ) : (
          <>
            {/* Exams Selection */}
            <div className="bg-white rounded-lg shadow p-6 mb-6">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-semibold">Select Exams</h2>
                <button
                  onClick={autoAssign}
                  className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                >
                  Auto Assign
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {dateSheets.map(exam => (
                  <div key={exam.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center">
                        <input
                          type="checkbox"
                          checked={selectedExams.includes(exam.id)}
                          onChange={(e) => handleExamSelection(exam.id, e.target.checked)}
                          className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        />
                        <div className="ml-3">
                          <h3 className="text-lg font-medium">{exam.exam_name}</h3>
                          <p className="text-sm text-gray-600">
                            {exam.exam_date} at {exam.exam_time}
                          </p>
                        </div>
                      </div>
                    </div>

                    {selectedExams.includes(exam.id) && (
                      <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Room Assignment */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Assign Room
                          </label>
                          <select
                            value={roomAssignments[exam.id] || ''}
                            onChange={(e) => handleRoomAssignment(exam.id, e.target.value)}
                            className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Select Room</option>
                            {rooms.map(room => (
                              <option key={room.id} value={room.id}>
                                {room.room_name} (Capacity: {room.total_capacity})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Invigilator Assignment */}
                        <div>
                          <label className="block text-sm font-medium text-gray-700 mb-2">
                            Assign Invigilator
                          </label>
                          <select
                            value={invigilatorAssignments[exam.id] || ''}
                            onChange={(e) => handleInvigilatorAssignment(exam.id, e.target.value)}
                            className="border border-gray-300 rounded-md px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="">Select Invigilator</option>
                            {invigilators.map(invigilator => (
                              <option key={invigilator.id} value={invigilator.id}>
                                {invigilator.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {dateSheets.length === 0 && selectedSession && (
                <div className="text-center py-8 text-gray-500">
                  No exams found for {selectedSession} session. Please upload date sheet first.
                </div>
              )}
            </div>

            {/* Generate Button */}
            {selectedExams.length > 0 && (
              <div className="bg-white rounded-lg shadow p-6">
                <div className="text-center">
                  <button
                    onClick={generateSeatingPlans}
                    disabled={generating}
                    className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-lg font-semibold"
                  >
                    {generating ? 'Generating Plans...' : `Generate ${selectedExams.length} Seating Plan(s)`}
                  </button>
                  <p className="text-sm text-gray-600 mt-2">
                    This will create seating arrangements for {selectedExams.length} exam(s)
                  </p>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default GeneratePlans;