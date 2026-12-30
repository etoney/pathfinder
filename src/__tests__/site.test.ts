import { siteAddress } from '../ui/site';

const site = 'https://example.com';

it('goes back to the page of the site the visitor came from', () => {
  expect(siteAddress(site, '/pathfinder-app', `${site}/learn/pathfinder/`)).toBe(`${site}/learn/pathfinder/`);
  expect(siteAddress(site, '/pathfinder-app', `${site}/pathfinder-apps/?x=1`)).toBe(`${site}/pathfinder-apps/?x=1`);
});

it('goes to the front page when there is no such page', () => {
  for (const from of ['', 'https://google.com/', 'https://example.com.evil.test/', `${site}/pathfinder-app`, `${site}/pathfinder-app/scales?a=1`, `${site}/wp-admin/plugins.php`]) {
    expect(siteAddress(site, '/pathfinder-app', from)).toBe(`${site}/`);
  }
  expect(siteAddress(site, '/blog/pathfinder-app', '')).toBe(`${site}/blog/`);
});
