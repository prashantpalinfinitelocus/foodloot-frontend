/**
 * Thunder Trail promotion T&Cs — single source for the 14 clauses, shared by the
 * in-game overlay and /terms-and-conditions. Plain data, no JSX, so both a client
 * screen and a server-rendered page can import it.
 * Source: "Thums Up Thunder Trails updated 31st Aug 2026".
 */
export type TncKind = "p" | "li" | "sub";
/** Public Thunder Zone landing page — the Promotion Platform named in Clause 1. */
export const THUNDER_ZONE_URL = "https://thunder-zone.coke2home.com/";
export interface TncBlock {
  k: TncKind;
  t: string;
  /** Renders `text` inside `t` as a link. Both T&C surfaces honour this. */
  link?: { text: string; href: string };
}
export interface TncClause {
  n: number;
  title: string;
  blocks: TncBlock[];
}

export const TNC_CLAUSES: TncClause[] = [
  {
    n: 1,
    title: "Promotion Details, Concept and Participation",
    blocks: [
      { k: "p", t: "Thums Up® Thunder Trail (“Promotion”) is a consumer promotion organized by Coca-Cola India Private Limited, with Firefox Bikes Private Limited and Gully Labs Innovations Private Limited as the Gratification Partners, wherein eligible individuals (as defined in Clause 5) may participate in a skill-based reflex game hosted on the Thunder Zone landing page (\"Platform\") by clicking the advertisement related to this promotion on Official Social Media Handles of CCIPL or visiting the Thunder Zone landing page. Participants shall get a chance to win* Prize(s) (as defined in Clause 7) based on their performance and ranking on the daily leaderboard, subject to and in accordance with these terms and conditions." },
      { k: "p", t: "The Promotion shall be valid for individuals who are residents of India (collectively, the \"Promotion Territory\"), excluding the state of Tamil Nadu. By participating in this Promotion, each Eligible Person (as defined in Clause 5) (individually, a “Participant” and collectively, \"Participants\") acknowledges that he/she has read, understood, and unconditionally agrees to be bound by these terms and conditions (the \"Promotion Terms\" or \"Terms”)." },
      { k: "p", t: "It is hereby clarified that the Participant may participate in the Promotion multiple times, but he/she shall be eligible to win* the “Prize(s)” as per Clause 7 during the Promotion Period." },
      { k: "p", t: "The Promotion is advertised and promoted, inter alia, through media including digital media, point of sale materials, public announcements, website, and other available media." },
      { k: "p", t: "The Promotion is subject to all applicable central, state, and local laws and regulations." },
      { k: "p", t: "These Promotion terms and conditions (“Terms”) will be hosted at the Thunder Zone landing page (“Promotion Platform”).", link: { text: "Thunder Zone landing page", href: THUNDER_ZONE_URL } },
    ],
  },
  {
    n: 2,
    title: "CCIPL and Partners",
    blocks: [
      { k: "p", t: "This Promotion is organised by CCIPL, having its corporate office at 16th floor, One Horizon Center, Golf Course Road, DLF Phase V, Sector 43, Gurgaon." },
      { k: "p", t: "The operational part of the Promotion is managed by:" },
      { k: "li", t: "1) Firefox Bikes Private Limited, also known as “Firefox”, a company governed under the Companies Act, 1956 having its registered office at 10th Floor, Two Horizon Centre, 1001, DLF Phase 5, Sector 43, Gurugram, Haryana, 122009" },
      { k: "li", t: "2) Gully Labs Innovations Private Limited, also known as “Gully Labs”, a company governed under the Companies Act, 1956 having its registered office at B 27, Sector 4, Noida, Gautam buddha Nagar, Uttar Pradesh, 201301." },
      { k: "li", t: "3) The game mechanics are managed by Infinite Locus Pvt. Ltd., a company governed under the Companies Act, 1956 having its registered office at 7th Floor, Tower B, DLF Cyber Green DLF Cyber City, Gurgaon, Haryana-122002 (hereinafter referred to as “Agency”)." },
      { k: "p", t: "CCIPL and the Agency may hereinafter be collectively referred to as “Organiser”, as and where applicable." },
      { k: "p", t: "Firefox and Gully Lab may hereinafter be collectively referred to as “Gratification Partner”, as and where applicable." },
    ],
  },
  {
    n: 3,
    title: "Deemed acceptance of terms and conditions",
    blocks: [
      { k: "p", t: "Entry and participation in this Promotion will be deemed as an unconditional and an unequivocal acceptance of these Terms, including any modifications, revisions, and amendments thereto. The decisions of CCIPL shall be final and binding on the Participants in all matters related to the Promotion. Further, the Participants recognize that these Terms may be modified by CCIPL from time to time without any prior/public notice by posting the applicable terms and conditions on the Promotion Platform. CCIPL also reserves the right to cancel or terminate the Promotion at any stage without assigning any reasons whatsoever. Successfully entering the Promotion and winning a Prize* is subject to all requirements set forth herein." },
    ],
  },
  {
    n: 4,
    title: "Promotion Period",
    blocks: [
      { k: "p", t: "This Promotion will commence at 00:00:00 hrs Indian Standard Time (“IST”) on 3rd September 2026 (“Start Date”) and will continue until 20th October 2026 11:59:59 pm IST (“End Date”) (“Promotion Period”). Any entries received outside the Promotion Period shall not be eligible for the Prize(s) and shall not be carried forward to any other promotional scheme ahead." },
      { k: "p", t: "Stock of The Coca-Cola Company Products without the Promotion offer will also be available across India." },
      { k: "p", t: "Further, certain stock of The Coca-Cola Company Products containing the Promotion offer may be available before the Promotion Period or may continue to be available even after the Promotion Period. However, prospective Participants understand and agree that they will not be permitted to participate in the Promotion before commencement of the Promotion Period and after the expiry of the Promotion Period and further, agree not to raise any claim or complaint against CCIPL, its affiliates or its agents in this respect." },
    ],
  },
  {
    n: 5,
    title: "Eligibility",
    blocks: [
      { k: "p", t: "Subject to the criteria of Promotion Territory, entry and participation in this Promotion is open to individuals who satisfy each of the following criteria (“Eligible Persons”):" },
      { k: "li", t: "i. Must have attained 18 (eighteen) years of age." },
      { k: "li", t: "ii. Possess a valid mobile phone number registered with an active SIM Card." },
      { k: "li", t: "iii. Bear a good moral character and have not been implicated or named in any legal proceedings (either civil or criminal)." },
      { k: "li", t: "iv. Are not management, employees, directors or contractors, or the family of the management, employees, directors or contractors of CCIPL, their related entities or other agencies, firms or companies associated with or related to the Promotion (including suppliers of Prizes)." },
      { k: "p", t: "Please note that any entry received from states other than the Promotion Territory shall be declared as null and void and shall not be taken into consideration for determining the Winners of the Prize*." },
      { k: "p", t: "For the sake of clarity, this Promotion is not open to Non-Resident Indians (NRIs), Overseas Citizens of India (OCIs) and Persons of Indian Origin (PIOs)." },
      { k: "p", t: "Eligible Persons participating or seeking to participate in the Promotion shall individually be referred to as “Participant” and collectively as “Participants”." },
      { k: "p", t: "If any Eligible Person has listed his/her phone numbers on the National Do Not Call Registry (“NDNC Registry”), he/she shall de-register from the NDNC Registry prior to participating in the Promotion, till the completion of the Promotion (including availing of the Prize* (if applicable) under the Promotion). Such persons agree not to make any claim or raise any complaint whatsoever against CCIPL in this respect. Please note that persons intending to participate in the Promotion who have not de-registered themselves from the NDNC Registry shall also have no right to make any claim or raise any complaints against CCIPL, if they do or do not receive any call or SMS with respect to their application, participation and all other matters pertaining to the Promotion." },
      { k: "p", t: "By participating in the Promotion, each Participant hereby agrees to receive:" },
      { k: "li", t: "i. details and information on this Promotion, on their respective mobile phones, through SMS or voice calls, WhatsApp, during the entire tenure of the Promotion." },
      { k: "li", t: "ii. updates and announcements concerning CCIPL’s products and promotions, on their respective mobile phones (through SMS or voice calls or WhatsApp) and Email Ids. (“Marketing Communication”)" },
      { k: "p", t: "The Participant may opt-out of receiving Marketing Communication from CCIPL at any time by emailing or calling, using the contact information listed below. In such a request, the Participant must indicate that he/she wishes to stop receiving Marketing Communication from CCIPL." },
      { k: "p", t: "Email: indiahelpline@coca-cola.com" },
      { k: "p", t: "Consumer Helpline: 1800-208-2653" },
      { k: "p", t: "Timings: 9:00am–9:00pm (Mon-Sat); 9:00am–6:00pm (Sun)" },
      { k: "p", t: "The Participant hereby agrees that he/she has read and understood the Privacy Policy mentioned on the Promotion Website and provides his/her unconditional consent to collection of his/her personal information namely Name, Mobile Number, Email ID, Address and Location. Further, the Participant hereby provides his/her consent for storage and processing of his/her personal information collected for the purposes of sending communication including but not limited to Marketing Communication." },
    ],
  },
  {
    n: 6,
    title: "Participating in the Promotion",
    blocks: [
      { k: "p", t: "The Participant can participate subject to the following terms:" },
      { k: "li", t: "1. Click the advertisement related to this promotion on Official Social Media Handles of CCIPL to visit the Platform or visiting the Thunder Zone landing page at http://thunder-zone.coke2home.com.", link: { text: "http://thunder-zone.coke2home.com", href: THUNDER_ZONE_URL } },
      { k: "li", t: "2. Register on the Platform by providing the required details. A link to these Terms & Conditions and the Privacy Policy will be made available on the Platform. By accepting these terms, Participants are deemed to have consented to the Terms and Conditions, and to the collection, storage and processing of their personal information as per the Privacy Policy provided therein." },
      { k: "li", t: "3. Click on “Play Game” and the Participant shall be eligible to play the Thums Up Thunder Trail reflex-based game." },
      { k: "li", t: "4. Winners are determined daily based on their position on the leaderboard. The leaderboard is frozen each day at 00:00 hrs IST to declare winners of previous day. A fresh leaderboard starts for the next day." },
      { k: "li", t: "5. Top twenty-two (22) Participants on the leaderboard per day shall win* the Prize(s) as per Clause 7." },
      { k: "li", t: "6. Winners will receive a digital card containing a voucher code and expiry via the Platform that can be used on the respective partner's website (Gully Labs or Firefox, as applicable) to collect the Prize(s) as per Clause 7." },
      { k: "li", t: "7. Additional terms and conditions of the partner (Gully Labs or Firefox) may apply on the collection of Prize* using the Digital Card on the partner's website." },
      { k: "li", t: "8. Once a Participant wins any Prize* during the Promotion Period, the Participant shall not be eligible to win* any further Prizes for the remainder of the Promotion Period." },
      { k: "sub", t: "Rules of the Thunder Trail Game:" },
      { k: "li", t: "• Participation is personal to each participant, and a participant may hold only one account. Creating or using multiple accounts to gain an advantage is prohibited and may result in disqualification." },
      { k: "li", t: "• All days, resets, deadlines, and winner determinations operate on Indian Standard Time (IST), with each campaign day running from 12:00 AM IST to 11:59:59 PM IST. The organiser reserves the right to extend, shorten, suspend, or withdraw the Game at any time, subject to applicable law." },
      { k: "sub", t: "How to Play:" },
      { k: "li", t: "o Hit ‘Tap to Start’ on the Thunder Trail game home screen to enter the game." },
      { k: "li", t: "o Boxes travel toward the participant along a single lane, each displaying a symbol and a directional arrow. The participant must read both and respond with the correct swipe (on mobile) or arrow key (on desktop). Each session begins with three units of Life, and a wrong response or a missed box costs one unit of Life. The session ends when Life reaches zero." },
      { k: "li", t: "o To score, swipe at Scoring boxes coming towards you in the direction indicated by arrows next to the boxes. Scoring boxes: (1) Thunderboxes indicated by Lightning bolts, Thums Up logo or Thums Up cans. (2) Boxes with Firefox bicycles or Gully Labs shoes icons on them." },
      { k: "li", t: "o Get more 'Lives' by swiping correctly on the Life boxes (indicated by 'heart' icons)." },
      { k: "li", t: "o For The Trap Box, indicated by a red X mark, the participant must swipe in any direction other than the arrow's direction and following the Trap Box arrow or missing the box costs one unit of Life." },
      { k: "li", t: "o Any wrong swipe reduces your 'Lives' by 1. You start with 3 Lives and the game ends when Lives remaining are 0." },
      { k: "li", t: "o Scoring: Thunder Box = +15 pts, Gully Labs / Firefox Bicycle Box = +50 pts, Heart Box = +1 Life. Your highest score of the day counts on the leaderboard." },
      { k: "li", t: "• Each participant is permitted a maximum of five plays per IST day, and unused plays do not carry forward to the next day. A play is counted as used once a session begins (after the \"GO\" countdown), and a play is consumed and not refunded if the participant quits, loses all Life, closes the application, refreshes the page, or loses network connection during a session. The daily play count resets at 00:00 hrs IST, and once all five plays are used, the Game is locked until the next reset." },
      { k: "li", t: "• A participant's leaderboard standing for a given day is determined by their single best session score that day, and a new session score updates the standing only if it exceeds the participant's existing best for that day. The leaderboard ranks participants by their best daily session score and resets at 00:00 hrs IST each day; scores do not carry forward between days. Where two participants have an equal score, the participant who achieved it earlier in the day ranks higher. A session that crosses midnight IST is counted toward the IST day on which it ends. The organiser's records of scores, ranks, timestamps, and winners are final and binding." },
      { k: "li", t: "• To be eligible for a prize* on any day, a participant must score at least 500 points in a single session on that day. This threshold may be adjusted by the organiser, and the threshold in effect at the time of determination shall apply. Winners are determined automatically at the midnight IST snapshot, based on rank among eligible participants; there is no lucky draw or manual selection." },
      { k: "li", t: "• Each participant may win* only one prize* for the entire Promotion Period. Once a participant wins any prize* on any day, they are permanently excluded from all subsequent prize* pools. Such participants may continue to play within the daily play limit, but their scores will no longer appear on the leaderboard or be considered for prizes. Prizes are non-transferable, non-exchangeable, and cannot be redeemed for cash or any alternative." },
      { k: "li", t: "• Winners receive their Prize* as digital card containing a voucher code and expiry displayed directly within the Platform — in the win* notification, in My Rewards, and in their profile. An SMS notification is also sent to each winner on the day they win*, with no further reminders issued; participants are responsible for keeping their registered mobile number active and accurate. Digital Cards are used on the respective brand's page (Firefox or Gully Labs) via the \"Claim Your Prize\" link, and Digital Card usage, validity, delivery, and all associated terms are governed by the issuing Gratification Partner. The Organiser is not responsible for any issues arising during Prize* collection and/or claiming on the Gratification Partner platforms. The Winners are responsible for keeping the digital card containing the voucher code confidential, and the Organiser is not liable for any loss arising from a digital card being shared or otherwise compromised. Digital cards are never included in any shared or social-media image." },
      { k: "li", t: "• Any attempt to manipulate scores, exploit defects, use bots, automation, scripts, or multiple accounts, or otherwise interfere with the fair operation of the Game, is strictly prohibited. The Organiser may, at its sole discretion and without prior notice, disqualify any participant, void any score, or revoke any Prize* where fraud, abuse, or breach of these Terms is suspected." },
      { k: "li", t: "• The Game is provided on an \"as is\" and \"as available\" basis, and the organiser does not warrant uninterrupted or error-free operation. The Organiser is not liable for lost plays, lost scores, missed Prizes, or non-receipt of notifications arising from device issues, network failure, application closure, page refresh, or any other factor outside its reasonable control. To the maximum extent permitted by law, the organiser's total liability in connection with the Game shall not exceed the value of the prize* the participant is entitled to, if any." },
      { k: "li", t: "• Participation involves the processing of the Participant(s) registered details and gameplay data in accordance with the Platform's Privacy Policy. Participants consent to the display of their username (automatically generated basis a random combination of Participant(s) first name and a few digits of Participant(s) mobile number) on the in-game leaderboard and winners list." },
      { k: "sub", t: "Additional Terms" },
      { k: "li", t: "(i) Digital Cards must be used to claim the Prize* on the Gratification Partner's platform latest by 30 November 2026 (“Claim Window”). Any Prize* not claimed within the Collection Window will be forfeited." },
      { k: "li", t: "(ii) All earned Prize(s) will be visible under the ‘My Rewards' Section on the Platform." },
      { k: "li", t: "(iii) Any Prize* not claimed within the Claim Window will be forfeited." },
      { k: "li", t: "(iv) Participants have a daily cap of 5 plays that reset midnight IST but may play the game any number of times during Promotion Period to improve their leaderboard position; however, once a Participant wins a Prize*, they shall not be eligible to win* any further Prizes during the Promotion Period." },
      { k: "li", t: "(v) Winners will be notified via the Platform of the details of the Prize(s) won and instructions on how to claim the Prize* using the Digital Card on the Gratification Partner's website." },
      { k: "li", t: "(vi) Any forfeiture exercised will be binding and final on the participants." },
      { k: "li", t: "(vii) Entry by proxy is not permitted. Participants can only enter in their own name. The Participants shall be solely responsible for any local calls / STD charges applicable by their telecom service providers on the Promotion entries." },
    ],
  },
  {
    n: 7,
    title: "Prizes and Winners",
    blocks: [
      { k: "p", t: "During the Promotion Period, Participants on the basis of their performance on the daily leaderboard as per the Terms of Clause 6, shall get a chance to win* the following prize(s) (“Prize(s)”):" },
      { k: "sub", t: "Daily Prize(s) (Once per mobile number during the Promotion Period determined daily at 00:00 hrs IST based on leaderboard ranking):" },
      { k: "li", t: "I. Special Edition Thums Up® x Firefox BMX Bicycle: Top 2 ranked Participants on the daily leaderboard shall each win* one (1) Special Edition Thums Up® X Firefox BMX Bicycle. Winners will receive a Digital Card on the Platform, which can be used to claim the bicycle from the Firefox (Gratification Partner) website." },
      { k: "li", t: "OR" },
      { k: "li", t: "II. Special Edition Thums Up® X Gully Labs Shoes: Participants ranked 3rd to 22nd on the daily leaderboard shall each win* one (1) pair of Special Edition Thums Up® X Gully Labs Shoes. Winners will receive a Digital Card on the Platform, which can be used to claim the shoes from the Gully Labs (Gratification Partner) website." },
      { k: "p", t: "The exact design, model, variant, colour, size, and specifications of the Firefox BMX Bicycle and Gully Labs Shoes shall be subject to availability and as communicated by the respective Gratification Partner (Firefox and Gully Labs) at the time of claiming the Prize*. The Organiser shall not be responsible or liable if the Winner is unable to obtain the Prize* in the design, model, variant, colour, size, or specifications of their choice, and the Winner agrees to accept the Prize* in such design, model, variant, colour, size, or specifications as may be available at the time of claiming the Prize* from the respective Gratification Partner." },
      { k: "sub", t: "Additional Terms for Prizes:" },
      { k: "li", t: "1. Winners shall receive a Digital Card on the Platform which can be used to claim the Prize* from the respective Gratification Partner’s platform (Firefox or Gully Labs, as applicable)." },
      { k: "li", t: "2. All tax liabilities and related statutory compliances, if any, arising under applicable laws in relation to the distribution of the Prize(s), including any obligation to deduct or deposit tax at source (TDS), shall be the sole responsibility of the Gratification Partner. CCIPL shall have no responsibility or liability whatsoever in this regard." },
      { k: "li", t: "3. Winners must visit the Gratification Partner’s website and follow the requisite process as specified on the Gratification Partner's platform to claim their Prize*." },
      { k: "li", t: "4. Digital Cards must be used to claim the Prize* within the Claim Window specified in Clause 6. Failure to collect within this period will result in forfeiture of the Prize*." },
      { k: "li", t: "5. The delivery and fulfilment of Prizes shall be subject to the respective Gratification Partner's (Firefox or Gully Labs) terms and conditions and privacy policy as available on their respective websites." },
      { k: "li", t: "6. Any shipping or delivery charges, customs duties, taxes or other incidental costs associated with the delivery of the Prize* may be borne by the Winner as per the Gratification Partner's terms." },
      { k: "li", t: "7. Once a Participant wins any Prize*, they are excluded from winning any further Prizes during the Promotion Period." },
      { k: "p", t: "Any requirements of warranty, exchange, or return of the Prize* shall be governed by the respective Gratification Partner’s (Firefox or Gully Labs) standard warranty and return terms applicable to the product." },
    ],
  },
  {
    n: 8,
    title: "Selecting and contacting Eligible Winners",
    blocks: [
      { k: "li", t: "(i) The Participants will be eligible to receive the Prize* subject to the Terms detailed herein and based on their leaderboard ranking." },
      { k: "li", t: "(ii) Winners will be selected based on their skill and performance in the Thums Up Thunder Trail game leaderboard. The leaderboard rankings are determined daily at 00:00 hrs IST. Winners are selected based on their position on the leaderboard." },
      { k: "li", t: "(iii) The Participants acknowledge not to raise any claim or complaint against CCIPL due to technical failure or any other causes beyond the control of CCIPL." },
      { k: "li", t: "(iv) Prizes once awarded cannot be replaced under any circumstances." },
    ],
  },
  {
    n: 9,
    title: "Conditions relating to the Prize*",
    blocks: [
      { k: "li", t: "(i) CCIPL shall not be held responsible for any deficiency, defect, inadequacy, or irregularity in the Prize(s)." },
      { k: "li", t: "(ii) The Winner(s) may not exchange or assign the Prizes and shall not be entitled to any compensation whether in cash or kind from CCIPL." },
      { k: "li", t: "(iii) No portion of the Prizes offered under the Promotion is redeemable for cash or kind from CCIPL. The Prizes are also not refundable or transferable and cannot be exchanged." },
      { k: "li", t: "(iv) No Prize* will be awarded if the information presented by the Participant(s) at the time of entering the Promotion, or at any subsequent stage is factually incorrect." },
      { k: "li", t: "(v) In the event of death of the Winner, no claim from the nominee or his/her legal heirs of the Winner shall be entertained for receiving the Prize*." },
      { k: "li", t: "(vi) Prize* shall be provided to the Winners on an \"as-is basis\" and without any warranty or guarantee concerning the quality, suitability or comfort, and CCIPL and/or its associates, affiliates and/or its management, directors, officers, agents, representatives shall not be responsible for or liable (including but not limited to the product and service liabilities) for deficiency and/or defect of any product/service and/or the Prize* or for any kind of consequential damages/loss, in any manner whatsoever. The guarantee and warranty of the Prizes shall be transferred to the Winners as received from the Manufacturer / Distributor." },
      { k: "li", t: "(vii) If a Participant has any grievance with respect to the Prize*, he/she may directly contact the manufacturer." },
      { k: "li", t: "(viii) The image of the Prize* depicted on the press ads/posters/TVC's/pack shots etc. are for illustrative purposes only and the actual Prize* may vary from the depiction made." },
      { k: "li", t: "(ix) It is to be noted that in the event the Winner does not take the Prize* in the time and manner stipulated, then the Prize* shall be forfeited by the Winner and cash or any monetary benefits in kind shall not be awarded in lieu of the Prize*. Prizes must be taken as offered and cannot be varied." },
      { k: "li", t: "(x) Special Conditions for Prizes: (a) The Winner must comply with all terms and conditions of the respective Gratification Partner (Firefox or Gully Labs) to collect the Prize* using the Digital Card; (b) Any size, design, or specification preferences must be communicated during the collection process on the Gratification Partner’s website, subject to availability; and (c) CCIPL shall not be responsible for any issues arising from the collection process on the Gratification Partner’s website." },
    ],
  },
  {
    n: 10,
    title: "Publicity",
    blocks: [
      { k: "p", t: "The Participants undertake and irrevocably and unconditionally permit CCIPL to cover the Promotion through various media including newspapers, radio, television including news and other channels, internet, point of sale materials, etc., and shall not raise any objection, protest, or demur whatsoever to such coverage or in this regard. Further, the Participants also understand and agree that their responses may be publicised as part of this Promotion." },
      { k: "p", t: "The Winners must, at the request of CCIPL, participate in all promotional activity (such as publicity and photography) surrounding the winning of the Prize*, free of charge, and they consent to CCIPL using their name and image in all promotional materials." },
    ],
  },
  {
    n: 11,
    title: "Intellectual Property",
    blocks: [
      { k: "p", t: "All right, title, and interest, including but not limited to the Intellectual Property Rights, in the promotional material(s), and in any and all responses received, or other materials created during or for the Promotion, as a part of the Promotion or otherwise, shall vest solely and exclusively with CCIPL at all times. CCIPL or any person or entity permitted by CCIPL in this regard shall be entitled to use any information in connection with the entry in any media for future promotional, marketing, publicity and any other purpose, without any permission and or payment to the Participant. CCIPL may use the material in any medium in any reasonable manner it sees fit. Copyright in any such material remains the sole property of CCIPL." },
    ],
  },
  {
    n: 12,
    title: "General Conditions",
    blocks: [
      { k: "sub", t: "General Terms and Conditions:" },
      { k: "li", t: "• Each Participant represents and warrants that he/she is legally competent to enter into binding contracts under applicable laws. By taking part and/or entering into the Promotion the Participant warrants that all information provided by Participant regarding Participant's name, age, state, city, address, phone number, etc., is true, correct, accurate and complete." },
      { k: "li", t: "• The decision of the Organiser, as regards the selection of winners and distribution of the prizes shall be final, subject only to CCIPL‘s approval. No correspondence or any other claims whatsoever, in this regard will be entertained." },
      { k: "li", t: "• No queries, claims, dispute, complaints or grievances shall be entertained by the Organiser after 30 days from the date of the closure of the Promotion." },
      { k: "li", t: "• The prize* cannot be exchanged and is not transferable and cannot be converted into cash." },
      { k: "li", t: "• The Agency shall provide the prize* on an \"as-is basis\" and without any warranty or guarantee concerning the quality, suitability or comfort, and CCIPL and/or its associates, affiliates and/or its management, directors, officers, agents, representatives shall not be responsible for or liable (including but not limited to the product and service liabilities) for deficiency and/or defect of any product/service and/or the prize* or for any kind of consequential damages/loss, in any manner whatsoever." },
      { k: "li", t: "• CCIPL reserves the right to change, defer, alter or cancel this Promotion in part or full, or change any or all of the terms and conditions that are applicable, without giving prior intimation/notice of any kind and will not be liable for any consequential losses/damages. Any decision of CCIPL in this regard and in general with respect to this Promotion and the terms and conditions thereto shall be final, binding and non-contestable." },
      { k: "li", t: "• Nothing contained herein amounts to a commitment or representation by CCIPL to conduct further Promotion." },
      { k: "li", t: "• CCIPL reserves the right to change any details of the Promotion, including but not limited to amending these terms and conditions, the type of Promotion, submission mechanism, eligibility criteria, term of the Promotion, and the prizes for the Promotion. CCIPL reserves the right to amend, temporarily suspend or withdraw the Promotion in its absolute discretion provided that CCIPL shall not exercise this right unreasonably." },
      { k: "li", t: "• CCIPL shall not be liable to award/provide the prize(s) and/or declare the winners of the prizes of the Promotion due to any cause beyond its reasonable control or foresight, including but not limited to, act of god, insurrection or civil disorder, religious strife, war or military operations, terrorist act, partial or total strikes, either internal or external, lock-out, epidemic, blockage of means of transport or of supplies, national or local emergency, earthquake, fire, storm, flood, water damage, governmental, regulatory or legal restrictions, acts or omissions of persons for whom CCIPL is not responsible." },
      { k: "li", t: "• The decision of CCIPL shall be final in all regards and no communication shall be entertained in this regard. None of the provisions of these Terms and Conditions shall be deemed to constitute a partnership or agency between any Participant and CCIPL and the Participant shall not have the authority to bind CCIPL in any manner whatsoever." },
      { k: "li", t: "• CCIPL or any of its respective officers/employees/directors shall not be responsible for delayed, lost, mutilated, corrupted or illegible documents etc." },
      { k: "li", t: "• The Organiser shall not be liable to perform any of its/their respective obligations under the Promotion or in respect of the prize* where it is unable to do so as a result of circumstances beyond its/their control in the nature of fire, explosions, natural calamities, state emergency, riots, or any other Force Majeure condition, etc., and shall not be liable to compensate the Participant in these circumstances." },
      { k: "li", t: "• The Organiser shall not be accountable/liable for any disruptions/stoppages/interruptions or cancellation of the Promotion due to any government restrictions." },
      { k: "li", t: "• Failure to exercise or delay in exercising a right or remedy provided hereunder or by law does not constitute a waiver of the right or remedy or waiver of other rights or remedies on the part of The Organiser." },
      { k: "li", t: "• The Organiser accepts no responsibility for late, lost, incomplete, incorrectly submitted, delayed, illegible, corrupted or misdirected entries, loss of SMS, loss of internet connectivity, unique codes, documents, demand drafts, claims or correspondence whether due to error, omission, alteration, tampering, unauthorized data hacking, deletion, theft, destruction, virus attack, transmission interruption, communications failure, hardware failure or otherwise. The Organiser shall not be liable for any consequences of user error including (without limitation) costs incurred." },
      { k: "li", t: "• If a Participant is dissatisfied with the Promotion or the Promotion rules and/or any content or any requirements of the Promotion form, the materials available related thereto, or with these terms and conditions, his/her sole and exclusive remedy is to not participate in the Promotion." },
      { k: "li", t: "• If a person chooses to access the Promotion Website from outside India, he/she shall do so on his/her own initiative and shall be responsible for compliance with applicable local laws of the country." },
      { k: "li", t: "• The operational part of the scheme like redemption of prize* & dispatches shall be managed by the Agency; However, promotional product will be distributed through CCIPL Distributor/dealer." },
      { k: "li", t: "• The participation in the Promotion is purely voluntary and the same shall be construed as an acceptance of the terms and conditions stipulated herein." },
      { k: "sub", t: "Release and Limitations of Liability:" },
      { k: "li", t: "(i) CCIPL, the Agency and the Logistics Partner shall under no circumstances be liable, whether jointly or severally, for any loss or damage suffered or sustained (including but not limited to consequential loss), including for personal injury or property damage suffered or sustained, as a result of acceptance of any prize*." },
      { k: "li", t: "(ii) By entering the Promotion, the Participant hereby releases from and agrees to indemnify CCIPL, and/or any of its respective officers/employees from and against all liability, cost, loss or expense arising out of acceptance of the prize* or participation in the Promotion including (but not limited to) personal injury and damage to property and whether direct, indirect, consequential, foreseeable, due to some negligent act or omission, or otherwise." },
      { k: "li", t: "(iii) The Organiser accept no liability, whether jointly or severally, for any errors or omissions, whether on behalf of itself, Agency or third parties in relation to the prizes." },
      { k: "li", t: "(iv) The Participant shall be solely responsible for any consequences which may arise due to his/her participation in the Promotion by conducting an illegal act. Participant also undertakes to indemnify CCIPL and/or the Agency and their respective officers, directors, employees and agents on the happening of such an event (including without limitation cost of attorney, legal charges etc.) on full indemnity basis for any loss/damage suffered by The Organiser on account of such act on the part of the Participant." },
      { k: "li", t: "(v) In consideration of CCIPL allowing the Participant(s) to take part in the Promotion, to the maximum extent permitted by law, the Participant(s) waive and release each and every right or claim, all actions, causes of actions (present or future) each of them has or may have against CCIPL, its respective agents, directors, officers, business associates, group companies, sponsors, employees, or representatives for all and any injuries, accidents, or mishaps (whether known or unknown) or (whether anticipated or unanticipated) arising out of the Promotion or related to the Promotion or the prize* of the Promotion." },
      { k: "sub", t: "Additional General Terms and Conditions" },
      { k: "li", t: "o This Promotion is not available to employees, of the Organiser, its clients or agencies and their immediate families." },
      { k: "li", t: "o Any costs associated with entering the Promotion, including accessing the Promotion Website, are the responsibility of each Participant. Also, regular call and message rates will apply as per the consumer telecom operator in their respective circles." },
      { k: "li", t: "o The Agency is acting as an executing agency for this Promotion and holds no legal and financial liability on unclaimed Prize(s), incentives, etc. beyond the applicable period of the Promotion." },
      { k: "li", t: "o This Promotion is subject to promotional availability and government regulations." },
      { k: "li", t: "o The Organiser reserves the right to change the terms and conditions of this scheme, including extending, withdrawing, or discontinuing the same without notice, without assigning any reason, at their sole discretion and without any liability." },
      { k: "li", t: "o If this promotion is interfered with in any way or is not capable of being conducted as reasonably anticipated due to any reason beyond the reasonable control of the Organiser, including but not limited to technical difficulties, unauthorized intervention or fraud, the Organiser reserves the right, in its sole discretion, to the fullest extent permitted by law (a) to invalidate any customer; or (b) subject to any written directions from a regulatory authority, to modify, suspend, terminate or cancel the promotion, as appropriate." },
      { k: "li", t: "o The Organiser is not responsible for any problems or technical malfunction of any telephone or network or lines, servers or providers, computer equipment, software, technical problems or traffic congestion on a mobile network, or any combination thereof, or any other technical failures including any damage to Participant's or any other person's mobile handset or computer related to, or resulting from, participation in this Promotion or the downloading of any materials related to this Promotion." },
      { k: "li", t: "o If for any reason this Promotion is not capable of running as planned because of infection by computer virus, bugs, tampering, unauthorized intervention, technical failures or any other causes beyond the reasonable control of the Agency which corrupt or affect the administration, security, fairness, integrity or proper conduct of this Promotion, the Agency or CCIPL reserves the right in its sole discretion to cancel, terminate, modify or suspend the Promotion, subject to any written directions made under applicable State or Territory legislation." },
      { k: "li", t: "o Caution: Any attempt to deliberately damage the Agency’s Promotion Website or the information on the Promotion Website, to cause malicious damage or interference with the normal functioning of the Promotion Website, or to otherwise undermine the legitimate operation of this Promotion may be a violation of criminal and civil laws and should such an attempt be made, whether successful or not, the Agency reserves the right to seek damages to the fullest extent permitted by law. If the Agency suffers loss or incurs any costs in connection with any breach of these Terms or any other legal obligation by a Participant, the Participant agrees to indemnify the Agency for those losses, damages, and costs." },
      { k: "li", t: "o The Agency/Logistic Partner, its clients, agents, and distributors accept no responsibility, financial or otherwise for the misuse of the Prize(s) and are not liable for any personal loss or injury and cannot be held responsible for any disagreement concerning quality/availability of the Prize(s)." },
      { k: "li", t: "o The Agency/the Logistic Partner, its clients, agents, and distributors cannot replace any lost, stolen or damaged Prize(s) and reserve the right to withdraw or amend any details and/or prices without notice." },
    ],
  },
  {
    n: 13,
    title: "Release and Limitations of Liability",
    blocks: [
      { k: "li", t: "(i) By entering the Promotion, the Participants hereby release from and agree to indemnify CCIPL, and/or any of their respective officers/employees from and against all liability, cost, loss or expense arising out of acceptance of the Prize* or participation in the Promotion including (but not limited to) personal injury and damage to property and whether direct, indirect, consequential, foreseeable, due to some negligent act or omission, or otherwise." },
      { k: "li", t: "(ii) CCIPL accept no liability, whether jointly or severally, for any errors or omissions, whether on behalf of themselves or third parties in relation to the Prizes. CCIPL, and any of their respective parent companies, subsidiaries, affiliates, directors, officers, professional advisors, employees and agencies will not be responsible for any late, lost, misrouted, or distorted or damaged transmissions or entries." },
      { k: "li", t: "(iii) The Participant(s) shall be solely responsible for any consequences which may arise due to their participation in the Promotion by conducting an illegal act. Participant(s) also undertakes to indemnify CCIPL and their respective officers, directors, employees and agents on the happening of such an event (including without limitation cost of attorney, legal charges etc.) on full indemnity basis for any loss/damage suffered by CCIPL on account of such act on the part of the Participant. Participant(s) hereby agree to indemnify, defend and hold harmless CCIPL in case of any loss or liability (including but not limited to liabilities, judgments, damages, losses, fines and penalties, claims, costs and expenses such as attorneys’ fees and expenses) or any other loss associated with, arising out of or incidental to their ineligibility to participate, any untoward, rash or negligent act on their part, or non-compliance or alleged non-compliance with these Terms, any other rules, regulations, directives (whether written or verbal) issued by CCIPL from time to time, during the Promotion." },
      { k: "li", t: "(iv) To the fullest extent permitted by law, in no event will CCIPL or any of its officers, servants, employees, representatives and/or agents (including without limitation, any third party service providers that CCIPL may engage for purposes of the Promotion), be liable for any loss or damages (including, without limitation loss of income, profits or goodwill, indirect, incidental, consequential, exemplary, punitive or special damages of any party including third parties) howsoever arising whether in contract, tort, negligence or otherwise, in connection with the Promotion and/or the Promotion Prizes, even if CCIPL has been advised of the possibility of such damages in advance, and all such damages are expressly excluded. The Participant shall indemnify, defend, and hold CCIPL harmless in the event of there being any third party/entity/organization claims arising from or related to his/her participation in the Promotion. In no event shall CCIPL and be liable to any Participant for acts or omissions arising out of or related to the Promotion or his/her participation in the Promotion." },
      { k: "li", t: "(v) In consideration of CCIPL allowing the Participant(s) to take part in the Promotion, to the maximum extent permitted by law, the Participant(s) waive and release each and every right or claim, all actions, causes of actions (present or future) each of them has or may have against CCIPL, its respective agents, directors, officers, business associates, group companies, sponsors, employees, or representatives for all and any injuries, accidents, or mishaps (whether known or unknown) or (whether anticipated or unanticipated) arising out of the Promotion or related to the Promotion or the Prizes of the Promotion." },
    ],
  },
  {
    n: 14,
    title: "Dispute",
    blocks: [
      { k: "li", t: "(i) The courts of competent jurisdiction at Gurgaon shall have exclusive jurisdiction to determine any and all disputes arising out of, or in connection with, the Promotion." },
      { k: "li", t: "(ii) Participation in the Promotion is unauthorized in any jurisdiction that does not give effect to all provisions of these Terms, including without limitation, this clause." },
      { k: "li", t: "(iii) Further all issues and questions concerning the construction, validity, interpretation and enforceability of these Terms, or the rights and obligations of the Participants and/or CCIPL and/or partners of this Promotion, shall be governed and construed in accordance with the laws of the Republic of India." },
    ],
  },
];
