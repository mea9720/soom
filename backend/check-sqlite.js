const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('soom.db');

db.all("SELECT name FROM sqlite_master WHERE type='table';", [], (err, tables) => {
  if (err) {
    console.error(err);
    return;
  }
  console.log('--- SQLite Tables ---');
  console.log(tables);

  tables.forEach(table => {
    db.all(`SELECT * FROM ${table.name} LIMIT 10;`, [], (err, rows) => {
      if (err) {
        console.error(err);
        return;
      }
      console.log(`\n--- Rows in ${table.name} ---`);
      console.table(rows);
    });
  });
});
