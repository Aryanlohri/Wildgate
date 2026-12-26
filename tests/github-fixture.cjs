// Loaded only by the browser test server. Keep report tests independent of accounts and GitHub quotas.
const nativeFetch = global.fetch;
global.fetch = async function fixture(input, options) {
  const url = new URL(typeof input === 'string' ? input : input.url || input.href);
  if (url.hostname !== 'api.github.com') return nativeFetch(input, options);
  const path = url.pathname;
  const pushed_at = '2025-04-04T12:00:00Z',
    created_at = '2024-02-20T14:00:00Z';
  const repo = {
    private: false,
    visibility: 'public',
    full_name: 'sample/orbit',
    language: 'TypeScript',
    html_url: 'https://github.com/sample/orbit',
    stargazers_count: 420,
    open_issues_count: 5,
    forks_count: 31,
    default_branch: 'main',
    created_at,
    pushed_at,
  };
  if (path === '/users/sample')
    return Response.json({ login: 'sample', created_at, followers: 6, public_repos: 1 });
  if (path.endsWith('/repos')) return Response.json([repo]);
  if (path.endsWith('/commits'))
    return Response.json([
      {
        sha: 'abc',
        author: { login: 'sample' },
        commit: { author: { name: 'Sample', date: pushed_at }, message: 'Test update' },
      },
    ]);
  if (path.endsWith('/commits/abc'))
    return Response.json({ files: [{ filename: 'index.ts', additions: 6, deletions: 1 }] });
  if (path === '/repos/sample/orbit') return Response.json(repo);
  if (path === '/rate_limit') return Response.json({});
  return Response.json([]);
};
