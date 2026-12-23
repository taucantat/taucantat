import fs from 'node:fs';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN, skipping.'); process.exit(0); }
const { username } = JSON.parse(fs.readFileSync('profile/config.json'));
const query = `query($u:String!){user(login:$u){
 contributionsCollection{totalCommitContributions contributionCalendar{totalContributions weeks{contributionDays{date contributionCount}}}}
 pullRequests{totalCount} issues{totalCount}
 repositories(first:100,ownerAffiliations:OWNER,isFork:false,privacy:PUBLIC){totalCount nodes{stargazerCount languages(first:10){edges{size node{name}}}}}}}`;
const res = await fetch('https://api.github.com/graphql', { method: 'POST',
  headers: { Authorization: `bearer ${token}` }, body: JSON.stringify({ query, variables: { u: username } }) });
const json = await res.json();
if (!json.data?.user) throw new Error(JSON.stringify(json));
const u = json.data.user, c = u.contributionsCollection, repos = u.repositories.nodes;
const lang = {};
for (const r of repos) for (const e of r.languages.edges) lang[e.node.name] = (lang[e.node.name] || 0) + e.size;
fs.mkdirSync('profile/data', { recursive: true });
fs.writeFileSync('profile/data/github.json', JSON.stringify({
  days: c.contributionCalendar.weeks.flatMap(w => w.contributionDays).map(d => [d.date, d.contributionCount]),
  total: c.contributionCalendar.totalContributions,
  stats: { Commits: c.totalCommitContributions, PRs: u.pullRequests.totalCount, Issues: u.issues.totalCount,
    Stars: repos.reduce((s, r) => s + r.stargazerCount, 0), Repos: u.repositories.totalCount },
  lang }));
