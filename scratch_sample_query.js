const db = require('./config/db');

(async () => {
  try {
    const [empRows] = await db.execute('SELECT * FROM tbl_employee LIMIT 5');
    console.log('Sample employees:', empRows);
    
    const [locRows] = await db.execute('SELECT * FROM tbl_location_master LIMIT 5');
    console.log('Sample locations:', locRows);
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
