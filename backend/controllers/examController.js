exports.createExam = async (req, res) => {
  try {
    const { examId, name, course, courseCode, semester, date, time, duration, totalMarks, studentIds } = req.body;
    const db = req.db;

    // Check if exam already exists
    db.get('SELECT * FROM exams WHERE exam_id = ?', [examId], (err, existingExam) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (existingExam) {
        return res.status(400).json({ message: 'Exam ID already exists' });
      }

      // Create exam
      db.run(
        `INSERT INTO exams (exam_id, name, course, course_code, semester, date, time, duration, total_marks) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [examId, name, course, courseCode, semester, date, time, duration, totalMarks],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          const examId = this.lastID;

          // Enroll students if provided
          if (studentIds && studentIds.length > 0) {
            const enrollStmt = db.prepare(
              'INSERT INTO exam_enrollments (exam_id, student_id) VALUES (?, ?)'
            );

            studentIds.forEach(studentId => {
              enrollStmt.run([examId, studentId]);
            });
            enrollStmt.finalize();
          }

          res.status(201).json({ 
            message: 'Exam created successfully', 
            exam: { id: examId, exam_id: examId, name, course, semester, date } 
          });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getExams = async (req, res) => {
  try {
    const db = req.db;

    db.all(
      `SELECT e.*, COUNT(ee.student_id) as student_count 
       FROM exams e 
       LEFT JOIN exam_enrollments ee ON e.id = ee.exam_id 
       GROUP BY e.id 
       ORDER BY e.date`,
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
};

exports.enrollStudents = async (req, res) => {
  try {
    const { examId, studentIds } = req.body;
    const db = req.db;

    db.get('SELECT id FROM exams WHERE exam_id = ?', [examId], (err, exam) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!exam) {
        return res.status(404).json({ message: 'Exam not found' });
      }

      const enrollStmt = db.prepare(
        'INSERT OR IGNORE INTO exam_enrollments (exam_id, student_id) VALUES (?, ?)'
      );

      let enrolledCount = 0;
      studentIds.forEach(studentId => {
        enrollStmt.run([exam.id, studentId], function(err) {
          if (!err && this.changes > 0) {
            enrolledCount++;
          }
        });
      });
      
      enrollStmt.finalize((err) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        res.json({ 
          message: 'Students enrolled successfully', 
          enrolledCount: enrolledCount 
        });
      });
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.getExamsBySemester = async (req, res) => {
  try {
    const { semester } = req.params;
    const db = req.db;

    db.all(
      `SELECT e.*, COUNT(ee.student_id) as student_count 
       FROM exams e 
       LEFT JOIN exam_enrollments ee ON e.id = ee.exam_id 
       WHERE e.semester = ? 
       GROUP BY e.id 
       ORDER BY e.date`,
      [semester],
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
};