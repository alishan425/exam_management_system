import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import axios from 'axios';

const ManageData = () => {
  const { type } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');

  const pageSize = 10;

  useEffect(() => {
    fetchData();
  }, [type, currentPage, searchTerm]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      let endpoint = '';
      let params = { page: currentPage, limit: pageSize };

      switch (type) {
        case 'students':
          endpoint = '/api/admin/students';
          if (searchTerm) params.session = searchTerm;
          break;
        case 'rooms':
          endpoint = '/api/admin/rooms';
          break;
        case 'invigilators':
          endpoint = '/api/admin/invigilators';
          break;
        case 'datesheets':
          endpoint = '/api/admin/datesheets';
          if (searchTerm) params.session = searchTerm;
          break;
        default:
          return;
      }

      const response = await axios.get(`http://localhost:5000${endpoint}`, {
        headers: { 'x-auth-token': token },
        params: params
      });

      if (response.data.data) {
        setData(response.data.data);
        setTotalPages(response.data.totalPages || 1);
      } else {
        setData(response.data[type] || response.data.dateSheets || response.data);
        setTotalPages(response.data.totalPages || 1);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      alert('Error fetching data: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    setFormData(item);
  };

  const handleCancelEdit = () => {
    setEditingItem(null);
    setFormData({});
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('token');
      let endpoint = '';

      switch (type) {
        case 'students':
          endpoint = `/api/admin/students/${editingItem.id}`;
          break;
        case 'rooms':
          endpoint = `/api/admin/rooms/${editingItem.id}`;
          break;
        case 'invigilators':
          endpoint = `/api/admin/invigilators/${editingItem.id}`;
          break;
        case 'datesheets':
          endpoint = `/api/admin/datesheets/${editingItem.id}`;
          break;
        default:
          return;
      }

      await axios.put(`http://localhost:5000${endpoint}`, formData, {
        headers: { 'x-auth-token': token }
      });

      alert('Item updated successfully!');
      setEditingItem(null);
      setFormData({});
      fetchData();
    } catch (error) {
      alert('Error updating item: ' + error.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) {
      return;
    }

    try {
      const token = localStorage.getItem('token');
      let endpoint = '';

      switch (type) {
        case 'students':
          endpoint = `/api/admin/students/${id}`;
          break;
        case 'rooms':
          endpoint = `/api/admin/rooms/${id}`;
          break;
        case 'invigilators':
          endpoint = `/api/admin/invigilators/${id}`;
          break;
        case 'datesheets':
          endpoint = `/api/admin/datesheets/${id}`;
          break;
        default:
          return;
      }

      await axios.delete(`http://localhost:5000${endpoint}`, {
        headers: { 'x-auth-token': token }
      });

      alert('Item deleted successfully!');
      fetchData();
    } catch (error) {
      alert('Error deleting item: ' + error.message);
    }
  };

  const handleCreate = async () => {
    try {
      const token = localStorage.getItem('token');
      let endpoint = '';

      switch (type) {
        case 'students':
          endpoint = '/api/admin/students';
          break;
        case 'rooms':
          endpoint = '/api/admin/rooms';
          break;
        case 'invigilators':
          endpoint = '/api/admin/invigilators';
          break;
        case 'datesheets':
          endpoint = '/api/admin/datesheets';
          break;
        default:
          return;
      }

      await axios.post(`http://localhost:5000${endpoint}`, formData, {
        headers: { 'x-auth-token': token }
      });

      alert('Item created successfully!');
      setFormData({});
      fetchData();
    } catch (error) {
      alert('Error creating item: ' + error.message);
    }
  };

  const getTitle = () => {
    switch (type) {
      case 'students': return 'Manage Students';
      case 'rooms': return 'Manage Rooms';
      case 'invigilators': return 'Manage Invigilators';
      case 'datesheets': return 'Manage Date Sheets';
      default: return 'Manage Data';
    }
  };

  const renderTableHeaders = () => {
    switch (type) {
      case 'students':
        return (
          <>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Reg No
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Name
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Semester
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Session
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Section
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </>
        );
      case 'rooms':
        return (
          <>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Room Name
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Rows
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Seats/Row
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Capacity
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </>
        );
      case 'invigilators':
        return (
          <>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              ID
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Name
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Email
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Contact
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </>
        );
      case 'datesheets':
        return (
          <>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Exam Name
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Date
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Time
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Examiner
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Session
            </th>
            <th className="px-6 py-3 bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              Actions
            </th>
          </>
        );
      default:
        return null;
    }
  };

  const renderTableRow = (item) => {
    switch (type) {
      case 'students':
        return (
          <tr key={item.id} className="border-b">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.student_reg_no || ''}
                  onChange={(e) => setFormData({...formData, student_reg_no: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.student_reg_no
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.name
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="number"
                  value={formData.semester || ''}
                  onChange={(e) => setFormData({...formData, semester: parseInt(e.target.value)})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.semester
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.session || ''}
                  onChange={(e) => setFormData({...formData, session: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.session
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.section || ''}
                  onChange={(e) => setFormData({...formData, section: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.section
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
              {editingItem?.id === item.id ? (
                <div className="space-x-2">
                  <button
                    onClick={handleSave}
                    className="text-green-600 hover:text-green-900"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-x-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              )}
            </td>
          </tr>
        );
      case 'rooms':
        return (
          <tr key={item.id} className="border-b">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.room_name || ''}
                  onChange={(e) => setFormData({...formData, room_name: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.room_name
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="number"
                  value={formData.number_of_rows || ''}
                  onChange={(e) => setFormData({...formData, number_of_rows: parseInt(e.target.value)})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.number_of_rows
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="number"
                  value={formData.seats_per_row || ''}
                  onChange={(e) => setFormData({...formData, seats_per_row: parseInt(e.target.value)})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.seats_per_row
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {item.total_capacity}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
              {editingItem?.id === item.id ? (
                <div className="space-x-2">
                  <button
                    onClick={handleSave}
                    className="text-green-600 hover:text-green-900"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-x-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              )}
            </td>
          </tr>
        );
      case 'invigilators':
        return (
          <tr key={item.id} className="border-b">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {item.invigilator_id}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.name || ''}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.name
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="email"
                  value={formData.email || ''}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.email
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.contact_no || ''}
                  onChange={(e) => setFormData({...formData, contact_no: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.contact_no
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
              {editingItem?.id === item.id ? (
                <div className="space-x-2">
                  <button
                    onClick={handleSave}
                    className="text-green-600 hover:text-green-900"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-x-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              )}
            </td>
          </tr>
        );
      case 'datesheets':
        return (
          <tr key={item.id} className="border-b">
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.exam_name || ''}
                  onChange={(e) => setFormData({...formData, exam_name: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.exam_name
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="date"
                  value={formData.exam_date || ''}
                  onChange={(e) => setFormData({...formData, exam_date: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.exam_date
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.exam_time || ''}
                  onChange={(e) => setFormData({...formData, exam_time: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.exam_time
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {editingItem?.id === item.id ? (
                <input
                  type="text"
                  value={formData.examiner_name || ''}
                  onChange={(e) => setFormData({...formData, examiner_name: e.target.value})}
                  className="border rounded px-2 py-1 w-full"
                />
              ) : (
                item.examiner_name
              )}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
              {item.session_year}
            </td>
            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
              {editingItem?.id === item.id ? (
                <div className="space-x-2">
                  <button
                    onClick={handleSave}
                    className="text-green-600 hover:text-green-900"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancelEdit}
                    className="text-gray-600 hover:text-gray-900"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="space-x-2">
                  <button
                    onClick={() => handleEdit(item)}
                    className="text-blue-600 hover:text-blue-900"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(item.id)}
                    className="text-red-600 hover:text-red-900"
                  >
                    Delete
                  </button>
                </div>
              )}
            </td>
          </tr>
        );
      default:
        return null;
    }
  };

  const renderCreateForm = () => {
    switch (type) {
      case 'students':
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h3 className="text-lg font-semibold mb-4">Add New Student</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Registration Number"
                value={formData.student_reg_no || ''}
                onChange={(e) => setFormData({...formData, student_reg_no: e.target.value})}
                className="border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Full Name"
                value={formData.name || ''}
                onChange={(e) => setFormData({...formData, name: e.target.value})}
                className="border rounded px-3 py-2"
              />
              <input
                type="email"
                placeholder="Email"
                value={formData.email || ''}
                onChange={(e) => setFormData({...formData, email: e.target.value})}
                className="border rounded px-3 py-2"
              />
              <input
                type="number"
                placeholder="Semester"
                value={formData.semester || ''}
                onChange={(e) => setFormData({...formData, semester: parseInt(e.target.value)})}
                className="border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Session (e.g., 2022)"
                value={formData.session || ''}
                onChange={(e) => setFormData({...formData, session: e.target.value})}
                className="border rounded px-3 py-2"
              />
              <input
                type="text"
                placeholder="Section (e.g., A)"
                value={formData.section || ''}
                onChange={(e) => setFormData({...formData, section: e.target.value})}
                className="border rounded px-3 py-2"
              />
            </div>
            <button
              onClick={handleCreate}
              className="mt-4 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
            >
              Add Student
            </button>
          </div>
        );
      // Similar forms for other types can be added here
      default:
        return (
          <div className="bg-yellow-50 p-4 rounded-lg mb-6">
            <p>Create functionality for {type} coming soon. Use CSV upload for now.</p>
          </div>
        );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link to="/admin" className="text-blue-600 hover:text-blue-800 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold text-gray-900">{getTitle()}</h1>
        </div>

        {/* Search and Filters */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex-1">
              {(type === 'students' || type === 'datesheets') && (
                <input
                  type="text"
                  placeholder={`Search by session...`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="border rounded px-3 py-2 w-full md:w-64"
                />
              )}
            </div>
            <div className="flex space-x-4">
              <button
                onClick={fetchData}
                className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Create Form */}
        {renderCreateForm()}

        {/* Data Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr>
                  {renderTableHeaders()}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {data.map(item => renderTableRow(item))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="bg-white px-4 py-3 border-t border-gray-200 sm:px-6">
              <div className="flex justify-between items-center">
                <button
                  onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                  disabled={currentPage === 1}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-700">
                  Page <span className="font-medium">{currentPage}</span> of <span className="font-medium">{totalPages}</span>
                </span>
                <button
                  onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                  disabled={currentPage === totalPages}
                  className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>

        {data.length === 0 && !loading && (
          <div className="text-center py-8">
            <p className="text-gray-500">No data found.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ManageData;