const db = require('./config/db');

(async () => {
  try {
    const [tables] = await db.execute("SHOW TABLES LIKE 'tbl_employee'");
    console.log('tbl_employee exists:', tables.length > 0);
    
    const [locTables] = await db.execute("SHOW TABLES LIKE 'tbl_location_master'");
    console.log('tbl_location_master exists:', locTables.length > 0);
    
    if (tables.length > 0) {
      const [desc] = await db.execute('DESCRIBE tbl_employee');
      console.log('tbl_employee fields:', desc);
    }
    if (locTables.length > 0) {
      const [desc] = await db.execute('DESCRIBE tbl_location_master');
      console.log('tbl_location_master fields:', desc);
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
