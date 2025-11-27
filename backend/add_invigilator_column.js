const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('🔧 Adding invigilator_id column to seating_plans table...');

// Add invigilator_id column to seating_plans table
db.run(`ALTER TABLE seating_plans ADD COLUMN invigilator_id INTEGER`, function(err) {
  if (err) {
    console.log('❌ Error adding column:', err.message);
    
    // If column already exists, just continue
    if (err.message.includes('duplicate column name')) {
      console.log('✅ Column already exists, continuing...');
    } else {
      console.log('❌ Failed to add column');
      db.close();
      return;
    }
  } else {
    console.log('✅ Successfully added invigilator_id column to seating_plans table');
  }

  // Now assign some invigilators to existing seating plans
  console.log('🔧 Assigning invigilators to seating plans...');
  
  db.all('SELECT id FROM invigilators LIMIT 1', (err, invigilators) => {
    if (err) {
      console.log('❌ Error fetching invigilators:', err.message);
      db.close();
      return;
    }

    if (invigilators.length > 0) {
      const invigilatorId = invigilators[0].id;
      
      db.run(
        'UPDATE seating_plans SET invigilator_id = ? WHERE invigilator_id IS NULL LIMIT 5',
        [invigilatorId],
        function(err) {
          if (err) {
            console.log('❌ Error assigning invigilators:', err.message);
          } else {
            console.log(`✅ Successfully assigned invigilator to ${this.changes} seating plans`);
          }
          
          // Check the results
          db.all(
            `SELECT sp.id, sp.plan_id, e.name as exam_name, sp.invigilator_id, i.name as invigilator_name
             FROM seating_plans sp
             LEFT JOIN exams e ON sp.exam_id = e.id
             LEFT JOIN invigilators i ON sp.invigilator_id = i.id
             LIMIT 5`,
            (err, results) => {
              if (err) {
                console.log('❌ Error checking results:', err.message);
              } else {
                console.log('📊 Current seating plans with invigilator assignments:');
                results.forEach(row => {
                  console.log(`   - ${row.plan_id}: ${row.exam_name} -> ${row.invigilator_name || 'No invigilator'}`);
                });
              }
              
              db.close((closeErr) => {
                if (closeErr) {
                  console.log('❌ Error closing database:', closeErr.message);
                } else {
                  console.log('🔒 Database connection closed.');
                  console.log('🎉 Migration completed successfully!');
                }
              });
            }
          );
        }
      );
    } else {
      console.log('⚠️ No invigilators found in database');
      db.close();
    }
  });
});