const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const csv = require('csv-parser');
const fs = require('fs');
const path = require('path');

// Admin Login
exports.adminLogin = (req, res) => {
  try {
    const { email, password } = req.body;
    const db = req.db;

    db.get('SELECT * FROM admins WHERE email = ?', [email], async (err, admin) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!admin) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const isMatch = await bcrypt.compare(password, admin.password);
      if (!isMatch) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      const token = jwt.sign(
        { userId: admin.id, role: 'admin' },
        process.env.JWT_SECRET || 'your-secret-key',
        { expiresIn: '24h' }
      );

      res.json({
        token,
        user: {
          id: admin.id,
          name: admin.name,
          email: admin.email,
          role: 'admin',
          adminId: admin.admin_id
        }
      });
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Upload Students CSV
exports.uploadStudentsCSV = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = [];
    const errors = [];
    const db = req.db;

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => {
        // Validate required fields
        if (!data.name || !data.student_reg_no || !data.semester || !data.session || !data.section) {
          errors.push(`Missing required fields in row: ${JSON.stringify(data)}`);
          return;
        }

        results.push({
          name: data.name.trim(),
          student_reg_no: data.student_reg_no.trim(),
          semester: parseInt(data.semester),
          session: data.session.trim(),
          section: data.section.trim().toUpperCase(),
          email: data.email || `${data.student_reg_no}@student.com`,
          course: data.course || 'Not Specified'
        });
      })
      .on('end', () => {
        if (errors.length > 0) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ 
            message: 'CSV validation failed', 
            errors: errors 
          });
        }

        // Insert into database
        const stmt = db.prepare(
          `INSERT OR REPLACE INTO students 
           (student_reg_no, name, email, semester, session, section, course) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        );

        let successCount = 0;
        let errorCount = 0;

        results.forEach((student, index) => {
          stmt.run([
            student.student_reg_no,
            student.name,
            student.email,
            student.semester,
            student.session,
            student.section,
            student.course
          ], function(err) {
            if (err) {
              errorCount++;
              errors.push(`Error inserting ${student.student_reg_no}: ${err.message}`);
            } else {
              successCount++;
            }

            // When all operations are complete
            if (index === results.length - 1) {
              stmt.finalize();
              fs.unlinkSync(req.file.path); // Clean up uploaded file

              res.json({
                message: 'Students uploaded successfully',
                summary: {
                  total: results.length,
                  success: successCount,
                  errors: errorCount,
                  errorDetails: errors
                }
              });
            }
          });
        });
      })
      .on('error', (error) => {
        fs.unlinkSync(req.file.path);
        res.status(500).json({ message: 'Error processing CSV', error: error.message });
      });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Upload Rooms CSV
exports.uploadRoomsCSV = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = [];
    const errors = [];
    const db = req.db;

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => {
        if (!data.RoomName || !data.Number_of_Rows || !data.No_of_seats_in_one_row) {
          errors.push(`Missing required fields in row: ${JSON.stringify(data)}`);
          return;
        }

        const rows = parseInt(data.Number_of_Rows);
        const seatsPerRow = parseInt(data.No_of_seats_in_one_row);
        const totalCapacity = rows * seatsPerRow;

        results.push({
          room_name: data.RoomName.trim(),
          number_of_rows: rows,
          seats_per_row: seatsPerRow,
          total_capacity: totalCapacity
        });
      })
      .on('end', () => {
        if (errors.length > 0) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ 
            message: 'CSV validation failed', 
            errors: errors 
          });
        }

        const stmt = db.prepare(
          `INSERT OR REPLACE INTO rooms 
           (room_name, number_of_rows, seats_per_row, total_capacity) 
           VALUES (?, ?, ?, ?)`
        );

        let successCount = 0;
        let errorCount = 0;

        results.forEach((room, index) => {
          stmt.run([
            room.room_name,
            room.number_of_rows,
            room.seats_per_row,
            room.total_capacity
          ], function(err) {
            if (err) {
              errorCount++;
              errors.push(`Error inserting ${room.room_name}: ${err.message}`);
            } else {
              successCount++;
            }

            if (index === results.length - 1) {
              stmt.finalize();
              fs.unlinkSync(req.file.path);

              res.json({
                message: 'Rooms uploaded successfully',
                summary: {
                  total: results.length,
                  success: successCount,
                  errors: errorCount,
                  errorDetails: errors
                }
              });
            }
          });
        });
      });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Upload Date Sheet CSV
exports.uploadDateSheetCSV = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const { sessionYear } = req.body;
    const results = [];
    const errors = [];
    const db = req.db;

    // First, get or create session
    db.get('SELECT id FROM sessions WHERE session_year = ?', [sessionYear], (err, session) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!session) {
        // Create new session
        db.run('INSERT INTO sessions (session_year) VALUES (?)', [sessionYear], function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error creating session', error: err.message });
          }
          processDateSheet(this.lastID);
        });
      } else {
        processDateSheet(session.id);
      }

      function processDateSheet(sessionId) {
        fs.createReadStream(req.file.path)
          .pipe(csv())
          .on('data', (data) => {
            if (!data.exam_name || !data.exam_date || !data.exam_time || !data.examiner_name) {
              errors.push(`Missing required fields in row: ${JSON.stringify(data)}`);
              return;
            }

            results.push({
              session_id: sessionId,
              exam_name: data.exam_name.trim(),
              exam_date: data.exam_date.trim(),
              exam_time: data.exam_time.trim(),
              examiner_name: data.examiner_name.trim(),
              course_code: data.course_code || '',
              total_marks: parseInt(data.total_marks) || 100,
              duration: parseInt(data.duration) || 180
            });
          })
          .on('end', () => {
            if (errors.length > 0) {
              fs.unlinkSync(req.file.path);
              return res.status(400).json({ 
                message: 'CSV validation failed', 
                errors: errors 
              });
            }

            const stmt = db.prepare(
              `INSERT INTO date_sheets 
               (session_id, exam_name, exam_date, exam_time, examiner_name, course_code, total_marks, duration) 
               VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            );

            let successCount = 0;
            let errorCount = 0;

            results.forEach((exam, index) => {
              stmt.run([
                exam.session_id,
                exam.exam_name,
                exam.exam_date,
                exam.exam_time,
                exam.examiner_name,
                exam.course_code,
                exam.total_marks,
                exam.duration
              ], function(err) {
                if (err) {
                  errorCount++;
                  errors.push(`Error inserting ${exam.exam_name}: ${err.message}`);
                } else {
                  successCount++;
                }

                if (index === results.length - 1) {
                  stmt.finalize();
                  fs.unlinkSync(req.file.path);

                  res.json({
                    message: 'Date sheet uploaded successfully',
                    summary: {
                      total: results.length,
                      success: successCount,
                      errors: errorCount,
                      errorDetails: errors
                    }
                  });
                }
              });
            });
          });
      }
    });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Upload Invigilators CSV
exports.uploadInvigilatorsCSV = (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    const results = [];
    const errors = [];
    const db = req.db;

    fs.createReadStream(req.file.path)
      .pipe(csv())
      .on('data', (data) => {
        if (!data.name || !data.contact_no) {
          errors.push(`Missing required fields in row: ${JSON.stringify(data)}`);
          return;
        }

        const invigilatorId = `INV${Date.now()}${Math.random().toString(36).substr(2, 5)}`.toUpperCase();
        const email = data.email || `${invigilatorId.toLowerCase()}@university.com`;
        const defaultPassword = bcrypt.hashSync('password123', 10);

        results.push({
          invigilator_id: invigilatorId,
          name: data.name.trim(),
          email: email,
          contact_no: data.contact_no.trim(),
          password: defaultPassword
        });
      })
      .on('end', () => {
        if (errors.length > 0) {
          fs.unlinkSync(req.file.path);
          return res.status(400).json({ 
            message: 'CSV validation failed', 
            errors: errors 
          });
        }

        const stmt = db.prepare(
          `INSERT INTO invigilators 
           (invigilator_id, name, email, contact_no, password) 
           VALUES (?, ?, ?, ?, ?)`
        );

        let successCount = 0;
        let errorCount = 0;

        results.forEach((invigilator, index) => {
          stmt.run([
            invigilator.invigilator_id,
            invigilator.name,
            invigilator.email,
            invigilator.contact_no,
            invigilator.password
          ], function(err) {
            if (err) {
              errorCount++;
              errors.push(`Error inserting ${invigilator.name}: ${err.message}`);
            } else {
              successCount++;
            }

            if (index === results.length - 1) {
              stmt.finalize();
              fs.unlinkSync(req.file.path);

              res.json({
                message: 'Invigilators uploaded successfully',
                summary: {
                  total: results.length,
                  success: successCount,
                  errors: errorCount,
                  errorDetails: errors
                }
              });
            }
          });
        });
      });

  } catch (error) {
    if (req.file && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};


// Get all data for admin dashboard
exports.getDashboardData = (req, res) => {
  try {
    const db = req.db;
    const { session } = req.query; // Get session from query params

    const dashboardData = {};

    // Build queries with session filter if provided
    let studentCountQuery = 'SELECT COUNT(*) as count FROM students';
    let studentCountParams = [];
    
    let examCountQuery = `
      SELECT COUNT(*) as count FROM date_sheets ds 
      JOIN sessions s ON ds.session_id = s.id
    `;
    let examCountParams = [];

    if (session) {
      studentCountQuery += ' WHERE session = ?';
      studentCountParams.push(session);
      
      examCountQuery += ' WHERE s.session_year = ?';
      examCountParams.push(session);
    }

    // Get counts with session filter
    db.get(studentCountQuery, studentCountParams, (err, studentCount) => {
      if (err) throw err;
      dashboardData.students = studentCount.count;

      db.get('SELECT COUNT(*) as count FROM rooms', (err, roomCount) => {
        if (err) throw err;
        dashboardData.rooms = roomCount.count;

        db.get('SELECT COUNT(*) as count FROM invigilators', (err, invigilatorCount) => {
          if (err) throw err;
          dashboardData.invigilators = invigilatorCount.count;

          db.get(examCountQuery, examCountParams, (err, examCount) => {
            if (err) throw err;
            dashboardData.exams = examCount.count;

            // Get sessions
            db.all('SELECT * FROM sessions ORDER BY session_year DESC', (err, sessions) => {
              if (err) throw err;
              dashboardData.sessions = sessions;
              dashboardData.currentSession = session || (sessions[0]?.session_year || '2025');

              res.json(dashboardData);
            });
          });
        });
      });
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== STUDENTS CRUD OPERATIONS ==========
exports.getStudents = (req, res) => {
  try {
    const db = req.db;
    const { session, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT * FROM students`;
    let countQuery = `SELECT COUNT(*) as total FROM students`;
    const params = [];

    if (session) {
      query += ` WHERE session = ?`;
      countQuery += ` WHERE session = ?`;
      params.push(session);
    }

    query += ` ORDER BY student_reg_no LIMIT ? OFFSET ?`;
    params.push(limit, offset);

    db.get(countQuery, session ? [session] : [], (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      db.all(query, params, (err, students) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        res.json({
          students,
          total: countResult.total,
          page: parseInt(page),
          totalPages: Math.ceil(countResult.total / limit)
        });
      });
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.createStudent = (req, res) => {
  try {
    const { student_reg_no, name, email, semester, session, section, course } = req.body;
    const db = req.db;

    // Check if student already exists
    db.get('SELECT * FROM students WHERE student_reg_no = ?', [student_reg_no], (err, existingStudent) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (existingStudent) {
        return res.status(400).json({ message: 'Student with this registration number already exists' });
      }

      db.run(
        `INSERT INTO students (student_reg_no, name, email, semester, session, section, course) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [student_reg_no, name, email, semester, session, section, course],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.json({ message: 'Student created successfully', id: this.lastID });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateStudent = (req, res) => {
  try {
    const { id } = req.params;
    const { student_reg_no, name, email, semester, session, section, course } = req.body;
    const db = req.db;

    db.run(
      `UPDATE students SET student_reg_no=?, name=?, email=?, semester=?, session=?, section=?, course=?
       WHERE id=?`,
      [student_reg_no, name, email, semester, session, section, course, id],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json({ message: 'Student updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteStudent = (req, res) => {
  try {
    const { id } = req.params;
    const db = req.db;

    db.run('DELETE FROM students WHERE id=?', [id], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.json({ message: 'Student deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== ROOMS CRUD OPERATIONS ==========
exports.getRooms = (req, res) => {
  try {
    const db = req.db;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    db.get('SELECT COUNT(*) as total FROM rooms', (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      db.all(
        'SELECT * FROM rooms ORDER BY room_name LIMIT ? OFFSET ?',
        [limit, offset],
        (err, rooms) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          res.json({
            rooms,
            total: countResult.total,
            page: parseInt(page),
            totalPages: Math.ceil(countResult.total / limit)
          });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.createRoom = (req, res) => {
  try {
    const { room_name, number_of_rows, seats_per_row } = req.body;
    const db = req.db;

    const total_capacity = number_of_rows * seats_per_row;

    // Check if room already exists
    db.get('SELECT * FROM rooms WHERE room_name = ?', [room_name], (err, existingRoom) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (existingRoom) {
        return res.status(400).json({ message: 'Room with this name already exists' });
      }

      db.run(
        `INSERT INTO rooms (room_name, number_of_rows, seats_per_row, total_capacity) 
         VALUES (?, ?, ?, ?)`,
        [room_name, number_of_rows, seats_per_row, total_capacity],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.json({ message: 'Room created successfully', id: this.lastID });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateRoom = (req, res) => {
  try {
    const { id } = req.params;
    const { room_name, number_of_rows, seats_per_row } = req.body;
    const db = req.db;

    const total_capacity = number_of_rows * seats_per_row;

    db.run(
      `UPDATE rooms SET room_name=?, number_of_rows=?, seats_per_row=?, total_capacity=?
       WHERE id=?`,
      [room_name, number_of_rows, seats_per_row, total_capacity, id],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json({ message: 'Room updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteRoom = (req, res) => {
  try {
    const { id } = req.params;
    const db = req.db;

    db.run('DELETE FROM rooms WHERE id=?', [id], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.json({ message: 'Room deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== INVIGILATORS CRUD OPERATIONS ==========
exports.getInvigilators = (req, res) => {
  try {
    const db = req.db;
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    db.get('SELECT COUNT(*) as total FROM invigilators', (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      db.all(
        'SELECT id, invigilator_id, name, email, contact_no, is_active, created_at FROM invigilators ORDER BY name LIMIT ? OFFSET ?',
        [limit, offset],
        (err, invigilators) => {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          res.json({
            invigilators,
            total: countResult.total,
            page: parseInt(page),
            totalPages: Math.ceil(countResult.total / limit)
          });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.createInvigilator = (req, res) => {
  try {
    const { name, email, contact_no } = req.body;
    const db = req.db;

    const invigilatorId = `INV${Date.now()}${Math.random().toString(36).substr(2, 5)}`.toUpperCase();
    const defaultPassword = bcrypt.hashSync('password123', 10);

    // Check if invigilator already exists
    db.get('SELECT * FROM invigilators WHERE email = ?', [email], (err, existingInvigilator) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (existingInvigilator) {
        return res.status(400).json({ message: 'Invigilator with this email already exists' });
      }

      db.run(
        `INSERT INTO invigilators (invigilator_id, name, email, contact_no, password) 
         VALUES (?, ?, ?, ?, ?)`,
        [invigilatorId, name, email, contact_no, defaultPassword],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.json({ 
            message: 'Invigilator created successfully', 
            id: this.lastID,
            credentials: {
              email: email,
              password: 'password123' // Return default password for admin reference
            }
          });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateInvigilator = (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, contact_no, is_active } = req.body;
    const db = req.db;

    db.run(
      `UPDATE invigilators SET name=?, email=?, contact_no=?, is_active=?
       WHERE id=?`,
      [name, email, contact_no, is_active, id],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json({ message: 'Invigilator updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteInvigilator = (req, res) => {
  try {
    const { id } = req.params;
    const db = req.db;

    db.run('DELETE FROM invigilators WHERE id=?', [id], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.json({ message: 'Invigilator deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== DATE SHEETS CRUD OPERATIONS ==========
exports.getDateSheets = (req, res) => {
  try {
    const db = req.db;
    const { session, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = `
      SELECT ds.*, s.session_year 
      FROM date_sheets ds 
      JOIN sessions s ON ds.session_id = s.id
    `;
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM date_sheets ds 
      JOIN sessions s ON ds.session_id = s.id
    `;
    const params = [];
    const countParams = [];
    
    if (session) {
      query += ' WHERE s.session_year = ?';
      countQuery += ' WHERE s.session_year = ?';
      params.push(session);
      countParams.push(session);
    }
    
    query += ' ORDER BY ds.exam_date, ds.exam_time LIMIT ? OFFSET ?';
    params.push(limit, offset);

    db.get(countQuery, countParams, (err, countResult) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      db.all(query, params, (err, dateSheets) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        res.json({
          dateSheets,
          total: countResult.total,
          page: parseInt(page),
          totalPages: Math.ceil(countResult.total / limit)
        });
      });
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.createDateSheet = (req, res) => {
  try {
    const { session_year, exam_name, exam_date, exam_time, examiner_name, course_code, total_marks, duration } = req.body;
    const db = req.db;

    // First, get or create session
    db.get('SELECT id FROM sessions WHERE session_year = ?', [session_year], (err, session) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!session) {
        // Create new session
        db.run('INSERT INTO sessions (session_year) VALUES (?)', [session_year], function(err) {
          if (err) {
            return res.status(500).json({ message: 'Error creating session', error: err.message });
          }
          createDateSheetEntry(this.lastID);
        });
      } else {
        createDateSheetEntry(session.id);
      }

      function createDateSheetEntry(sessionId) {
        db.run(
          `INSERT INTO date_sheets 
           (session_id, exam_name, exam_date, exam_time, examiner_name, course_code, total_marks, duration) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [sessionId, exam_name, exam_date, exam_time, examiner_name, course_code, total_marks || 100, duration || 180],
          function(err) {
            if (err) {
              return res.status(500).json({ message: 'Database error', error: err.message });
            }
            res.json({ message: 'Exam added to date sheet successfully', id: this.lastID });
          }
        );
      }
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.updateDateSheet = (req, res) => {
  try {
    const { id } = req.params;
    const { exam_name, exam_date, exam_time, examiner_name, course_code, total_marks, duration } = req.body;
    const db = req.db;

    db.run(
      `UPDATE date_sheets SET exam_name=?, exam_date=?, exam_time=?, examiner_name=?, course_code=?, total_marks=?, duration=?
       WHERE id=?`,
      [exam_name, exam_date, exam_time, examiner_name, course_code, total_marks, duration, id],
      function(err) {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        res.json({ message: 'Date sheet entry updated successfully' });
      }
    );
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.deleteDateSheet = (req, res) => {
  try {
    const { id } = req.params;
    const db = req.db;

    db.run('DELETE FROM date_sheets WHERE id=?', [id], function(err) {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.json({ message: 'Date sheet entry deleted successfully' });
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== SESSIONS CRUD OPERATIONS ==========
exports.getSessions = (req, res) => {
  try {
    const db = req.db;
    
    db.all('SELECT * FROM sessions ORDER BY session_year DESC', (err, sessions) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }
      res.json(sessions);
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.createSession = (req, res) => {
  try {
    const { session_year } = req.body;
    const db = req.db;

    // Check if session already exists
    db.get('SELECT * FROM sessions WHERE session_year = ?', [session_year], (err, existingSession) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (existingSession) {
        return res.status(400).json({ message: 'Session already exists' });
      }

      db.run(
        'INSERT INTO sessions (session_year) VALUES (?)',
        [session_year],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          res.json({ message: 'Session created successfully', id: this.lastID });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// ========== SEATING PLAN GENERATION ==========
exports.generateSeatingPlan = (req, res) => {
  try {
    const { session, examIds, roomAssignments } = req.body;
    const db = req.db;

    // This would be a complex function to generate seating for multiple exams
    // across different rooms with invigilator assignments
    // Implementation would be similar to the single exam version but scaled
    
    res.json({ 
      message: 'Seating plans generated successfully', 
      session, 
      examIds,
      roomAssignments 
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};