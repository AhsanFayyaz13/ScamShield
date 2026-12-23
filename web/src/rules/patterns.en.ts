// English patterns for the rules that are plain phrase matches. Ported from v1 rules.js.
// Every pattern needs the g flag, because the matcher uses String.matchAll.
// Roman Urdu and Urdu patterns live in patterns.roman_ur.ts and patterns.ur.ts.

import type { PatternSet } from './types';

export const EN_PATTERNS = {
  fees: [
    /\b(?:pay|send|submit|transfer|deposit|clear|cover)\b[^.!?;\n]{0,65}\b(?:application|registration|processing|upfront|security|admission)?\s*(?:fee|charge)\b/gi,
    /\b(?:application|registration|processing|upfront|security|admission)\s+fee\b[^.!?;\n]{0,35}\b(?:required|mandatory|due|needed|pay|paid|today)\b/gi,
    /\b(?:pay|send|transfer)\b[^.!?;\n]{0,55}\b(?:pkr|rs\.?|rupees?)\b/gi,
  ],
  'credentials-otp': [
    /\b(?:send|share|provide|submit|enter|give|reveal|forward)\b[^.!?;\n]{0,60}?\b(?:otp|one[- ]time password|password|passcode|pin|login details?|credentials?)\b/gi,
    /\b(?:otp|one[- ]time password|password|passcode|pin|login details?|credentials?)\b[^.!?;\n]{0,45}\b(?:required|needed|send|share|provide|enter|give|reveal)\b/gi,
  ],
  'identity-bank': [
    /\b(?:send|share|provide|submit|upload|enter|give|reveal)\b[^.!?;\n]{0,65}\b(?:cnic|nicop|passport|national id|identity card|bank details?|bank account|account number|iban|card number)\b/gi,
    /\b(?:cnic|nicop|passport|national id|identity card|bank details?|bank account|account number|iban|card number)\b[^.!?;\n]{0,45}\b(?:required|needed|send|share|provide|upload|submit)\b/gi,
  ],
  'guaranteed-outcomes': [
    /\b(?:guaranteed|guarantee)\s+(?:selection|selected|job|scholarship|visa|admission|placement|income)\b/gi,
    /\b(?:selection|admission|job|scholarship|visa|placement)\s+is\s+guaranteed\b/gi,
    /\b100\s*%\s*(?:selected|selection|guarantee|job|scholarship|admission)\b/gi,
    /\b(?:we|you)\s+(?:guarantee|guaranteed)\b[^.!?;\n]{0,70}/gi,
  ],
  'task-deposits': [
    /\b(?:pay|send|transfer|deposit|recharge|top[- ]?up)\b[^.!?;\n]{0,70}\b(?:deposit|security|activation|joining|training|wallet|task|recharge)\b/gi,
    /\b(?:deposit|recharge|top[- ]?up|activation fee)\b[^.!?;\n]{0,70}\b(?:before|first|to start|to unlock|for tasks?|account)\b/gi,
  ],
  urgency: [
    /\b(?:act|reply|apply|pay|respond)\s+(?:now|immediately|today|at once)\b/gi,
    /\b(?:within|before)\s+(?:the\s+next\s+)?(?:\d+\s+hours?|24\s+hours?|today|tonight)\b/gi,
    /\b(?:today|limited seats?|last chance|urgent response|required immediately)\b/gi,
  ],
  // Fixed malformed phrases and misspellings common in copied scam messages.
  // This is a fixed list; it does not grade anyone's English.
  'sloppy-phrasing': [
    /\byou\s+have\s+been\s+select\b/gi,
    /\bkindly\s+revert\s+back\b/gi,
    /\byour\s+selection\s+is\s+confirm\b/gi,
    /\bcongratulations\s+dear\s+candidate\s+you\s+selected\b/gi,
    /\bdo\s+one\s+thing\s+and\b/gi,
    /\bwe\s+are\s+needing\b/gi,
    /\byour\s+are\s+(?:selected|select|eligible|hired|shortlisted)\b/gi,
    /\bcongratulation\s+you\b/gi,
    /\bkindly\s+do\s+the\s+needful\b/gi,
    /\b(?:requirment|recieve|sucessful|oppurtunity|selcted|scholarhsip|sallary|garanteed)\b/gi,
  ],
  // Explicit "WhatsApp only" wording. The rule also has a fallback check (see rules.ts).
  'whatsapp-only': [
    /\bwhatsapp\s+only\b/gi,
    /\bonly\s+(?:on|via|through)\s+whatsapp\b/gi,
    /\bcontact\s+only\b[^.!?;\n]{0,35}\bwhatsapp\b/gi,
    /\bwhatsapp\s+pe\s+rabta\b/gi,
    /\b(?:message|contact|call)\s+(?:me|us)\s+(?:on|via|through)\s+whatsapp\b/gi,
  ],
  // "I got money from this app, try it too": the link leads to an advert page
  // and no money arrives. Added in v2.
  'easy-money': [
    /\b(?:i|we)\s+(?:have\s+)?(?:just\s+)?(?:received|got|earned|made|withdrew)\b[^.!?;\n]{0,30}?(?:\b(?:money|cash|balance|rs|pkr|rupees)\b|\d[\d,]{2,})[^.!?;\n]{0,40}?\b(?:from|with|through|using|on)\s+(?:this|the)\s+(?:new\s+)?(?:app|application|website|site|link)\b/gi,
    /\bthis\s+(?:app|application|website|site|link)\b[^.!?;\n]{0,40}?\b(?:gives?|gave|sends?|sent|pays?|paid)\s+(?:me\s+|you\s+)?(?:free\s+|real\s+)?(?:money|cash|rs\.?|pkr|rupees)/gi,
    /\bfree\s+(?:money|cash|balance|recharge|mobile data|easy ?load)\b/gi,
    /\b(?:share|forward|send)\b[^.!?;\n]{0,30}?\b\d+\s+(?:friends|groups|people|contacts)\b[^.!?;\n]{0,40}?\bto\s+(?:get|claim|receive|unlock|activate|withdraw)\b/gi,
  ],
} satisfies PatternSet;
