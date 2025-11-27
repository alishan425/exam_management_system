const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

exports.registerStudent = async (req, res) => {
  try {
    const { studentId, name, email, semester, section, course, password } = req.body;
    const db = req.db;

    // Check if student exists
    db.get('SELECT * FROM students WHERE email = ? OR student_id = ?', [email, studentId], async (err, row) => {
      if (err) {
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (row) {
        return res.status(400).json({ message: 'Student already exists' });
      }

      // Hash password
      const hashedPassword = await bcrypt.hash(password, 10);

      // Create student
      db.run(
        `INSERT INTO students (student_id, name, email, semester, section, course, password) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [studentId, name, email, semester, section, course, hashedPassword],
        function(err) {
          if (err) {
            return res.status(500).json({ message: 'Database error', error: err.message });
          }

          // Create token
          const token = jwt.sign(
            { userId: this.lastID, role: 'student' },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '24h' }
          );

          res.status(201).json({
            token,
            user: {
              id: this.lastID,
              studentId,
              name,
              email,
              semester,
              section
            }
          });
        }
      );
    });

  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

exports.login = (req, res) => {
  try {
    const { email, password, role } = req.body;
    const db = req.db;

    // Input validation
    if (!email || !password || !role) {
      return res.status(400).json({ message: 'Email, password and role are required' });
    }

    const table = role === 'student' ? 'students' : 'invigilators';
    
    db.get(`SELECT * FROM ${table} WHERE email = ?`, [email], async (err, user) => {
      if (err) {
        console.error('Database error:', err);
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!user) {
        return res.status(400).json({ message: 'Invalid credentials' });
      }

      // Check if password exists
      if (!user.password) {
        console.error('User password is missing');
        return res.status(500).json({ message: 'User data corrupted - no password' });
      }

      try {
        // Check password with proper error handling
        const isMatch = await bcrypt.compare(String(password), String(user.password));
        if (!isMatch) {
          return res.status(400).json({ message: 'Invalid credentials' });
        }

        // Create token payload - use user.id for both students and invigilators
        const tokenPayload = {
          userId: user.id,
          role: role
        };

        // Add specific IDs based on role
        if (role === 'student') {
          tokenPayload.studentId = user.student_id;
        } else if (role === 'invigilator') {
          tokenPayload.invigilatorId = user.id; // Use id for invigilators too
        }

        const token = jwt.sign(
          tokenPayload,
          process.env.JWT_SECRET || 'your-secret-key',
          { expiresIn: '24h' }
        );

        // Prepare user response
        const userResponse = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: role
        };

        // Add role-specific fields
        if (role === 'student') {
          userResponse.studentId = user.student_id;
          userResponse.semester = user.semester;
          userResponse.section = user.section;
        } else if (role === 'invigilator') {
          userResponse.invigilatorId = user.id; // Use id since invigilators table likely uses 'id' as PK
        }

        res.json({
          token,
          user: userResponse
        });

      } catch (bcryptError) {
        console.error('Bcrypt comparison error:', bcryptError);
        return res.status(500).json({ message: 'Authentication error' });
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};