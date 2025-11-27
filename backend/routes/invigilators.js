const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');

router.get('/schedule', auth, async (req, res) => {
  try {
    const db = req.db;
    const invigilatorId = req.user.userId;
    
    console.log('Fetching schedule for invigilator ID:', invigilatorId);

    // First, let's check if the invigilator exists
    db.get('SELECT id, invigilator_id, name, email FROM invigilators WHERE id = ?', [invigilatorId], (err, invigilator) => {
      if (err) {
        console.error('Error checking invigilator:', err);
        return res.status(500).json({ message: 'Database error', error: err.message });
      }

      if (!invigilator) {
        console.log('Invigilator not found with ID:', invigilatorId);
        return res.status(404).json({ message: 'Invigilator not found' });
      }

      console.log('Invigilator found:', invigilator.name, 'ID:', invigilator.id);

      // Corrected query - using proper column names from your schema
      db.all(
        `SELECT 
           e.name as exam_name, 
           e.date, 
           e.time,
           sp.venue_name, 
           sp.venue_location,
           sp.id as seating_plan_id,
           e.id as exam_id,
           i.name as invigilator_name
         FROM seating_plans sp
         JOIN exams e ON sp.exam_id = e.id
         LEFT JOIN invigilators i ON sp.invigilator_id = i.id
         WHERE sp.invigilator_id = ?
         AND sp.date >= date('now')
         ORDER BY sp.date, e.time`,
        [invigilatorId],
        (err, schedule) => {
          if (err) {
            console.error('Database error in schedule query:', err);
            return res.status(500).json({ message: 'Database error', error: err.message });
          }
          
          console.log(`Found ${schedule.length} schedule items for invigilator ${invigilator.name}`);
          console.log('Schedule data:', schedule);
          
          res.json(schedule);
        }
      );
    });

  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Debug endpoint to check current assignments
router.get('/debug-assignments', auth, async (req, res) => {
  try {
    const db = req.db;
    const invigilatorId = req.user.userId;

    // Check current seating plan assignments for this invigilator
    db.all(
      `SELECT 
         sp.id as seating_plan_id,
         sp.venue_name,
         sp.date,
         sp.invigilator_id,
         e.name as exam_name,
         i.name as assigned_invigilator,
         i.id as invigilator_table_id
       FROM seating_plans sp
       JOIN exams e ON sp.exam_id = e.id
       LEFT JOIN invigilators i ON sp.invigilator_id = i.id
       WHERE sp.invigilator_id = ? OR sp.invigilator_id IS NULL
       ORDER BY sp.date`,
      [invigilatorId],
      (err, assignments) => {
        if (err) {
          console.error('Database error:', err);
          return res.status(500).json({ message: 'Database error', error: err.message });
        }
        
        res.json({
          invigilatorId,
          totalAssignments: assignments.length,
          assignments: assignments
        });
      }
    );
  } catch (error) {
    console.error('Server error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// API to manually assign invigilators to seating plans
router.post('/assign-to-seating-plans', auth, async (req, res) => {
  try {
    const db = req.db;
    const invigilatorId = req.user.userId;

    // Get unassigned seating plans
    db.all(
      `SELECT id, plan_id, exam_id, venue_name 
       FROM seating_plans 
       WHERE invigilator_id IS NULL 
       AND date >= date('now')
       LIMIT 5`,
      async (err, unassignedPlans) => {
        if (err) {
          return res.status(500).json({ message: 'Database error', error: err.message });
        }

        if (unassignedPlans.length === 0) {
          return res.json({ message: 'No unassigned seating plans found' });
        }

        let assignedCount = 0;
        
        // Assign this invigilator to the plans
        unassignedPlans.forEach((plan) => {
          db.run(
            'UPDATE seating_plans SET invigilator_id = ? WHERE id = ?',
            [invigilatorId, plan.id],
            function(err) {
              if (err) {
                console.error(`Error assigning invigilator to plan ${plan.id}:`, err);
              } else {
                assignedCount++;
                console.log(`Assigned invigilator ${invigilatorId} to seating plan ${plan.plan_id}`);
              }
            }
          );
        });

        // Small delay to ensure all updates are processed
        setTimeout(() => {
          res.json({
            message: `Successfully assigned you to ${assignedCount} seating plans`,
            assignedCount,
            plans: unassignedPlans
          });
        }, 100);
      }
    );
  } catch (error) {
    console.error('Error assigning invigilators:', error);
    res.status(500).json({ message: 'Error assigning invigilators', error: error.message });
  }
});

module.exports = router;