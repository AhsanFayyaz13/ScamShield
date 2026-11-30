// The four built-in demonstration messages from v1. All are fabricated for the demo;
// they are not real offers. The phone number in the first is a placeholder on purpose.

export type ExampleType = 'scam' | 'legitimate-looking';

export interface Example {
  id: string;
  label: string;
  type: ExampleType;
  text: string;
}

export const EXAMPLES: readonly Example[] = [
  {
    id: 'hec-fee-guaranteed-whatsapp',
    label: 'Fake HEC-style scholarship message',
    type: 'scam',
    text: 'Congratulations! You are selected for an HEC scholarship. Pay PKR 2,500 application fee today to confirm your seat. Selection is guaranteed—contact only WhatsApp at +92 3XX XXXXXXX.',
  },
  {
    id: 'remote-task-deposit',
    label: 'Remote task deposit message',
    type: 'scam',
    text: 'Earn PKR 150,000 per month from easy remote tasks with no experience. Deposit PKR 5,000 to activate your account and start today.',
  },
  {
    id: 'fulbright-usefp-official',
    label: 'Fulbright application through USEFP',
    type: 'legitimate-looking',
    text: 'Apply for the Fulbright Degree Program through the official USEFP website at https://usefp.org. The application has no fee; never share your OTP or bank password, and selection is competitive.',
  },
  {
    id: 'institution-internship-portal',
    label: 'University internship notice',
    type: 'legitimate-looking',
    text: "Summer internship notice: apply through the careers page on your university's official .edu.pk website and confirm the posting with the Career Services Office. Shortlisted students will be interviewed by the department. There is no application fee, and the notice does not guarantee selection.",
  },
];

/** The example whose text this is, if any, so the report can label it as a demo. */
export function findExample(text: string): Example | undefined {
  const trimmed = text.trim();
  return EXAMPLES.find((example) => example.text === trimmed);
}
