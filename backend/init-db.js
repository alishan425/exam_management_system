const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('🚀 Starting database initialization...');

// Initialize database tables
db.serialize(() => {
  console.log('🗑️  Dropping existing tables...');
  
  // Drop existing tables if they exist (for clean setup)
  db.run('DROP TABLE IF EXISTS admins');
  db.run('DROP TABLE IF EXISTS students');
  db.run('DROP TABLE IF EXISTS rooms');
  db.run('DROP TABLE IF EXISTS sessions');
  db.run('DROP TABLE IF EXISTS date_sheets');
  db.run('DROP TABLE IF EXISTS invigilators');
  db.run('DROP TABLE IF EXISTS exam_schedules');
  db.run('DROP TABLE IF EXISTS exams');
  db.run('DROP TABLE IF EXISTS exam_enrollments');
  db.run('DROP TABLE IF EXISTS seating_plans');
  db.run('DROP TABLE IF EXISTS seat_assignments');
  db.run('DROP TABLE IF EXISTS paper_collection');
  db.run('DROP TABLE IF EXISTS attendance');

  console.log('📊 Creating tables...');

  // Admins table
  db.run(`CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    admin_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating admins:', err);
    else console.log('✅ admins table created');
  });

  // Students table
  db.run(`CREATE TABLE IF NOT EXISTS students (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_reg_no TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT,
    semester INTEGER NOT NULL,
    session TEXT NOT NULL,
    section TEXT NOT NULL,
    course TEXT,
    password TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating students:', err);
    else console.log('✅ students table created');
  });

  // Rooms table
  db.run(`CREATE TABLE IF NOT EXISTS rooms (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    room_name TEXT UNIQUE NOT NULL,
    number_of_rows INTEGER NOT NULL,
    seats_per_row INTEGER NOT NULL,
    total_capacity INTEGER NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating rooms:', err);
    else console.log('✅ rooms table created');
  });

  // Sessions table
  db.run(`CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_year TEXT UNIQUE NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating sessions:', err);
    else console.log('✅ sessions table created');
  });

  // Date Sheet table
  db.run(`CREATE TABLE IF NOT EXISTS date_sheets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    exam_name TEXT NOT NULL,
    exam_date DATE NOT NULL,
    exam_time TEXT NOT NULL,
    examiner_name TEXT NOT NULL,
    course_code TEXT,
    total_marks INTEGER,
    duration INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES sessions (id)
  )`, (err) => {
    if (err) console.error('Error creating date_sheets:', err);
    else console.log('✅ date_sheets table created');
  });

  // Invigilators table
  db.run(`CREATE TABLE IF NOT EXISTS invigilators (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invigilator_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    contact_no TEXT NOT NULL,
    password TEXT NOT NULL,
    is_active BOOLEAN DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating invigilators:', err);
    else console.log('✅ invigilators table created');
  });

  // Exam Schedule table
  db.run(`CREATE TABLE IF NOT EXISTS exam_schedules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date_sheet_id INTEGER NOT NULL,
    room_id INTEGER NOT NULL,
    invigilator_id INTEGER NOT NULL,
    assigned_students_count INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (date_sheet_id) REFERENCES date_sheets (id),
    FOREIGN KEY (room_id) REFERENCES rooms (id),
    FOREIGN KEY (invigilator_id) REFERENCES invigilators (id)
  )`, (err) => {
    if (err) console.error('Error creating exam_schedules:', err);
    else console.log('✅ exam_schedules table created');
  });

  // Exams table
  db.run(`CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    course TEXT NOT NULL,
    course_code TEXT NOT NULL,
    semester INTEGER NOT NULL,
    date DATE NOT NULL,
    time TEXT NOT NULL,
    duration INTEGER NOT NULL,
    total_marks INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`, (err) => {
    if (err) console.error('Error creating exams:', err);
    else console.log('✅ exams table created');
  });

  // Exam enrollments table
  db.run(`CREATE TABLE IF NOT EXISTS exam_enrollments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    enrolled_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_id) REFERENCES exams (id),
    FOREIGN KEY (student_id) REFERENCES students (id),
    UNIQUE(exam_id, student_id)
  )`, (err) => {
    if (err) console.error('Error creating exam_enrollments:', err);
    else console.log('✅ exam_enrollments table created');
  });

  // Seating plans table WITH invigilator_id
  db.run(`CREATE TABLE IF NOT EXISTS seating_plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plan_id TEXT UNIQUE NOT NULL,
    exam_id INTEGER NOT NULL,
    date DATE NOT NULL,
    venue_name TEXT NOT NULL,
    venue_capacity INTEGER NOT NULL,
    venue_location TEXT,
    invigilator_id INTEGER,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (exam_id) REFERENCES exams (id),
    FOREIGN KEY (invigilator_id) REFERENCES invigilators (id)
  )`, (err) => {
    if (err) console.error('Error creating seating_plans:', err);
    else console.log('✅ seating_plans table created');
  });

  // Seat assignments table
  db.run(`CREATE TABLE IF NOT EXISTS seat_assignments (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seating_plan_id INTEGER NOT NULL,
    student_id INTEGER NOT NULL,
    desk_number TEXT NOT NULL,
    qr_code TEXT NOT NULL,
    qr_data TEXT NOT NULL,
    FOREIGN KEY (seating_plan_id) REFERENCES seating_plans (id),
    FOREIGN KEY (student_id) REFERENCES students (id),
    UNIQUE(seating_plan_id, student_id),
    UNIQUE(seating_plan_id, desk_number)
  )`, (err) => {
    if (err) console.error('Error creating seat_assignments:', err);
    else console.log('✅ seat_assignments table created');
  });

  // Paper collection table
  db.run(`CREATE TABLE IF NOT EXISTS paper_collection (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seating_plan_id INTEGER NOT NULL,
    section TEXT NOT NULL,
    desk_numbers TEXT NOT NULL,
    FOREIGN KEY (seating_plan_id) REFERENCES seating_plans (id)
  )`, (err) => {
    if (err) console.error('Error creating paper_collection:', err);
    else console.log('✅ paper_collection table created');
  });

  // Attendance table
  db.run(`CREATE TABLE IF NOT EXISTS attendance (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    exam_id INTEGER NOT NULL,
    seating_plan_id INTEGER NOT NULL,
    marked_by INTEGER NOT NULL,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    status TEXT DEFAULT 'present',
    scanned_desk TEXT,
    assigned_desk TEXT,
    is_correct_seat BOOLEAN,
    FOREIGN KEY (student_id) REFERENCES students (id),
    FOREIGN KEY (exam_id) REFERENCES exams (id),
    FOREIGN KEY (seating_plan_id) REFERENCES seating_plans (id),
    FOREIGN KEY (marked_by) REFERENCES invigilators (id)
  )`, (err) => {
    if (err) console.error('Error creating attendance:', err);
    else console.log('✅ attendance table created');
  });

  console.log('👥 Inserting sample data...');

  // Create sample admin
  const hashedPassword = bcrypt.hashSync('admin123', 10);
  db.run(`INSERT OR IGNORE INTO admins (admin_id, name, email, password) 
          VALUES (?, ?, ?, ?)`, 
          ['ADMIN001', 'System Administrator', 'admin@university.com', hashedPassword],
          function(err) {
            if (err) console.error('Error inserting admin:', err);
            else console.log('✅ Admin created');
          });

  // Create sample sessions
  db.run(`INSERT OR IGNORE INTO sessions (session_year) VALUES ('2022')`, (err) => {
    if (err) console.error('Error inserting session 2022:', err);
  });
  db.run(`INSERT OR IGNORE INTO sessions (session_year) VALUES ('2023')`, (err) => {
    if (err) console.error('Error inserting session 2023:', err);
  });
  db.run(`INSERT OR IGNORE INTO sessions (session_year) VALUES ('2024')`, (err) => {
    if (err) console.error('Error inserting session 2024:', err);
  });
  db.run(`INSERT OR IGNORE INTO sessions (session_year) VALUES ('2025')`, (err) => {
    if (err) console.error('Error inserting session 2025:', err);
    else console.log('✅ Sessions created');
  });

  // Create sample student with password
  const studentPassword = bcrypt.hashSync('password123', 10);
  db.run(`INSERT OR IGNORE INTO students (student_reg_no, name, email, semester, session, section, course, password) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, 
          ['2022-CS-001', 'John Doe', 'john@student.com', 5, '2022', 'A', 'Computer Science', studentPassword],
          function(err) {
            if (err) console.error('Error inserting student:', err);
            else console.log('✅ Student created');
          });

  // Create sample invigilator
  const invigilatorPassword = bcrypt.hashSync('password123', 10);
  db.run(`INSERT OR IGNORE INTO invigilators (invigilator_id, name, email, contact_no, password) 
          VALUES (?, ?, ?, ?, ?)`, 
          ['INV001', 'Professor Smith', 'smith@invigilator.com', '1234567890', invigilatorPassword],
          function(err) {
            if (err) console.error('Error inserting invigilator:', err);
            else console.log('✅ Invigilator created');
          });

  // Create sample exam
  db.run(`INSERT OR IGNORE INTO exams (exam_id, name, course, course_code, semester, date, time, duration, total_marks) 
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, 
          ['EXAM001', 'Final Examination', 'Computer Science', 'CS-501', 5, '2024-12-15', '09:00 AM', 180, 100],
          function(err) {
            if (err) console.error('Error inserting exam:', err);
            else console.log('✅ Exam created');
          });

  // Create sample seating plan with invigilator assignment
  db.run(`INSERT OR IGNORE INTO seating_plans (plan_id, exam_id, date, venue_name, venue_capacity, venue_location, invigilator_id) 
          VALUES (?, ?, ?, ?, ?, ?, ?)`, 
          ['PLAN001', 1, '2024-12-15', 'Main Hall', 100, 'Building A', 1],
          function(err) {
            if (err) console.error('Error inserting seating plan:', err);
            else console.log('✅ Seating plan created with invigilator assignment');
          });
});

// Wait a bit for all operations to complete
setTimeout(() => {
  console.log('\n🎉 Database initialization completed!');
  console.log('📋 Sample credentials:');
  console.log('   👨‍💼 Admin: admin@university.com / admin123');
  console.log('   👨‍🎓 Student: john@student.com / password123');
  console.log('   👨‍🏫 Invigilator: smith@invigilator.com / password123');
  
  db.close((err) => {
    if (err) {
      console.error('❌ Error closing database:', err.message);
    } else {
      console.log('🔒 Database connection closed.');
    }
  });
}, 2000);