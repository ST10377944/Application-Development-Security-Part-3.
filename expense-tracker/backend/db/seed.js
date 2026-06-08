// db/seed.js
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const { getDb, sqlRun, sqlGet } = require('./database');

async function seed() {
  await getDb();

  const adminHash = await bcrypt.hash('Admin@123!', 12);
  const userHash  = await bcrypt.hash('User@123!', 12);

  try { sqlRun(`INSERT OR IGNORE INTO users (username,email,password_hash,role,avatar_color) VALUES (?,?,?,?,?)`,
    ['admin','admin@expensetracker.local', adminHash,'admin','#ef4444']); } catch {}
  try { sqlRun(`INSERT OR IGNORE INTO users (username,email,password_hash,role,avatar_color) VALUES (?,?,?,?,?)`,
    ['johndoe','john@expensetracker.local', userHash,'user','#6366f1']); } catch {}

  const john = sqlGet('SELECT id FROM users WHERE username = ?', ['johndoe']);
  if (!john) { console.log('Seed done (no johndoe)'); return; }
  const johnId = john.id;

  const today = new Date();
  const month = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}`;

  try { sqlRun(`INSERT OR IGNORE INTO budgets(user_id,month,total_limit) VALUES(?,?,?)`, [johnId, month, 5000]); } catch {}

  const categories = ['Food','Transport','Entertainment','Shopping','Health','Utilities'];
  const limits     = [1200, 600, 500, 800, 400, 300];
  categories.forEach((cat,i) => {
    try { sqlRun(`INSERT OR IGNORE INTO category_budgets(user_id,month,category,limit_amount) VALUES(?,?,?,?)`, [johnId,month,cat,limits[i]]); } catch {}
  });

  const sampleDescs = {
    Food:['Grocery run','Lunch out','Coffee','Dinner','Snacks'],
    Transport:['Uber','Petrol','Taxi','Bus fare','Parking'],
    Entertainment:['Netflix','Cinema','Gaming','Concert ticket','Books'],
    Shopping:['Clothing','Electronics','Shoes','Accessories','Home goods'],
    Health:['Gym','Pharmacy','Doctor visit','Supplements','Eye check'],
    Utilities:['Electricity','Water','Internet','Phone','Insurance']
  };

  for (let d = 0; d < 30; d++) {
    const date = new Date(today);
    date.setDate(today.getDate() - d);
    const dateStr = date.toISOString().split('T')[0];
    const numExp = Math.floor(Math.random()*3)+1;
    for (let e = 0; e < numExp; e++) {
      const cat = categories[Math.floor(Math.random()*categories.length)];
      const descs = sampleDescs[cat];
      const desc  = descs[Math.floor(Math.random()*descs.length)];
      const amount = +(Math.random()*200+10).toFixed(2);
      sqlRun(`INSERT INTO expenses(user_id,amount,category,description,date) VALUES(?,?,?,?,?)`,
        [johnId, amount, cat, desc, dateStr]);
    }
  }

  try { sqlRun(`INSERT OR IGNORE INTO spending_alerts(user_id,category,threshold_pct) VALUES(?,NULL,80)`, [johnId]); } catch {}
  try { sqlRun(`INSERT OR IGNORE INTO spending_alerts(user_id,category,threshold_pct) VALUES(?,?,80)`, [johnId,'Food']); } catch {}

  console.log('✅ Database seeded!');
  console.log('   admin   / Admin@123!  (admin)');
  console.log('   johndoe / User@123!   (user)');
}

seed().catch(console.error);
