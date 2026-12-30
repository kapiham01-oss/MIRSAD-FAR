// Lightweight sanity check: run the Expo/Metro bundler for authoritative JSX validation.
const fs = require('fs');
for (const file of ['App.js','src/database/database.js']) {
  if (!fs.existsSync(file)) throw new Error(`Missing ${file}`);
  const source = fs.readFileSync(file,'utf8');
  if (!source.trim()) throw new Error(`Empty ${file}`);
  console.log(`${file}: present (${source.length} chars)`);
}
console.log('Install dependencies and run npx expo start to perform Metro compilation.');
