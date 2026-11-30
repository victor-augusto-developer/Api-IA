import initSqlJs from "sql.js";
import fs from "node:fs";
import path from "node:path";

const databaseDir = path.resolve("database");
const databasePath = path.join(databaseDir, "usage.db");
const temporaryPath = `${databasePath}.tmp`;

fs.mkdirSync(databaseDir, { recursive: true });

const SQL = await initSqlJs();
const sqlite = fs.existsSync(databasePath)
  ? new SQL.Database(fs.readFileSync(databasePath))
  : new SQL.Database();

function save() {
  const bytes = sqlite.export();
  fs.writeFileSync(temporaryPath, Buffer.from(bytes));
  fs.renameSync(temporaryPath, databasePath);
}

const database = {
  exec(sql) {
    sqlite.run(sql);
    save();
  },

  run(sql, params = []) {
    const statement = sqlite.prepare(sql);
    try {
      statement.bind(params);
      statement.step();
      const changes = sqlite.getRowsModified();
      save();
      return { changes };
    } finally {
      statement.free();
    }
  },

  all(sql, params = []) {
    const statement = sqlite.prepare(sql);
    try {
      statement.bind(params);
      const rows = [];
      while (statement.step()) rows.push(statement.getAsObject());
      return rows;
    } finally {
      statement.free();
    }
  }
};

export default database;