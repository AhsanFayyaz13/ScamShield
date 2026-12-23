// Content for the reference pages, ported from v1 content.js (research snapshot
// 7 November 2026). Links are rechecked weekly (.github/workflows/link-check.yml).

export interface Source {
  title: string;
  url: string;
}

export interface ScamPattern {
  title: string;
  category: string;
  summary: string;
  example: string;
  tips: string[];
  refs: Source[];
  caveat: string;
}

export interface ScholarshipGuide {
  name: string;
  acronym: string;
  country: string;
  description: string;
  url: string;
  domain: string;
  steps: string;
  links: { label: string; url: string }[];
}

const sources = {
  hec: { title: 'HEC Scholarships directory', url: 'https://www.hec.gov.pk/site/scholarships' },
  hecAlert: { title: 'HEC public scam alert', url: 'https://www.hec.gov.pk/english/HECAnnouncements/Pages/Scam.aspx' },
  hecNeed: { title: 'HEC Need Based: how to apply', url: 'https://www.hec.gov.pk/english/scholarshipsgrants/NBS/Pages/How-To-Apply.aspx' },
  fulbright: { title: 'USEFP Fulbright Degree Program', url: 'https://usefp.org/scholarships/fulbright-degree.cfm' },
  fulbrightFaq: { title: 'USEFP Fulbright FAQs', url: 'https://usefp.org/scholarships/fulbright-degree-FAQ.cfm' },
  visa: { title: 'GOV.UK visa and immigration scam guidance', url: 'https://www.gov.uk/report-suspicious-emails-websites-phishing/report-visa-and-immigration-scams' },
  task: { title: 'FTC: how to spot task scams', url: 'https://consumer.ftc.gov/consumer-alerts/2025/08/how-spot-avoid-task-scams' },
  financial: { title: 'NCCIA: financial frauds', url: 'https://www.nccia.gov.pk/financial-frauds.php' },
  pitb: { title: 'PITB public scam alerts', url: 'https://pitb.gov.pk/' },
  oeps: { title: 'BE&OE: licensed employment promoters', url: 'https://beoe.gov.pk/list-of-oeps?show=active' },
  beoeFaq: { title: 'BE&OE recruitment FAQs', url: 'https://beoe.gov.pk/faqs' },
  beoeComplaint: { title: 'BE&OE: recruitment complaints', url: 'https://beoe.gov.pk/feedback-complaints' },
  fbr: { title: 'FBR Advisory 66: fake testing-service job scams', url: 'https://download1.fbr.gov.pk/Docs/20235251352135924advisoryno.66.pdf' },
  njp: { title: 'Government of Pakistan National Jobs Portal', url: 'https://njp.gov.pk/' },
  cert: { title: 'Pakistan CERT: NADRA impersonation phishing', url: 'https://pkcert.gov.pk/advisory/24-17.pdf' },
  cabinet: { title: 'NTISB Advisory 53: official impersonation scams', url: 'https://cabinet.gov.pk/SiteImage/Misc/files/NTISB%20Advisories/2023/adv-53-23.pdf' },
  whatsapp: { title: 'WhatsApp: suspicious messages and scams', url: 'https://faq.whatsapp.com/2286952358121083' },
  telegram: { title: 'Telegram: reporting spam', url: 'https://telegram.org/faq_spam' },
  linkedin: { title: 'LinkedIn: reporting jobs', url: 'https://www.linkedin.com/help/linkedin/answer/a513290' },
  facebook: { title: 'Facebook: report impersonation', url: 'https://www.facebook.com/help/174210519303259' },
  instagram: { title: 'Instagram: reporting scams and spam', url: 'https://help.instagram.com/165828726894770/' },
  jobSafety: { title: 'Facebook: job-search safety guidance', url: 'https://www.facebook.com/help/1749829655318245' },
  nccia: { title: 'NCCIA official complaint portal', url: 'https://complaint.nccia.gov.pk/' },
  ncciaFaq: { title: 'NCCIA FAQs and reporting instructions', url: 'https://nccia.gov.pk/faqs.php' },
  pkcertReport: { title: 'Pakistan CERT: individual scams go to NCCIA', url: 'https://pkcert.gov.pk/report-incident.asp' },
  fia: { title: 'FIA 2023 bulletin: historical NR3C terminology', url: 'https://www.fia.gov.pk/files/publications/511614213.pdf' },
  icann: { title: 'ICANN registration-data lookup', url: 'https://lookup.icann.org/' },
  pknic: { title: 'PKNIC official .pk WHOIS lookup', url: 'https://www.pknic.net.pk/' }
};

const refs = (...ids: (keyof typeof sources)[]): Source[] => ids.map((id) => sources[id]);

export const PATTERNS: readonly ScamPattern[] = [
  {
    title: 'Fake HEC scholarship awards', category: 'Scholarships',
    summary: 'A copied logo, PDF award letter, or “HEC officer” asks you to activate an award with money or personal data. HEC warns about affiliation impersonation and fraudulent websites.',
    example: '“Congratulations! Your HEC award is confirmed. Pay PKR 5,000 today to release the funds.”',
    tips: ['Find the exact scheme on HEC’s scholarship directory, not just a forwarded letter.', 'Match the application route: HEC Need Based applications go through the participating university’s Financial Aid Office.'],
    refs: refs('hecAlert', 'hec', 'hecNeed'), caveat: 'The example applies documented HEC impersonation indicators to a scholarship scenario; it is not a quoted award-letter incident.'
  },
  {
    title: 'Foreign scholarship “seat reservation” fees', category: 'Scholarships',
    summary: 'An intermediary sells forms or claims it can reserve a prestigious scholarship. USEFP specifically warns about agents charging for Fulbright forms or application assistance; applying is free.',
    example: '“You are pre-selected for Fulbright. Transfer PKR 35,000 to reserve your seat.”',
    tips: ['Use the programme’s own application system and read its live eligibility and deadline.', 'Confirm any fee on the sponsor’s official page. A paid consultant cannot guarantee selection.'],
    refs: refs('fulbright', 'fulbrightFaq'), caveat: ''
  },
  {
    title: 'Guaranteed visas from fake agents', category: 'Visas',
    summary: 'An agent promises a guaranteed visa, discourages embassy checks, or asks for payment through an unofficial channel. GOV.UK’s visa-scam guidance warns against cash and money-transfer payment requests.',
    example: '“100% UK visa guaranteed. Send the deposit now and do not contact the embassy.”',
    tips: ['Check the destination government’s visa website, approved process, and published fees independently.', 'Verify the agent and payment channel; an agent’s promise is not a government visa decision.'],
    refs: refs('visa', 'hecAlert'), caveat: 'Visa-payment guidance here is UK-specific. Other destinations have their own official rules; legitimate visa fees can exist.'
  },
  {
    title: 'Advance-fee job offers', category: 'Jobs',
    summary: 'A recruiter demands registration, interview, training, security, or “refundable” fees before a job is secured. Platform safety guidance identifies these pay-before-employment demands as common scam signals.',
    example: '“You are hired! Send PKR 8,000 interview security to this Easypaisa number.”',
    tips: ['Verify the role on the employer’s careers page and call its independently published contact.', 'For overseas work, check the permitted fee, recruiter, job permission, contract, and receipts through BE&OE.'],
    refs: refs('jobSafety', 'beoeFaq'), caveat: 'Prescribed overseas-emigration charges may be legitimate. Verify the exact fee; do not assume every payment proves fraud.'
  },
  {
    title: 'Task and prepaid-click scams', category: 'Online work',
    summary: 'An unsolicited “remote job” pays a small early reward for clicks or ratings, then demands deposits to unlock tasks or withdraw fake earnings. The FTC documents this exact sequence; NCCIA also warns about quick-money and click-fraud lures.',
    example: '“Earn daily by liking videos. Top up PKR 10,000 to unlock your withdrawal.”',
    tips: ['Do not pay your own money to receive supposed earnings or unlock work.', 'A small first payout or a balance shown in an app does not establish legitimacy.'],
    refs: refs('task', 'financial', 'whatsapp'), caveat: 'The full deposit-to-unlock sequence is documented by the US FTC; Pakistan’s NCCIA source supports related financial-fraud warnings, not a local prevalence estimate.'
  },
  {
    title: '“I got money from this app” forwards', category: 'Online work',
    summary: 'A WhatsApp message, often forwarded by a friend, says an app or link paid them and asks you to try it. The link leads to a page full of adverts or endless sign-up steps, and no money arrives. The page earns from your visit, and may ask for your number or other details.',
    example: '“I just received Rs 5,000 from this app. You try it too!”',
    tips: ['Do not open the link, and do not forward it.', 'Never enter your number, CNIC, wallet PIN or OTP to claim a reward.', 'Tell the friend who sent it: their account may have forwarded it without them meaning to.'],
    refs: refs('financial', 'whatsapp'), caveat: 'The sources cover related quick-money and suspicious-message warnings, not this exact wording.'
  },
  {
    title: 'Fake internships and paid certificates', category: 'Internships',
    summary: 'An organiser borrows a public institution’s logo and sells “guaranteed experience” without verifiable supervised work. PITB warns about fake employment letters, advance payments, and a training provider falsely claiming affiliation.',
    example: '“Government-backed internship. Pay the certificate fee; no work or interview needed.”',
    tips: ['Verify the programme, supervisor, work, dates, assessment, and certificate issuer on the institution’s website.', 'Check an affiliation claim directly with the named institution before paying.'],
    refs: refs('pitb', 'hecAlert'), caveat: 'PITB’s evidence concerns related employment/training impersonation, not every internship. A paid course or certificate alone is not proof of a scam.'
  },
  {
    title: 'Unlicensed overseas job promoters', category: 'Jobs',
    summary: 'A social-media agent offers foreign employment but cannot show a current Overseas Employment Promoter licence or a verifiable job demand. BE&OE publishes promoter status and licence details.',
    example: '“Gulf job and visa package. Pay today; our licence number is confidential.”',
    tips: ['Search the exact OEP licence on BE&OE and check Valid status, expiry, office address, and contact details.', 'Verify the foreign-job permission and written terms through the Protectorate of Emigrants.'],
    refs: refs('oeps', 'beoeFaq', 'beoeComplaint'), caveat: ''
  },
  {
    title: 'Fake government recruitment portals', category: 'Jobs',
    summary: 'A fake testing service or government-looking advertisement collects small fees and identity data. FBR Advisory 66 documents changing organisation names, contradictory job ads, and bank/mobile-money fee requests.',
    example: '“Ministry test confirmed. Pay Rs. 500 to this wallet and submit your CNIC here.”',
    tips: ['Find the vacancy on the named department’s official site or the National Jobs Portal.', 'Match the advertisement number, organisation, role, closing date, and authorised payment instructions.'],
    refs: refs('fbr', 'njp'), caveat: ''
  },
  {
    title: 'Recruiter impersonation and identity phishing', category: 'Online work',
    summary: 'A WhatsApp “officer” or recruiter seeks CNIC, bank-card details, PINs, or OTPs. Pakistan CERT documents NADRA impersonation collecting identity and card data; WhatsApp documents recruiter impersonation scams.',
    example: '“To verify your scholarship, send your CNIC, card PIN and OTP. WhatsApp only.”',
    tips: ['Verify through the organisation’s published contact, never a number supplied by the sender.', 'Never disclose an OTP, PIN, or account password. Submit necessary identity documents only through a verified process.'],
    refs: refs('cert', 'cabinet', 'whatsapp'), caveat: 'The identity-theft evidence is from government/banking impersonation. The scholarship wording is an illustrative application of those indicators.'
  }
];

export const SCHOLARSHIPS: readonly ScholarshipGuide[] = [
  { name: 'HEC Scholarships', acronym: 'HEC', country: 'Pakistan & partner countries', description: 'The official directory for HEC-listed national and international opportunities.', url: sources.hec.url, domain: 'hec.gov.pk', steps: 'Open the exact programme’s “How to Apply” page. Requirements vary: some use the HEC scholarship portal plus a partner portal; Need Based applications use a participating university’s Financial Aid Office.', links: [{ label: 'HEC scholarship portal', url: 'https://scholarship.hec.gov.pk/' }, { label: 'Need Based application instructions', url: sources.hecNeed.url }] },
  { name: 'Fulbright', acronym: 'FUL', country: 'United States · USEFP Pakistan', description: 'Official USEFP information for Pakistani applicants to Master’s and PhD programmes.', url: sources.fulbright.url, domain: 'usefp.org', steps: 'Follow the online application link from USEFP. Its FAQ says applying is free and warns about agents selling forms or charging fees. Confirm the current cycle directly.', links: [{ label: 'Free-application and agent guidance', url: sources.fulbrightFaq.url }] },
  { name: 'Chevening', acronym: 'CHV', country: 'United Kingdom', description: 'The UK Government scholarship programme’s official Pakistan country page.', url: 'https://www.chevening.org/scholarship/pakistan/', domain: 'chevening.org', steps: 'Read the Pakistan page, eligibility, and current application window. Access Chevening’s online system through the country page, not a social-media representative.', links: [{ label: 'Official online application guidance', url: 'https://www.chevening.org/resource-hub/guidance/online-application-system/' }] },
  { name: 'DAAD', acronym: 'DAAD', country: 'Germany', description: 'The German Academic Exchange Service’s scholarship database and current programme calls.', url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/', domain: 'daad.de', steps: 'Select Pakistan in the country filter and open the exact call. Eligibility, documents, deadline, and application portal are programme-specific.', links: [{ label: 'DAAD scholarship overview', url: 'https://www.daad.de/en/studying-in-germany/scholarships/daad-scholarships/' }] },
  { name: 'Commonwealth Scholarships', acronym: 'CSC', country: 'United Kingdom · HEC nomination', description: 'The Commonwealth Scholarship Commission’s official Master’s programme information.', url: 'https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/', domain: 'cscuk.fcdo.gov.uk', steps: 'Check both the CSC and HEC current-cycle instructions. Pakistani candidates follow the required CSC and HEC submissions; HEC nomination is not final selection. CSC says it does not charge to apply.', links: [{ label: 'HEC Commonwealth announcement', url: 'https://www.hec.gov.pk/english/HECAnnouncements/Pages/CW-Scholarship.aspx' }] },
  { name: 'Erasmus Mundus', acronym: 'EU', country: 'Europe · Joint Master’s programmes', description: 'EU programme guidance and the official EACEA catalogue of Joint Master’s courses.', url: 'https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters', domain: 'ec.europa.eu', steps: 'Find a course in the catalogue, then apply directly to its university consortium. Check the course’s own deadline and scholarship availability: not every catalogue entry offers a scholarship.', links: [{ label: 'Official EACEA course catalogue', url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en' }] }
];
