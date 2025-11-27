import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SeatingPlan = () => {
  const [exams, setExams] = useState([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [venue, setVenue] = useState({ name: '', capacity: 0, location: '' });
  const [date, setDate] = useState('');
  const [seatingPlan, setSeatingPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchExams();
  }, []);

  const fetchExams = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get('/api/exams', {
        headers: { 'x-auth-token': token }
      });
      setExams(response.data);
    } catch (error) {
      console.error('Error fetching exams:', error);
    }
  };

  const generateSeatingPlan = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post('/api/seating/generate', {
        examId: selectedExam,
        venue,
        date
      }, {
        headers: { 'x-auth-token': token }
      });

      setSeatingPlan(response.data.seatingPlan);
      alert('Seating plan generated successfully!');
    } catch (error) {
      console.error('Error generating seating plan:', error);
      alert('Error generating seating plan');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-6">Generate Seating Plan</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Form */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <form onSubmit={generateSeatingPlan}>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Exam
              </label>
              <select
                value={selectedExam}
                onChange={(e) => setSelectedExam(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose an exam</option>
                {exams.map(exam => (
                  <option key={exam._id} value={exam._id}>
                    {exam.name} - {exam.course} - {new Date(exam.date).toLocaleDateString()}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Venue Name
              </label>
              <input
                type="text"
                value={venue.name}
                onChange={(e) => setVenue({...venue, name: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="e.g., Main Hall"
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Capacity
              </label>
              <input
                type="number"
                value={venue.capacity}
                onChange={(e) => setVenue({...venue, capacity: parseInt(e.target.value)})}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Exam Date
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? 'Generating...' : 'Generate Seating Plan'}
            </button>
          </form>
        </div>

        {/* Seating Plan Preview */}
        <div className="bg-white p-6 rounded-lg shadow-md">
          <h2 className="text-xl font-semibold mb-4">Seating Plan Preview</h2>
          
          {seatingPlan ? (
            <div>
              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold">Plan Details</h3>
                <p><strong>Venue:</strong> {seatingPlan.venue.name}</p>
                <p><strong>Capacity:</strong> {seatingPlan.venue.capacity}</p>
                <p><strong>Date:</strong> {new Date(seatingPlan.date).toLocaleDateString()}</p>
              </div>

              <div className="mb-4">
                <h3 className="font-semibold mb-2">Paper Collection Order</h3>
                {seatingPlan.paperCollectionOrder.map((section, index) => (
                  <div key={index} className="mb-2 p-2 bg-yellow-50 rounded">
                    <strong>{section.section}:</strong> {section.desks.join(', ')}
                  </div>
                ))}
              </div>

              <div className="max-h-96 overflow-y-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead>
                    <tr>
                      <th className="px-4 py-2 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                        Desk
                      </th>
                      <th className="px-4 py-2 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                        Student
                      </th>
                      <th className="px-4 py-2 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase">
                        Section
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {seatingPlan.assignments.map((assignment, index) => (
                      <tr key={index} className="border-b">
                        <td className="px-4 py-2 font-mono">{assignment.deskNumber}</td>
                        <td className="px-4 py-2">
                          {assignment.student.name} ({assignment.student.studentId})
                        </td>
                        <td className="px-4 py-2">
                          Sem {assignment.student.semester} - {assignment.student.section}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-gray-500">No seating plan generated yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default SeatingPlan;