// The official directory the website check compares against (PDF section 6).
// Sources: v1 visa-directory.js (primary-source research checked 7 November 2026)
// and the scholarship and reporting sources in PDF sections 7.2, 8 and 12.
// "Official" means the exact domain is published by a government, mission or the
// named current service operator. It never means an agent can guarantee a visa,
// or that a message using the domain is genuine. Recheck before publishing;
// a weekly link check is planned for phase 4.

import type { DirectoryEntry } from './types';

export const DIRECTORY_CHECKED = '2026-11-07';
export const DIRECTORY_CHECKED_LABEL = '7 November 2026';

export const SERVICE_CENTRE_CAUTION =
  'A visa service centre can receive documents and biometrics, but it cannot decide or guarantee a visa.';

export interface VisaDestination {
  id: string;
  name: string;
  /** Official government information page. */
  info: string;
  /** Official application route. */
  apply: string;
  /** Embassy or mission page. */
  embassy: string;
  /** Pakistan service operator, or a caveat when none is verified. */
  centre: string;
  centreUrl: string | null;
  /** Operator's own domain, when one is verified. */
  centreDomain: string | null;
  cities: string;
  registry: string;
  registryUrl: string | null;
  warning: string;
  warningUrl: string;
  /** Domains this destination's sources publish. */
  domains: readonly string[];
}

export const VISA_DESTINATIONS: readonly VisaDestination[] = [
  {
    id: 'uk', name: 'United Kingdom',
    info: 'https://www.gov.uk/world/coming-to-the-uk-pakistan',
    apply: 'https://www.gov.uk/apply-to-come-to-the-uk',
    embassy: 'https://www.gov.uk/world/organisations/british-high-commission-islamabad',
    centre: 'VFS Global', centreUrl: 'https://visa.vfsglobal.com/pak/en/gbr/', centreDomain: 'visa.vfsglobal.com',
    cities: 'Islamabad, Karachi, Lahore; Mirpur premium centre',
    registry: 'Immigration Advice Authority Adviser Register',
    registryUrl: 'https://portal.immigrationadviceauthority.gov.uk/s/adviser-register',
    warning: 'Start at GOV.UK; visa agents cannot decide or guarantee a case.',
    warningUrl: 'https://www.gov.uk/report-suspicious-emails-websites-phishing/report-visa-and-immigration-scams',
    domains: ['gov.uk', 'visas-immigration.service.gov.uk', 'homeoffice.gov.uk', 'visa.vfsglobal.com'],
  },
  {
    id: 'usa', name: 'United States',
    info: 'https://pk.usembassy.gov/visas/',
    apply: 'https://ceac.state.gov/genniv/',
    embassy: 'https://pk.usembassy.gov/',
    centre: 'CGI; AEG courier/document locations', centreUrl: 'https://www.ustraveldocs.com/pk/en/', centreDomain: 'ustraveldocs.com',
    cities: 'Islamabad, Karachi, Lahore, Multan, Sialkot',
    registry: 'EducationUSA advising directory; DOJ/EOIR register for immigration representatives',
    registryUrl: 'https://educationusa.state.gov/find-advising-center',
    warning: 'Use .gov sources; unofficial companies cannot issue a U.S. visa.',
    warningUrl: 'https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/fraud.html',
    domains: ['travel.state.gov', 'pk.usembassy.gov', 'ceac.state.gov', 'ustraveldocs.com', 'uscis.gov', 'educationusa.state.gov'],
  },
  {
    id: 'canada', name: 'Canada',
    info: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/apply-visitor-visa.html',
    apply: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada/portal-application-process.html',
    embassy: 'https://www.international.gc.ca/country-pays/pakistan/islamabad.aspx?lang=eng',
    centre: 'VFS Global', centreUrl: 'https://visa.vfsglobal.com/pak/en/can/', centreDomain: 'visa.vfsglobal.com',
    cities: 'Islamabad, Karachi, Lahore',
    registry: 'CICC Public Register', registryUrl: 'https://register.college-ic.ca/',
    warning: 'VACs do not decide applications; check paid immigration representatives in the CICC register.',
    warningUrl: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/protect-fraud/study-permit-fraud.html',
    domains: ['canada.ca', 'international.gc.ca', 'portal-portail.apps.cic.gc.ca', 'visa.vfsglobal.com', 'register.college-ic.ca'],
  },
  {
    id: 'australia', name: 'Australia',
    info: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing',
    apply: 'https://online.immi.gov.au/lusc/login',
    embassy: 'https://pakistan.embassy.gov.au/ISLM/home.html',
    centre: 'VFS Global', centreUrl: 'https://visa.vfsglobal.com/pak/en/aus/', centreDomain: 'visa.vfsglobal.com',
    cities: 'Islamabad, Karachi, Lahore',
    registry: 'OMARA registered migration agent search',
    registryUrl: 'https://portal.mara.gov.au/search-the-register-of-migration-agents/',
    warning: 'No agent is required; verify a paid migration agent by MARN in OMARA.',
    warningUrl: 'https://immi.homeaffairs.gov.au/help-support/visa-scams',
    domains: ['immi.homeaffairs.gov.au', 'online.immi.gov.au', 'pakistan.embassy.gov.au', 'visa.vfsglobal.com', 'portal.mara.gov.au'],
  },
  {
    id: 'germany', name: 'Germany',
    info: 'https://pakistan.diplo.de/pk-en/service/2208622-2208622',
    apply: 'https://digital.diplo.de/visa',
    embassy: 'https://pakistan.diplo.de/pk-en/vertretungen/botschaft',
    centre: 'VFS Global appears on its own Pakistan page; follow German mission instructions first',
    centreUrl: 'https://visa.vfsglobal.com/pak/en/deu', centreDomain: 'visa.vfsglobal.com',
    cities: 'VFS locator lists Islamabad; German mission appointments may cover Islamabad and Karachi',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Waiting-list registration is free; agents cannot sell a guaranteed appointment.',
    warningUrl: 'https://pakistan.diplo.de/pk-en/service/visa-shortterm-1673126',
    domains: ['pakistan.diplo.de', 'auswaertiges-amt.de', 'digital.diplo.de', 'videx.diplo.de', 'service2.diplo.de', 'visa.vfsglobal.com'],
  },
  {
    id: 'italy', name: 'Italy',
    info: 'https://ambislamabad.esteri.it/en/servizi-consolari-e-visti/servizi-per-il-cittadino-straniero/visti/',
    apply: 'https://e-applicationvisa.esteri.it/',
    embassy: 'https://ambislamabad.esteri.it/en/',
    centre: 'Intiana International / Intiana Italy Visa Application Center',
    centreUrl: 'https://theitalyvisa.com/', centreDomain: 'theitalyvisa.com',
    cities: 'Islamabad, Lahore, Multan, Faisalabad, Karachi, Quetta',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Appointments must be booked personally; Intiana cannot guarantee or decide a visa.',
    warningUrl: 'https://conskarachi.esteri.it/en/news/dal_consolato/2026/11/public-notice_clarification-addressed-to-all-visa-applicants/',
    domains: ['esteri.it', 'ambislamabad.esteri.it', 'conskarachi.esteri.it', 'e-applicationvisa.esteri.it', 'theitalyvisa.com', 'appointment.theitalyvisa.com'],
  },
  {
    id: 'france', name: 'France',
    info: 'https://france-visas.gouv.fr/en/web/france-visas/pakistan',
    apply: 'https://application-form.france-visas.gouv.fr/fv-fo-dde/',
    embassy: 'https://pk.diplomatie.gouv.fr/en/presence-francaise/french-embassy-pakistan',
    centre: 'AEG Travel Services', centreUrl: 'https://aeg.com.pk/french-visa/', centreDomain: 'aeg.com.pk',
    cities: 'Islamabad, Lahore, Karachi, Sialkot, Multan, Peshawar, Quetta, Faisalabad, Gujranwala, Hyderabad',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Only the French Embassy decides; AEG or an agent cannot sell influence or approval.',
    warningUrl: 'https://pk.diplomatie.gouv.fr/en/visa-application-beware-fraudulent-service-offers',
    domains: ['france-visas.gouv.fr', 'application-form.france-visas.gouv.fr', 'pk.diplomatie.gouv.fr', 'aeg.com.pk'],
  },
  {
    id: 'spain', name: 'Spain',
    info: 'https://www.exteriores.gob.es/Embajadas/islamabad/en/Paginas/index.aspx',
    apply: 'https://appointment.thespainvisa.com/Global/account/login',
    embassy: 'https://www.exteriores.gob.es/Embajadas/islamabad/en/Paginas/index.aspx',
    centre: 'Intiana Spain Visa Application Centre', centreUrl: 'https://thespainvisa.com/', centreDomain: 'thespainvisa.com',
    cities: 'Islamabad, Karachi, Lahore',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Use only thespainvisa.com; never pay for a guaranteed appointment or decision.',
    warningUrl: 'https://thespainvisa.com/',
    domains: ['exteriores.gob.es', 'thespainvisa.com', 'appointment.thespainvisa.com', 'sutramiteconsular.maec.es'],
  },
  {
    id: 'turkiye', name: 'Türkiye',
    info: 'https://www.mfa.gov.tr/visa-information-for-foreigners.en.mfa',
    apply: 'https://www.visa.gov.tr/Visa/NewApplication',
    embassy: 'https://islamabad-emb.mfa.gov.tr/Mission/Contact',
    centre: 'Anatolia Travel Services', centreUrl: 'https://www.anatoliatravelservices.com/en/contact-us.html', centreDomain: 'anatoliatravelservices.com',
    cities: 'Islamabad, Lahore, Karachi, Peshawar, Sialkot, Gujranwala, Faisalabad, Hyderabad',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'For study/work use the mission route; e-Visa is only for eligible tourism/commerce.',
    warningUrl: 'https://islamabad-emb.mfa.gov.tr/Mission/ShowAnnouncement/416697',
    domains: ['mfa.gov.tr', 'islamabad-emb.mfa.gov.tr', 'visa.gov.tr', 'evisa.gov.tr', 'anatoliatravelservices.com'],
  },
  {
    id: 'china', name: 'China',
    info: 'https://pk.china-embassy.gov.cn/eng/lsfw/va/202504/t20250428_11606290.htm',
    apply: 'https://bio.visaforchina.cn/ISB4_EN/',
    embassy: 'https://pk.china-embassy.gov.cn/eng/',
    centre: 'Chinese Visa Application Service Center (CVASC), operated by Gerry’s International',
    centreUrl: 'https://www.visaforchina.cn/ISB4_EN/', centreDomain: 'visaforchina.cn',
    cities: 'Islamabad, Karachi, Lahore',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Use the current embassy instruction and CVASC pages; no centre or agent can guarantee approval.',
    warningUrl: 'https://bio.visaforchina.cn/ISB4_EN/tanchuanggonggao/551667251015716884.html',
    domains: ['pk.china-embassy.gov.cn', 'bio.visaforchina.cn', 'visaforchina.cn', 'cova.mfa.gov.cn', 'avas.mfa.gov.cn'],
  },
  {
    id: 'saudi', name: 'Saudi Arabia',
    info: 'https://ksavisa.sa/visa/tourism/details',
    apply: 'https://ksavisa.sa/',
    embassy: 'https://pk.saudiembassy.sa/',
    centre: 'Tasheer portal; Pakistan operator/cities not confirmed in accessible government text',
    centreUrl: 'https://vc.tasheer.com/', centreDomain: 'vc.tasheer.com',
    cities: 'Not published here; check the live official portal',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'Use ksavisa.sa; do not treat a guaranteed approval or an agent as official.',
    warningUrl: 'https://ksavisa.sa/',
    domains: ['ksavisa.sa', 'pk.saudiembassy.sa', 'vc.tasheer.com', 'visa.visitsaudi.com'],
  },
  {
    id: 'uae', name: 'United Arab Emirates',
    info: 'https://u.ae/en/information-and-services/visa-and-emirates-id',
    apply: 'https://smartservices.icp.gov.ae/echannels/web/client/guest/index.html',
    embassy: 'https://www.mofa.gov.ae/en/missions/islamabad',
    centre: 'No Pakistan-based visa-centre operator verified; emirate/sponsor dependent',
    centreUrl: null, centreDomain: null,
    cities: 'No government-confirmed Pakistan centre list',
    registry: 'No official public agent register verified', registryUrl: null,
    warning: 'UAE embassies do not issue tourist visas; use ICP/GDRFA or a licensed UAE sponsor route.',
    warningUrl: 'https://u.ae/en/information-and-services/visa-and-emirates-id/Types-of-visas/tourist-visa',
    domains: ['u.ae', 'mofa.gov.ae', 'smartservices.icp.gov.ae', 'icp.gov.ae', 'gdrfad.gov.ae', 'mohre.gov.ae'],
  },
];

/** Scholarship, reporting and Pakistan government sources (PDF sections 7.2, 8, 12). */
const PAKISTAN_AND_SCHOLARSHIP_ENTRIES: readonly DirectoryEntry[] = [
  { domain: 'hec.gov.pk', name: 'Higher Education Commission (HEC)', brands: ['hec'] },
  { domain: 'usefp.org', name: 'USEFP (Fulbright Pakistan)', brands: ['usefp', 'fulbright'] },
  { domain: 'chevening.org', name: 'Chevening', brands: ['chevening'] },
  { domain: 'daad.de', name: 'DAAD', brands: ['daad'] },
  { domain: 'cscuk.fcdo.gov.uk', name: 'Commonwealth Scholarship Commission', brands: ['cscuk'] },
  { domain: 'erasmus-plus.ec.europa.eu', name: 'Erasmus+', brands: ['erasmus'] },
  { domain: 'nccia.gov.pk', name: 'National Cyber Crime Investigation Agency (NCCIA)', brands: ['nccia'] },
  { domain: 'beoe.gov.pk', name: 'Bureau of Emigration & Overseas Employment (BE&OE)', brands: ['beoe'] },
  { domain: 'fia.gov.pk', name: 'Federal Investigation Agency (FIA)', brands: ['fia'] },
  { domain: 'oec.gov.pk', name: 'Overseas Employment Corporation (OEC)' },
  { domain: 'njp.gov.pk', name: 'National Jobs Portal', brands: ['njp'] },
  { domain: 'pkcert.gov.pk', name: 'Pakistan CERT' },
  { domain: 'citizenportal.gov.pk', name: 'Pakistan Citizen Portal' },
  { domain: 'pakistan.gov.pk', name: 'Government of Pakistan' },
  { domain: 'nadra.gov.pk', name: 'NADRA', brands: ['nadra'] },
  { domain: 'fbr.gov.pk', name: 'Federal Board of Revenue' },
  { domain: 'punjab.gov.pk', name: 'Government of Punjab' },
  { domain: 'sindh.gov.pk', name: 'Government of Sindh' },
  { domain: 'kp.gov.pk', name: 'Government of Khyber Pakhtunkhwa' },
  { domain: 'balochistan.gov.pk', name: 'Government of Balochistan' },
  { domain: 'lookup.icann.org', name: 'ICANN Lookup' },
  { domain: 'pknic.net.pk', name: 'PKNIC' },
];

/**
 * Brand names for service operators. Country names are deliberately not used as
 * brands (v1 did), because "canada" in any hostname would then be flagged.
 */
const OPERATOR_BRANDS: Readonly<Record<string, readonly string[]>> = {
  'visa.vfsglobal.com': ['vfsglobal', 'vfs'],
  'ustraveldocs.com': ['ustraveldocs'],
  'pk.usembassy.gov': ['usembassy'],
  'theitalyvisa.com': ['theitalyvisa'],
  'thespainvisa.com': ['thespainvisa'],
  'anatoliatravelservices.com': ['anatoliatravel'],
  'visaforchina.cn': ['visaforchina'],
  'vc.tasheer.com': ['tasheer'],
  'ksavisa.sa': ['ksavisa'],
};

function visaEntries(): DirectoryEntry[] {
  const byDomain = new Map<string, DirectoryEntry>();
  for (const destination of VISA_DESTINATIONS) {
    for (const domain of destination.domains) {
      // A shared operator domain (VFS serves several countries) gets one entry,
      // named by the first destination that lists it.
      if (byDomain.has(domain)) continue;
      const isCentre = domain === destination.centreDomain;
      byDomain.set(domain, {
        domain,
        name: isCentre ? `${destination.centre} (service operator)` : `${destination.name} official visa source`,
        brands: OPERATOR_BRANDS[domain],
        caution: isCentre ? SERVICE_CENTRE_CAUTION : undefined,
      });
    }
  }
  return [...byDomain.values()];
}

export const OFFICIAL_DIRECTORY: readonly DirectoryEntry[] = [...PAKISTAN_AND_SCHOLARSHIP_ENTRIES, ...visaEntries()];
