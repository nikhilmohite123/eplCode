const db = require('./config/db');

(async () => {
  try {
    const [rows] = await db.execute('SELECT DISTINCT S_COUNTRY, S_CODE FROM tbl_location_master');
    console.log('Unique Country and S_CODE:', rows);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
