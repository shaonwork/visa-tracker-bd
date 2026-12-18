// India adapter — INTEGRATION POINT.
// The official Indian Visa Online status enquiry and IVAC PassTrack both
// require a captcha solved by the applicant, and neither publishes a public
// API. We therefore do NOT automate/bypass that captcha. This adapter returns
// structured guidance + official links today; if an official captcha-free
// endpoint is ever published, implement fetchStatus() here and flip
// checkMode to 'api' in lib/countries.js.
async function fetchStatus(country, fields) {
  return {
    status: 'action-required',
    statusLabel_en: 'Check on the official portal (captcha required)',
    statusLabel_bn: 'অফিসিয়াল পোর্টালে নিজে check করুন (captcha লাগবে)',
    source: country.portal.name,
    guidance: {
      portalUrl: country.portal.url,
      deliveryUrl: country.portal.deliveryUrl,
      steps: country.steps,
      note: 'Application ID ও passport নম্বর কপি করে অফিসিয়াল পেজে বসান, captcha নিজে পূরণ করুন। পাসপোর্ট ডেলিভারির status IVAC PassTrack-এ দেখুন।',
    },
  };
}
module.exports = { fetchStatus };
