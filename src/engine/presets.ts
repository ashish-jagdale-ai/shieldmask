// Preset sample data strictly as specified in the hackathon prompt

export interface SamplePreset {
  id: string;
  name: string;
  description: string;
  expectedEntities: number;
  expectedFiltered: number;
  content: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: 'preset-1',
    name: 'Support Ticket',
    description: 'Refund request with duplicate emails, PAN, Aadhaar, cards, and invalid IP/card',
    expectedEntities: 11,
    expectedFiltered: 2,
    content: `Support Ticket #4521 — Refund Request

Hi team, my name is Arjun Mehta and my email is arjun.mehta@example.com. You can also reach me at arjun.mehta@example.com or on +91 98765 43210. My alternate number is 98220 11223. CC priya.nair@testmail.com for updates.

Order #INV-88412 was placed from IP 203.0.113.42. Backup node 300.12.4.1 failed to respond. My billing address is on file under PAN ABCPE1234F and Aadhaar 2345 6789 0124.

Please refund Rs. 4,999 to my Visa card 4111 1111 1111 1111. If that fails, try my Mastercard 5500 0000 0000 0004. My old card 1234 5678 9012 3456 is expired — please do not use it.

Regards, Arjun Mehta (arjun.mehta@example.com)`,
  },
  {
    id: 'preset-2',
    name: 'Resume',
    description: 'Candidate profile with email, phone, PAN, Aadhaar, and repeated email',
    expectedEntities: 5,
    expectedFiltered: 0,
    content: `Priya Nair — Product Designer
Email: priya.nair@testmail.com | Phone: +91 98220 11223
Location: Pune, India
PAN: BQXPR4821K
Aadhaar: 9876 5432 1090
References: please write to priya.nair@testmail.com`,
  },
  {
    id: 'preset-3',
    name: 'Clinical Note',
    description: 'OPD visit record with patient ID (false card candidate) and Amex card',
    expectedEntities: 5,
    expectedFiltered: 1,
    content: `Clinical Note — OPD Visit
Patient: Rahul Deshmukh | DOB: 14 Mar 1990
Contact: rahul.deshmukh@example.com | +91 99876 54321
Aadhaar: 8765 4321 0982
Billing: Amex card 378282246310005
Patient ID 1234567890123456
System: record synced from terminal 192.0.2.146`,
  },
  {
    id: 'preset-4',
    name: 'Server Logs',
    description: 'System access logs with repeated user/IP and an invalid IPv4 octet',
    expectedEntities: 8,
    expectedFiltered: 1,
    content: `2026-11-27 10:15:22 INFO  auth: login success user=arjun.mehta@example.com ip=203.0.113.42
2026-11-27 10:16:05 WARN  kyc: Aadhaar verification for 9876 5432 1090 completed
2026-11-27 10:17:41 ERROR payment: card 4111 1111 1111 1111 declined, retry with 5500 0000 0000 0004
2026-11-27 10:18:03 INFO  support: callback requested +91 98765 43210
2026-11-27 10:19:27 ERROR net: connection timeout from 300.12.4.1
2026-11-27 10:20:11 INFO  auth: login success user=arjun.mehta@example.com ip=203.0.113.42`,
  },
  {
    id: 'preset-5',
    name: 'Sample CSV',
    description: 'Comma-separated entries with valid records and invalid PAN, Aadhaar, card, and IP',
    expectedEntities: 13,
    expectedFiltered: 4,
    content: `name,email,phone,pan,aadhaar,card,ip
Arjun Mehta,arjun.mehta@example.com,+91 98765 43210,ABCPE1234F,2345 6789 0124,4111111111111111,203.0.113.42
Priya Nair,priya.nair@testmail.com,98220 11223,BQXPR4821K,9876 5432 1090,5500000000000004,192.0.2.146
Test User,test@example.com,N/A,XXXXX0000X,1111 2222 3333,1234567890123456,300.12.4.1`,
  },
];
