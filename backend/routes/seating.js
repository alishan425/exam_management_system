const express = require('express');
const router = express.Router();
const seatingController = require('../controllers/seatingController');
const auth = require('../middleware/auth');

router.post('/generate', auth, seatingController.generateSeatingPlan);
router.post('/verify', auth, seatingController.verifyStudent);
router.get('/plan/:examId/:date', auth, seatingController.getSeatingPlan);

module.exports = router;