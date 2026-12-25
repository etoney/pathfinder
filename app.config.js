/** app.json, plus the address the web version lives under when it is built for WordPress (tool/wordpress/build.mjs). */
module.exports = ({ config }) => {
  const baseUrl = process.env.PATHFINDER_BASE_URL;
  return baseUrl ? { ...config, experiments: { ...config.experiments, baseUrl } } : config;
};
