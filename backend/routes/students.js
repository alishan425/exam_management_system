const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

// Get student's exams
router.get('/exams', auth, async (req, res) => {
  try {
    const db = req.db;
    
    db.all(
      `SELECT e.* FROM exams e 
       JOIN exam_enrollments ee ON e.id = ee.exam_id 
       WHERE ee.student_id = ? 
       ORDER BY e.date`,
      [req.user.userId],
      (err, exams) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json(exams);
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get student's admit cards
router.get('/admit-cards', auth, async (req, res) => {
  try {
    const db = req.db;
    
    db.all(
      `SELECT sa.desk_number, sa.qr_code, sp.venue_name, sp.date, 
              e.name as exam_name, e.time, e.course,
              s.name as student_name, s.student_id, s.semester, s.section
       FROM seat_assignments sa
       JOIN seating_plans sp ON sa.seating_plan_id = sp.id
       JOIN exams e ON sp.exam_id = e.id
       JOIN students s ON sa.student_id = s.id
       WHERE sa.student_id = ?`,
      [req.user.userId],
      (err, admitCards) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        
        const formattedAdmitCards = admitCards.map(card => ({
          exam: {
            name: card.exam_name,
            date: card.date,
            time: card.time,
            course: card.course
          },
          venue: {
            name: card.venue_name
          },
          deskNumber: card.desk_number,
          qrCode: card.qr_code,
          student: {
            name: card.student_name,
            studentId: card.student_id,
            semester: card.semester,
            section: card.section
          }
        }));
        
        res.json(formattedAdmitCards);
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;