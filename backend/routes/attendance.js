const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const db = req.db;
    
    db.all(
      `SELECT a.*, s.name as student_name, s.student_id, 
              e.name as exam_name, i.name as invigilator_name
       FROM attendance a
       JOIN students s ON a.student_id = s.id
       JOIN exams e ON a.exam_id = e.id
       JOIN invigilators i ON a.marked_by = i.id
       ORDER BY a.timestamp DESC`,
      (err, attendance) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json(attendance);
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;