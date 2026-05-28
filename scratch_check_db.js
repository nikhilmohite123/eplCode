const db = require('./config/db');

(async () => {
  try {
    const [tables] = await db.execute('SHOW TABLES');
    console.log('Tables in database:', tables);
    process.exit(0);
  } catch (err) {
    console.error('Error listing tables:', err);
    process.exit(1);
  }
})();
