/*
  data.js — all the made-up content for the ACCA demo.
  Every club, person, review and number here is invented. Change anything you like.
*/

// ---- Settings you might want to change ----
const SETTINGS = {
  appName: "ACCA",
  platformFeeRate: 0.05,   // ACCA's cut of membership fees (0.05 = 5%). Change it here only.
  promoteFee: 30,          // S$ per month for "Promote my club"
  timeZone: "Asia/Singapore"
};

/*
  Club photos are free stock photos from Pexels (pexels.com, free to use).
  Each club has a "photo" number. If a photo can't load (e.g. no internet),
  the app shows a simple drawing of the sport instead.
*/
function photoUrl(id, w, h) {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${w}&h=${h}`;
}
// Photo used for new groups, by sport
const SPORT_PHOTOS = {
  "Running": 8556686, "Pickleball": 37661179, "Ultimate Frisbee": 7551437, "HYROX": 40279402,
  "Dragon Boat": 32354223, "Netball": 31013869, "Underwater Hockey": 8688158, "Roundnet": 22764387,
  "Sepak Takraw": 11090560, "Floorball": 29804128, "Other": 7551423
};

/*
  Each sport has:
  color  – its soft main colour (sport button dot, illustration details)
  soft   – a very light tint (sport button background)
  ground – the colour of its court / track / water in the illustration
*/
const SPORTS = {
  "Running":           { color: "#D9895F", soft: "#F7E6DA", ground: "#E7A57F" },
  "Pickleball":        { color: "#6FAE84", soft: "#E1EFE4", ground: "#8CC29D" },
  "Ultimate Frisbee":  { color: "#8DB46C", soft: "#E8F0DC", ground: "#A7C98A" },
  "HYROX":             { color: "#C97B78", soft: "#F5E2E0", ground: "#D9C7BE" },
  "Dragon Boat":       { color: "#5FA3BF", soft: "#DDEDF3", ground: "#8EC3D6" },
  "Netball":           { color: "#9A88CC", soft: "#ECE7F7", ground: "#B9AADF" },
  "Underwater Hockey": { color: "#4FA9A2", soft: "#DAF0EE", ground: "#86CBC4" },
  "Roundnet":          { color: "#D2AC3F", soft: "#F7EFD3", ground: "#B5CF8E" },
  "Sepak Takraw":      { color: "#D68AA2", soft: "#F7E3EA", ground: "#E7B4C3" },
  "Floorball":         { color: "#7C93CF", soft: "#E3E9F7", ground: "#A9B9E2" },
  "Other":             { color: "#B39B78", soft: "#F1EADF", ground: "#CDBB9E" }
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEVELS = ["Beginner", "All levels", "Intermediate", "Advanced"];
const AREAS = [
  "Bedok", "Bishan", "Bukit Timah", "Buona Vista", "Clementi", "East Coast",
  "Hougang", "Jurong East", "Kallang", "Marina Bay", "Paya Lebar", "Punggol",
  "Queenstown", "Tampines", "Tanjong Pagar", "Toa Payoh", "Woodlands"
];
const PRICES = [
  { id: "free", label: "Free", test: f => f === 0 },
  { id: "u40", label: "Under S$40", test: f => f > 0 && f < 40 },
  { id: "40-80", label: "S$40–80", test: f => f >= 40 && f <= 80 },
  { id: "80+", label: "S$80+", test: f => f > 80 }
];

/*
  Join types:
  open     – join straight away (pay first if there's a fee)
  approval – the organiser approves you first, then you pay
  trial    – come to a trial; once you pass and they accept you, you pay
*/
const JOIN_TYPES = {
  open:     { label: "Open club",     button: "Join now",          blurb: "Anyone can join straight away." },
  approval: { label: "Approval club", button: "Request to join",   blurb: "The organiser says yes first, then you pay." },
  trial:    { label: "Trial club",    button: "Request a trial",   blurb: "Come to a trial session. If it's a fit, they'll accept you, then you pay." }
};

/*
  One object per club.
  fee: monthly fee in S$ (0 = free)
  vibe: 0 = very casual … 100 = very competitive
  members: how many members the club has (a sample member list is made from this)
  sessions: day + 24-hour start/end time, so the app can work out the next session
*/
const CLUBS = [
  {
    id: "marina-dawn-runners", photo: 8556686, name: "Marina Dawn Runners", sport: "Running",
    area: "Marina Bay", fee: 25, level: "All levels", type: "open", members: 38, years: 6, promoted: true,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 12, vibe: 30,
    about: "Sunrise loops around the bay, then kopi. Pace groups from 7:30/km to 5:00/km, so nobody runs alone at the back.",
    sessions: [
      { day: "Tue", start: "06:45", end: "07:45", place: "Merlion Park steps" },
      { day: "Thu", start: "19:00", end: "20:00", place: "Marina Barrage" },
      { day: "Sat", start: "07:00", end: "08:30", place: "Merlion Park steps" }
    ],
    organiser: { name: "Shu Fen L.", intro: "Started this after moving to the CBD and not knowing anyone. Slow coffee, faster legs." },
    coaches: [{ name: "Daniel K.", role: "Head coach", cert: "World Athletics Level 1 coach" }, { name: "Pace leaders", role: "Volunteers", cert: "First-aid trained" }],
    reviews: [
      { name: "Kai", stars: 5, text: "Came alone, got a buddy on the first run. Now I have a Saturday crew." },
      { name: "Aisha", stars: 5, text: "Pace groups mean I never feel like the slowest one." }
    ]
  },
  {
    id: "eastside-tempo", photo: 2002209, name: "Eastside Tempo Crew", sport: "Running",
    area: "Tampines", fee: 0, level: "Intermediate", type: "open", members: 31, years: 3, promoted: false,
    verified: false, certifiedCoach: false, solo: false, soloThisMonth: 2, vibe: 70,
    about: "Free intervals on Wednesdays and a long easy run on Sundays. Best if you can already run 5 km without stopping.",
    sessions: [
      { day: "Wed", start: "19:30", end: "20:45", place: "Tampines stadium track" },
      { day: "Sun", start: "06:30", end: "08:00", place: "Tampines Eco Green" }
    ],
    organiser: { name: "Ravi P.", intro: "Ran my first marathon in 2022. Here to chase PBs with good company." },
    coaches: [{ name: "Volunteer leaders", role: "No formal coaches", cert: "" }],
    reviews: [
      { name: "Wen", stars: 4, text: "Fast crew. Tough intervals, but everyone waits at the end." },
      { name: "Hafiz", stars: 4, text: "Great training. A bit cliquey at first." }
    ]
  },
  {
    id: "dink-drive", photo: 37390157, name: "Dink & Drive Pickleball", sport: "Pickleball",
    area: "Toa Payoh", fee: 40, level: "Beginner", type: "open", members: 34, years: 2, promoted: true,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 15, vibe: 20,
    about: "Never held a paddle? Perfect. Every session starts with a 20-minute drill, then we rotate partners so you meet everyone. Paddles provided for your first month.",
    sessions: [
      { day: "Mon", start: "19:30", end: "21:30", place: "Toa Payoh sports hall, courts 3–6" },
      { day: "Thu", start: "19:30", end: "21:30", place: "Toa Payoh sports hall, courts 3–6" }
    ],
    organiser: { name: "Jasmine T.", intro: "Picked up pickleball during a work slump. Now I host the friendliest courts in Toa Payoh." },
    coaches: [{ name: "Marcus O.", role: "Coach", cert: "Certified pickleball instructor" }, { name: "Jasmine T.", role: "Coach", cert: "Certified pickleball instructor" }],
    reviews: [
      { name: "Priya", stars: 5, text: "Rotating partners = I know half the room after three weeks." },
      { name: "Leon", stars: 5, text: "Very patient coaches. Zero judgement for beginners." }
    ]
  },
  {
    id: "kitchen-line", photo: 37661179, name: "Kitchen Line Social", sport: "Pickleball",
    area: "Jurong East", fee: 35, level: "All levels", type: "approval", members: 22, years: 1, promoted: false,
    verified: false, certifiedCoach: false, solo: false, soloThisMonth: 3, vibe: 35,
    about: "Relaxed Saturday doubles in the west. Courts are split by level. Easiest if you bring a doubles partner. Monthly social after the last session.",
    sessions: [
      { day: "Sat", start: "09:00", end: "12:00", place: "Jurong East community centre" }
    ],
    organiser: { name: "Benjamin W.", intro: "Weekend organiser, weekday accountant. I keep the courts fair and the snacks flowing." },
    coaches: [{ name: "Benjamin W.", role: "Organiser", cert: "" }],
    reviews: [
      { name: "Clara", stars: 4, text: "Chill Saturdays. Bring a partner if you can." },
      { name: "Imran", stars: 5, text: "Love the monthly social." }
    ]
  },
  {
    id: "skyhook-ultimate", photo: 7551437, name: "Skyhook Ultimate", sport: "Ultimate Frisbee",
    area: "Kallang", fee: 30, level: "Beginner", type: "open", members: 36, years: 5, promoted: false,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 9, vibe: 40,
    about: "Ultimate frisbee for complete beginners. Tuesday is skills night, Saturday is pickup games. Mixed-gender, non-contact, big on team spirit.",
    sessions: [
      { day: "Tue", start: "19:30", end: "21:30", place: "Kallang field 2" },
      { day: "Sat", start: "16:00", end: "18:30", place: "Kallang field 2" }
    ],
    organiser: { name: "Nadia R.", intro: "Played at uni, missed it badly. Teaching my first throw is my favourite thing." },
    coaches: [{ name: "Owen T.", role: "Head coach", cert: "Sports coaching Level 1" }],
    reviews: [
      { name: "Jun", stars: 5, text: "Teams are picked fresh each time, so coming solo was easy." },
      { name: "Mel", stars: 4, text: "Exhausting in the best way. Great vibes." }
    ]
  },
  {
    id: "westwind-discs", photo: 7551430, name: "Westwind Discs", sport: "Ultimate Frisbee",
    area: "Clementi", fee: 20, level: "Intermediate", type: "approval", members: 24, years: 4, promoted: false,
    verified: false, certifiedCoach: false, solo: false, soloThisMonth: 1, vibe: 75,
    about: "Fast Friday pickup for players who know the rules and can throw both sides. We enter two social leagues a year.",
    sessions: [
      { day: "Fri", start: "20:00", end: "22:00", place: "Clementi stadium field" }
    ],
    organiser: { name: "Tom H.", intro: "League captain. I'll ask about your experience so the games stay even." },
    coaches: [{ name: "Tom H.", role: "Captain", cert: "" }],
    reviews: [
      { name: "Sam", stars: 4, text: "Competitive but fair. Not for total beginners." },
      { name: "Yi Ling", stars: 5, text: "Best Friday pickup in the west." }
    ]
  },
  {
    id: "station-eight", photo: 40279402, name: "Station Eight HYROX Club", sport: "HYROX",
    area: "Tanjong Pagar", fee: 120, level: "Intermediate", type: "trial", members: 40, years: 3, promoted: true,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 8, vibe: 80,
    about: "Structured HYROX training: running blocks mixed with sled push, rowing and wall balls. Monthly race-simulation day. Ideal if you already work out and want a goal.",
    sessions: [
      { day: "Mon", start: "19:00", end: "20:15", place: "Studio, Tanjong Pagar Rd" },
      { day: "Wed", start: "19:00", end: "20:15", place: "Studio, Tanjong Pagar Rd" },
      { day: "Sat", start: "08:00", end: "09:30", place: "Studio, Tanjong Pagar Rd" }
    ],
    trialSteps: ["Come to one free trial class", "Quick fitness check with a coach (1 km run, 20 wall balls)", "Coach confirms your group"],
    organiser: { name: "Grace C.", intro: "Strength coach, 8 years. I want every member race-ready and injury-free." },
    coaches: [{ name: "Grace C.", role: "Head coach", cert: "Certified strength & conditioning specialist" }, { name: "All coaches", role: "Safety", cert: "CPR / AED certified" }],
    reviews: [
      { name: "Arjun", stars: 5, text: "The trial was hard but fair. Classes are small and coaches know your name." },
      { name: "Hannah", stars: 5, text: "Finished my first HYROX thanks to these guys." }
    ]
  },
  {
    id: "sled-push-society", photo: 40596135, name: "Sled Push Society", sport: "HYROX",
    area: "Paya Lebar", fee: 95, level: "Beginner", type: "approval", members: 26, years: 2, promoted: false,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 11, vibe: 50,
    about: "Your first HYROX, without the ego. Every station is scaled so you can train with real equipment from day one. Many members sign up for their first race together.",
    sessions: [
      { day: "Tue", start: "19:15", end: "20:30", place: "Paya Lebar gym, level 3" },
      { day: "Thu", start: "19:15", end: "20:30", place: "Paya Lebar gym, level 3" }
    ],
    organiser: { name: "Ming H.", intro: "Did my first HYROX at 31 with zero gym background. Built the club I wish I'd had." },
    coaches: [{ name: "Ming H.", role: "Coach", cert: "Certified personal trainer" }, { name: "Shanti V.", role: "Coach", cert: "Certified personal trainer" }],
    reviews: [
      { name: "Farid", stars: 5, text: "Zero ego, as promised. Everyone cheers the last person in." },
      { name: "Wei Ling", stars: 4, text: "Tough sessions, really kind people." }
    ]
  },
  {
    id: "kallang-thunder", photo: 32354223, name: "Kallang Thunder Paddlers", sport: "Dragon Boat",
    area: "Kallang", fee: 60, level: "Beginner", type: "trial", members: 44, years: 11, promoted: false,
    verified: true, certifiedCoach: true, solo: true, soloThisMonth: 14, vibe: 55,
    about: "A big, social dragon boat club for total beginners. Learn technique on land first, then in the boat. Two community regattas a year.",
    sessions: [
      { day: "Wed", start: "19:00", end: "21:00", place: "Kallang water sports centre" },
      { day: "Sun", start: "08:00", end: "10:30", place: "Kallang water sports centre" }
    ],
    trialSteps: ["Pass a basic swim test (or show a swim certificate)", "Come to one trial paddle", "Captain confirms your seat"],
    organiser: { name: "Hui Min S.", intro: "Captain for 6 years. A boat of 20 strangers becomes a family, I promise." },
    coaches: [{ name: "Coach Lim", role: "Head coach", cert: "Ex-national paddler, sports coaching Level 2" }, { name: "Safety boat", role: "Every session", cert: "Lifeguard on board" }],
    reviews: [
      { name: "Sarah", stars: 5, text: "Came alone. 20 people in a boat means you make friends fast." },
      { name: "Darren", stars: 4, text: "Early Sundays, but the post-paddle breakfast makes up for it." }
    ]
  },
  {
    id: "bedok-dragons", photo: 30594693, name: "Bedok Reservoir Dragons", sport: "Dragon Boat",
    area: "Bedok", fee: 50, level: "Intermediate", type: "trial", members: 28, years: 7, promoted: false,
    verified: false, certifiedCoach: false, solo: false, soloThisMonth: 2, vibe: 85,
    about: "A competitive crew for paddlers with some experience. Hard Saturday sessions on the water, land training on your own in the week.",
    sessions: [
      { day: "Sat", start: "07:00", end: "10:00", place: "Bedok Reservoir jetty" }
    ],
    trialSteps: ["Swim test", "Two trial sessions", "Selection chat with the captain"],
    organiser: { name: "Ahmad Z.", intro: "15 years of racing. Looking for paddlers who want to win." },
    coaches: [{ name: "Ahmad Z.", role: "Captain & coach", cert: "" }],
    reviews: [
      { name: "Glen", stars: 4, text: "Serious training. Expect to be pushed." },
      { name: "Rach", stars: 4, text: "Not beginner friendly, but great if you've paddled before." }
    ]
  },
  {
    id: "netball-after-work", photo: 31013869, name: "Netball After Work", sport: "Netball",
    area: "Bishan", fee: 30, level: "All levels", type: "open", members: 30, years: 4, promoted: false,
    verified: false, certifiedCoach: false, solo: true, soloThisMonth: 10, vibe: 25,
    about: "Social mixed netball for adults who played at school (or never did). Short warm-up, then 4 × 10-minute games. Bibs provided.",
    sessions: [
      { day: "Thu", start: "19:30", end: "21:30", place: "Bishan sports hall" }
    ],
    organiser: { name: "Michelle N.", intro: "Qualified umpire, big believer in post-game bubble tea." },
    coaches: [{ name: "Michelle N.", role: "Organiser", cert: "Qualified netball umpire" }],
    reviews: [
      { name: "Bea", stars: 5, text: "Teams change every week, so it's easy to slot in." },
      { name: "Marcus", stars: 5, text: "One of few mixed netball groups. Really fun." }
    ]
  },
  {
    id: "centre-pass", photo: 33755632, name: "Centre Pass Collective", sport: "Netball",
    area: "Buona Vista", fee: 35, level: "Advanced", type: "trial", members: 20, years: 9, promoted: false,
    verified: true, certifiedCoach: true, solo: false, soloThisMonth: 1, vibe: 90,
    about: "Competitive netball with two teams in an adult league. Training focuses on set plays and fitness. Best if you've played competitively before.",
    sessions: [
      { day: "Mon", start: "19:00", end: "21:00", place: "Buona Vista community hall" }
    ],
    trialSteps: ["Come to a trial training", "Coach assessment", "Team placement"],
    organiser: { name: "Joanne P.", intro: "Ex-school team captain. We train hard and we're proud of it." },
    coaches: [{ name: "Coach Tan", role: "Head coach", cert: "National netball coaching Level 2" }],
    reviews: [
      { name: "Siti", stars: 5, text: "Proper coaching. My game levelled up fast." },
      { name: "Amelia", stars: 4, text: "Competitive. Trial is a real trial." }
    ]
  },
  {
    id: "deep-end-uwh", photo: 8688158, name: "Deep End Underwater Hockey", sport: "Underwater Hockey",
    area: "Queenstown", fee: 45, level: "Beginner", type: "trial", members: 18, years: 5, promoted: false,
    verified: false, certifiedCoach: false, solo: true, soloThisMonth: 6, vibe: 35,
    about: "Hockey at the bottom of a pool, holding your breath. Quirky, social and weirdly addictive. All gear provided for your first few sessions.",
    sessions: [
      { day: "Tue", start: "20:00", end: "21:30", place: "Queenstown swimming complex" }
    ],
    trialSteps: ["Short swim check (25 m comfortably)", "One trial session with borrowed gear", "Organiser confirms your spot"],
    organiser: { name: "Ollie B.", intro: "Found this sport by accident. Now I can't stop telling people about it." },
    coaches: [{ name: "Ollie B.", role: "Organiser", cert: "Lifeguard trained" }],
    reviews: [
      { name: "Nina", stars: 5, text: "The strangest, most fun sport I've tried. Everyone was new once." },
      { name: "Ken", stars: 4, text: "Small group, very welcoming." }
    ]
  },
  {
    id: "roundnet-rally", photo: 22764387, name: "Roundnet Rally", sport: "Roundnet",
    area: "East Coast", fee: 0, level: "All levels", type: "open", members: 27, years: 2, promoted: false,
    verified: false, certifiedCoach: false, solo: true, soloThisMonth: 13, vibe: 20,
    about: "Fast 2-vs-2 games, hitting a ball onto a small round net. We play on the grass by the beach every Sunday. Free, and we share nets.",
    sessions: [
      { day: "Sun", start: "16:00", end: "19:00", place: "East Coast Park, area C" }
    ],
    organiser: { name: "Zack Y.", intro: "Brought a net to the beach once. Now there are five." },
    coaches: [{ name: "Players", role: "No formal coaches", cert: "" }],
    reviews: [
      { name: "Dee", stars: 5, text: "Just asked to join a game. Stayed till sunset." },
      { name: "Russell", stars: 4, text: "Free and super chill." }
    ]
  },
  {
    id: "takraw-kickers", photo: 11090560, name: "Takraw Kickers", sport: "Sepak Takraw",
    area: "Woodlands", fee: 20, level: "Beginner", type: "approval", members: 19, years: 3, promoted: false,
    verified: false, certifiedCoach: true, solo: true, soloThisMonth: 5, vibe: 45,
    about: "Volleyball with your feet. Learn the basics: juggling, passing and, one day, the famous bicycle-kick spike. Flexibility helps.",
    sessions: [
      { day: "Wed", start: "19:30", end: "21:30", place: "Woodlands sports hall" }
    ],
    organiser: { name: "Faizal H.", intro: "Played for a national youth team. I check in with every newcomer before they come." },
    coaches: [{ name: "Faizal H.", role: "Coach", cert: "Sports coaching Level 1" }],
    reviews: [
      { name: "Eric", stars: 5, text: "Never kicked a takraw ball before. Faizal is so patient." },
      { name: "Lina", stars: 4, text: "Small and friendly group." }
    ]
  },
  {
    id: "hougang-floorball", photo: 29804128, name: "Hougang Floorball Social", sport: "Floorball",
    area: "Hougang", fee: 25, level: "All levels", type: "open", members: 29, years: 4, promoted: false,
    verified: false, certifiedCoach: true, solo: false, soloThisMonth: 3, vibe: 40,
    about: "Indoor hockey with a plastic ball and light sticks. Friday nights are mixed social games, with sticks to borrow. Most people come with a mate or two.",
    sessions: [
      { day: "Fri", start: "19:30", end: "21:30", place: "Hougang sports hall" }
    ],
    organiser: { name: "Kelvin O.", intro: "Six years of league floorball. Friday is for fun." },
    coaches: [{ name: "Kelvin O.", role: "Coach", cert: "Floorball coaching certificate" }],
    reviews: [
      { name: "Jia Hui", stars: 4, text: "Easy to pick up. Came with my colleague." },
      { name: "Pete", stars: 5, text: "Good fun, great workout." }
    ]
  }
];

// Made-up first names and initials, used for sample members and join requests.
const SAMPLE_NAMES = [
  "Priya K.", "Jun Hao C.", "Sarah O.", "Marcus L.", "Nur Aisyah R.", "Daniel W.", "Mei Xin H.", "Ravi P.",
  "Hannah L.", "Arjun S.", "Wei Ling T.", "Farid M.", "Chloe N.", "Isaac G.", "Bella F.", "Kumar V.",
  "Tessa J.", "Ryan Q.", "Aqilah B.", "Ethan D.", "Grace Y.", "Hidayah S.", "Liam C.", "Natalie E.",
  "Omar A.", "Pei Shan K.", "Sean M.", "Vanessa I.", "Xavier U.", "Yasmin Z.", "Zhi Wei L.", "Anya R.",
  "Bryan H.", "Celine P.", "Dev N.", "Elena T.", "Felix W.", "Gwen S.", "Hakim J.", "Iris O.",
  "Jonas F.", "Kirsten B.", "Lucas M.", "Maya D."
];

// Made-up people who are asking to join clubs (shown under "Run a club")
const SAMPLE_REQUESTERS = ["Alicia W.", "Brandon T.", "Charmaine L.", "Dinesh R.", "Esther K.", "Gabriel N.", "Huda A.", "Ivan C.", "Jolene P.", "Kenji M."];

// Sample notes people write when asking to join
const SAMPLE_NOTES = [
  "Coming alone, moved here last month!",
  "Played a bit at uni, keen to get back into it.",
  "Total beginner but very keen.",
  "Can I try a session first?",
  "My friend said this is the best group around.",
  "Looking for something regular after work."
];
