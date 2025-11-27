const express = require('express');
const router = express.Router();
const examController = require('../controllers/examController');
const auth = require('../middleware/auth');

router.post('/create', auth, examController.createExam);
router.get('/', auth, examController.getExams);
router.post('/enroll', auth, examController.enrollStudents);
router.get('/semester/:semester', auth, examController.getExamsBySemester);

module.exports = router;