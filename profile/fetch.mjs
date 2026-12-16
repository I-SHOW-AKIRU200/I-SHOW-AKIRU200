import fs from 'node:fs';
const dir = new URL('.', import.meta.url);
const { username } = JSON.parse(fs.readFileSync(new URL('config.json', dir)));
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: skipping fetch.'); process.exit(0); }

async function gql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { authorization: `bearer ${token}`, 'user-agent': username },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(JSON.stringify(json.errors ?? json));
  return json.data;
}

const { user } = await gql(`query($login:String!){ user(login:$login){
  followers{totalCount} pullRequests{totalCount} issues{totalCount}
  contributionsCollection{ totalCommitContributions
    contributionCalendar{ totalContributions weeks{ contributionDays{ date contributionCount } } } } } }`, { login: username });

const repos = [];
let after = null, total = 0;
do {
  const { user: u } = await gql(`query($login:String!,$after:String){ user(login:$login){
    repositories(first:50,after:$after,ownerAffiliations:OWNER,privacy:PUBLIC){ totalCount pageInfo{hasNextPage endCursor}
      nodes{ name isFork stargazerCount primaryLanguage{name}
        languages(first:10){ edges{ size node{name} } } } } } }`, { login: username, after });
  total = u.repositories.totalCount;
  repos.push(...u.repositories.nodes);
  after = u.repositories.pageInfo.hasNextPage ? u.repositories.pageInfo.endCursor : null;
} while (after);

const sizes = {};
for (const r of repos.filter(r => !r.isFork))
  for (const e of r.languages.edges) sizes[e.node.name] = (sizes[e.node.name] ?? 0) + e.size;

const cc = user.contributionsCollection;
fs.mkdirSync(new URL('data/', dir), { recursive: true });
fs.writeFileSync(new URL('data/github.json', dir), JSON.stringify({
  commits: cc.totalCommitContributions, prs: user.pullRequests.totalCount, issues: user.issues.totalCount,
  stars: repos.reduce((a, r) => a + r.stargazerCount, 0), repos: total, followers: user.followers.totalCount,
  total: cc.contributionCalendar.totalContributions,
  days: cc.contributionCalendar.weeks.flatMap(w => w.contributionDays.map(d => [d.date, d.contributionCount])),
  languages: sizes,
  repoLanguages: Object.fromEntries(repos.map(r => [r.name, r.primaryLanguage?.name ?? ''])),
}));
console.log('Fetched', total, 'repos');
