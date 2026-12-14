// GitHub Pages serve o site em /<nome-do-repo>/ (exceto repos "<user>.github.io")
const fs = require('fs');
const repo = process.env.REPO_NAME || '';
const app = JSON.parse(fs.readFileSync('app.json', 'utf8'));
app.expo.experiments = repo && !repo.endsWith('.github.io') ? { baseUrl: '/' + repo } : {};
fs.writeFileSync('app.json', JSON.stringify(app, null, 2));
console.log('baseUrl =', app.expo.experiments.baseUrl || '/');
