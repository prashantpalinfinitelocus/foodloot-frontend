export interface AnalyticsIds {
  gaMeasurementId: string;
  gtmId: string;
}

/**
 * The inline script that starts Google Analytics (and GTM, when there is a container), or "" when neither is
 * configured. It runs before the app, so no event is lost while gtag.js loads, and does nothing on the admin pages.
 *
 * `config` keeps GA4's own page views: the sheet asks for enhanced measurement, which also counts each change of
 * screen. A `page_view` sent by hand on top of it would count every page twice.
 */
export function analyticsBootstrap({ gaMeasurementId, gtmId }: AnalyticsIds): string {
  // Only well-formed IDs are ever written into the script.
  const ga = /^G-[A-Z0-9]+$/.test(gaMeasurementId) ? gaMeasurementId : "";
  const gtm = /^GTM-[A-Z0-9]+$/.test(gtmId) ? gtmId : "";
  if (!ga && !gtm) return "";

  const load = (path: string) =>
    `s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/${path}";document.head.appendChild(s);`;
  return [
    `(function(){if(/^\\/admin(\\/|$)/.test(location.pathname))return;var s;`,
    `window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};gtag("js",new Date());`,
    ga && `gtag("config","${ga}");${load(`gtag/js?id=${ga}`)}`,
    gtm && `window.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});${load(`gtm.js?id=${gtm}`)}`,
    `})();`,
  ]
    .filter(Boolean)
    .join("");
}
