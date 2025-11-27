const QRCode = require('qrcode');
const path = require('path');
const fs = require('fs');

exports.generateSeatingPlan = async (req, res) => {
  try {
    const { examId, venue, date } = req.body;
    const db = req.db;

    // Get exam details
    db.get('SELECT * FROM exams WHERE id = ?', [examId], async (err, exam) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      if (!exam) {
        return res.status(404).json({ message: 'Exam not found' });
      }

      // Get enrolled students for this exam
      db.all(
        `SELECT s.* FROM students s 
         JOIN exam_enrollments ee ON s.id = ee.student_id 
         WHERE ee.exam_id = ?`,
        [examId],
        async (err, students) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          if (students.length === 0) {
            return res.status(400).json({ message: 'No students enrolled for this exam' });
          }

          // Group by semester and section
          const studentsBySection = {};
          students.forEach(student => {
            const key = `Sem${student.semester}-Sec${student.section}`;
            if (!studentsBySection[key]) {
              studentsBySection[key] = [];
            }
            studentsBySection[key].push(student);
          });

          // Shuffle students within each section
          for (const section in studentsBySection) {
            studentsBySection[section] = shuffleArray(studentsBySection[section]);
          }

          const desks = generateDesks(venue.capacity);
          
          if (students.length > venue.capacity) {
            return res.status(400).json({ 
              message: `Venue capacity (${venue.capacity}) is less than enrolled students (${students.length})` 
            });
          }

          const assignments = [];
          let deskIndex = 0;

          const sectionKeys = Object.keys(studentsBySection);
          let round = 0;

          while (deskIndex < desks.length && sectionKeys.length > 0) {
            for (let i = 0; i < sectionKeys.length; i++) {
              const section = sectionKeys[i];
              if (studentsBySection[section].length > 0 && deskIndex < desks.length) {
                const student = studentsBySection[section].shift();
                const desk = desks[deskIndex];
                
                const qrData = JSON.stringify({
                  studentId: student.student_id,
                  name: student.name,
                  semester: student.semester,
                  section: student.section,
                  examId: exam.exam_id,
                  examName: exam.name,
                  assignedDesk: desk,
                  date: date,
                  venue: venue.name
                });

                const qrCodeUrl = await generateQRCodeImage(qrData, student.student_id, exam.exam_id);

                assignments.push({
                  studentId: student.id,
                  deskNumber: desk,
                  qrCode: qrCodeUrl,
                  qrData: qrData
                });

                deskIndex++;
              }
            }

            // Remove empty sections
            for (let i = sectionKeys.length - 1; i >= 0; i--) {
              if (studentsBySection[sectionKeys[i]].length === 0) {
                sectionKeys.splice(i, 1);
              }
            }

            round++;
            if (round > 100) break;
          }

          // Generate paper collection order
          const paperCollectionOrder = generatePaperCollectionOrder(assignments, students);

          // Create seating plan
          const planId = `PLAN_${Date.now()}`;
          db.run(
            `INSERT INTO seating_plans (plan_id, exam_id, date, venue_name, venue_capacity, venue_location) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [planId, examId, date, venue.name, venue.capacity, venue.location],
            function(err) {
              if (err) {
                return res.status(500).json({ message: 'Database error', error: err.message });
              }

              const seatingPlanId = this.lastID;

              // Insert seat assignments
              const assignmentStmt = db.prepare(
                `INSERT INTO seat_assignments (seating_plan_id, student_id, desk_number, qr_code, qr_data) 
                 VALUES (?, ?, ?, ?, ?)`
              );

              assignments.forEach(assignment => {
                assignmentStmt.run([seatingPlanId, assignment.studentId, assignment.deskNumber, assignment.qrCode, assignment.qrData]);
              });
              assignmentStmt.finalize();

              // Insert paper collection order
              const collectionStmt = db.prepare(
                `INSERT INTO paper_collection (seating_plan_id, section, desk_numbers) 
                 VALUES (?, ?, ?)`
              );

              paperCollectionOrder.forEach(section => {
                collectionStmt.run([seatingPlanId, section.section, section.desks.join(', ')]);
              });
              collectionStmt.finalize();

              res.json({
                message: 'Seating plan generated successfully',
                seatingPlanId: seatingPlanId,
                paperCollectionOrder: paperCollectionOrder,
                summary: {
                  totalStudents: assignments.length,
                  sections: Object.keys(studentsBySection),
                  venue: venue.name,
                  capacity: venue.capacity
                }
              });
            }
          );
        }
      );
    });

  } catch (error) {
    console.error('Error generating seating plan:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Verify student seating
exports.verifyStudent = async (req, res) => {
  try {
    const { qrData, currentDesk, invigilatorId } = req.body;
    const db = req.db;

    const qrInfo = JSON.parse(qrData);
    const { studentId, assignedDesk, examId } = qrInfo;

    // Find current seating plan for this exam and date
    db.get(
      `SELECT sp.* FROM seating_plans sp 
       JOIN exams e ON sp.exam_id = e.id 
       WHERE e.exam_id = ? AND sp.date = ?`,
      [examId, new Date().toISOString().split('T')[0]],
      async (err, seatingPlan) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        if (!seatingPlan) {
          return res.status(404).json({ message: 'No seating plan found for today' });
        }

        // Find student assignment
        db.get(
          `SELECT sa.*, s.name, s.semester, s.section, s.student_id 
           FROM seat_assignments sa 
           JOIN students s ON sa.student_id = s.id 
           WHERE sa.seating_plan_id = ? AND s.student_id = ?`,
          [seatingPlan.id, studentId],
          async (err, assignment) => {
            if (err) {
              return res.status(500).json({ message: 'Database error', error: err.message });
            }

            if (!assignment) {
              return res.status(404).json({ message: 'Student not found in seating plan' });
            }

            const isCorrectSeat = assignment.desk_number === currentDesk;

            // Record attendance
            db.run(
              `INSERT INTO attendance (student_id, exam_id, seating_plan_id, marked_by, scanned_desk, assigned_desk, is_correct_seat) 
               VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [assignment.student_id, seatingPlan.exam_id, seatingPlan.id, invigilatorId, currentDesk, assignment.desk_number, isCorrectSeat],
              function(err) {
                if (err) {
                  return res.status(500).json({ message: 'Database error', error: err.message });
                }

                res.json({
                  verified: true,
                  isCorrectSeat: isCorrectSeat,
                  student: {
                    name: assignment.name,
                    studentId: assignment.student_id,
                    semester: assignment.semester,
                    section: assignment.section
                  },
                  assignedDesk: assignment.desk_number,
                  scannedDesk: currentDesk
                });
              }
            );
          }
        );
      }
    );

  } catch (error) {
    console.error('Error verifying student:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get seating plan
exports.getSeatingPlan = async (req, res) => {
  try {
    const { examId, date } = req.params;
    const db = req.db;

    db.get(
      `SELECT sp.*, e.name as exam_name, e.course 
       FROM seating_plans sp 
       JOIN exams e ON sp.exam_id = e.id 
       WHERE e.exam_id = ? AND sp.date = ?`,
      [examId, date],
      (err, seatingPlan) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        if (!seatingPlan) {
          return res.status(404).json({ message: 'Seating plan not found' });
        }

        // Get seat assignments with student details
        db.all(
          `SELECT sa.*, s.name, s.student_id, s.semester, s.section 
           FROM seat_assignments sa 
           JOIN students s ON sa.student_id = s.id 
           WHERE sa.seating_plan_id = ? 
           ORDER BY sa.desk_number`,
          [seatingPlan.id],
          (err, assignments) => {
            if (err) {
              return res.status(500).json({ message: 'Database error', error: err.message });
            }

            // Get paper collection order
            db.all(
              `SELECT section, desk_numbers FROM paper_collection 
               WHERE seating_plan_id = ?`,
              [seatingPlan.id],
              (err, paperCollection) => {
                if (err) {
                  return res.status(500).json({ message: 'Database error', error: err.message });
                }

                const paperCollectionOrder = paperCollection.map(pc => ({
                  section: pc.section,
                  desks: pc.desk_numbers.split(', ')
                }));

                res.json({
                  ...seatingPlan,
                  assignments: assignments,
                  paperCollectionOrder: paperCollectionOrder
                });
              }
            );
          }
        );
      }
    );

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Helper function to shuffle array
function shuffleArray(array) {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

// Helper function to generate desk numbers
function generateDesks(capacity) {
  const desks = [];
  const rows = Math.ceil(capacity / 10);
  for (let row = 0; row < rows; row++) {
    const rowLetter = String.fromCharCode(65 + row);
    for (let col = 1; col <= 10; col++) {
      if (desks.length < capacity) {
        desks.push(`${rowLetter}${col}`);
      }
    }
  }
  return desks;
}

// Helper function to generate QR code image
async function generateQRCodeImage(qrData, studentId, examId) {
  try {
    const dir = './uploads/qrcodes';
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    const filename = `qrcode_${studentId}_${examId}_${Date.now()}.png`;
    const filepath = path.join(dir, filename);

    await QRCode.toFile(filepath, qrData);
    
    return `/uploads/qrcodes/${filename}`;
  } catch (error) {
    throw new Error('Failed to generate QR code: ' + error.message);
  }
}

// Helper function to generate paper collection order
function generatePaperCollectionOrder(assignments, students) {
  const sectionOrder = {};
  
  // Create a map for quick student lookup
  const studentMap = {};
  students.forEach(student => {
    studentMap[student.id] = student;
  });
  
  assignments.forEach(assignment => {
    const student = studentMap[assignment.studentId];
    if (student) {
      const section = `Sem ${student.semester} - Section ${student.section}`;
      if (!sectionOrder[section]) {
        sectionOrder[section] = [];
      }
      sectionOrder[section].push(assignment.deskNumber);
    }
  });

  return Object.keys(sectionOrder).map(section => ({
    section: section,
    desks: sectionOrder[section].sort((a, b) => {
      // Sort desks logically: A1, A2, B1, B2, etc.
      const aRow = a.charCodeAt(0);
      const aCol = parseInt(a.slice(1));
      const bRow = b.charCodeAt(0);
      const bCol = parseInt(b.slice(1));
      
      if (aRow !== bRow) return aRow - bRow;
      return aCol - bCol;
    })
  }));
}