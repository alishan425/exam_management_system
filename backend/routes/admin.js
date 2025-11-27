const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const uploadController = require('../controllers/uploadController');
const auth = require('../middleware/auth');

// Admin authentication
router.post('/login', adminController.adminLogin);

// CSV Upload routes
router.post('/upload/students', auth, uploadController.upload.single('file'), adminController.uploadStudentsCSV);
router.post('/upload/rooms', auth, uploadController.upload.single('file'), adminController.uploadRoomsCSV);
router.post('/upload/datesheet', auth, uploadController.upload.single('file'), adminController.uploadDateSheetCSV);
router.post('/upload/invigilators', auth, uploadController.upload.single('file'), adminController.uploadInvigilatorsCSV);

// Dashboard data
router.get('/dashboard', auth, adminController.getDashboardData);

// CRUD operations - Students
router.get('/students', auth, adminController.getStudents);
router.post('/students', auth, adminController.createStudent);
router.put('/students/:id', auth, adminController.updateStudent);
router.delete('/students/:id', auth, adminController.deleteStudent);

// CRUD operations - Rooms
router.get('/rooms', auth, adminController.getRooms);
router.post('/rooms', auth, adminController.createRoom);
router.put('/rooms/:id', auth, adminController.updateRoom);
router.delete('/rooms/:id', auth, adminController.deleteRoom);

// CRUD operations - Invigilators
router.get('/invigilators', auth, adminController.getInvigilators);
router.post('/invigilators', auth, adminController.createInvigilator);
router.put('/invigilators/:id', auth, adminController.updateInvigilator);
router.delete('/invigilators/:id', auth, adminController.deleteInvigilator);

// CRUD operations - Date Sheets
router.get('/datesheets', auth, adminController.getDateSheets);
router.post('/datesheets', auth, adminController.createDateSheet);
router.put('/datesheets/:id', auth, adminController.updateDateSheet);
router.delete('/datesheets/:id', auth, adminController.deleteDateSheet);

// Sessions
router.get('/sessions', auth, adminController.getSessions);
router.post('/sessions', auth, adminController.createSession);

// Generate seating plans
router.post('/generate-seating', auth, adminController.generateSeatingPlan);

module.exports = router;