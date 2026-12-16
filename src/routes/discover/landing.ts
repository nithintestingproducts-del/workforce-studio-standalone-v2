/**
 * Proposal: Value is the landing page, with a short live and quality summary on it.
 * On: "/" and Overview open Value, Value leads the sidebar, Monitor's tabs read Live and Quality.
 * Off: everything is as before. The pages and routes are untouched either way.
 */
export const VALUE_LANDING = true;

/**
 * Proposal: Quality moves out of Monitor into its own left-nav item called Performance.
 * On: the sidebar reads Value, Monitor, Performance, Improve. Monitor is the live view only. Improve is unchanged.
 * Off: Monitor keeps its Dashboard and Quality tabs. The routes (/discover/monitor/performance and below) are the same either way.
 */
export const PERFORMANCE_NAV = true;
