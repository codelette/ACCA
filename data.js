/*
  data.js — all the made-up content for the ClubFinder demo.
  Every club, person and number here is invented. Change anything you like.
*/

// Each sport gets a colour and an emoji "icon" (we use these instead of photos).
const SPORTS = {
  "Running":           { emoji: "🏃", color: "#FF6B35" },
  "Pickleball":        { emoji: "🏓", color: "#2BB673" },
  "Ultimate Frisbee":  { emoji: "🥏", color: "#3A86FF" },
  "HYROX":             { emoji: "🏋️", color: "#E63946" },
  "Dragon Boat":       { emoji: "🚣", color: "#0077B6" },
  "Netball":           { emoji: "🏀", color: "#9B5DE5" },
  "Underwater Hockey": { emoji: "🤿", color: "#00A6C0" },
  "Roundnet":          { emoji: "🏐", color: "#F18F01" },
  "Sepak Takraw":      { emoji: "⚽", color: "#D9488F" },
  "Floorball":         { emoji: "🏑", color: "#6A994E" },
  "Other":             { emoji: "⭐", color: "#5C6B8A" }
};

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const LEVELS = ["Beginner", "All levels", "Intermediate", "Advanced"];
const AREAS = [
  "Bedok", "Bishan", "Bukit Timah", "Buona Vista", "Clementi", "East Coast",
  "Hougang", "Jurong East", "Kallang", "Marina Bay", "Paya Lebar",
  "Queenstown", "Tampines", "Tanjong Pagar", "Toa Payoh", "Woodlands"
];

/*
  One object per club.
  fee: monthly fee in S$ (0 means free)
  trial: null if you can join straight away, otherwise the steps before joining
  promoted: true if the club pays to appear first on the main page
*/
const CLUBS = [
  {
    id: "marina-dawn-runners", name: "Marina Dawn Runners", sport: "Running",
    area: "Marina Bay", fee: 25, level: "All levels", members: 86, years: 6, promoted: true,
    tagline: "Sunrise loops around the bay, then kopi.",
    about: "A friendly running group for people who'd rather start the day with a 5–8 km loop than a snooze button. We run in pace groups from 7:30/km to 5:00/km, so nobody runs alone at the back. Most Saturdays end with breakfast nearby.",
    sessions: [
      { day: "Tue", time: "6:45 – 7:45 am", place: "Merlion Park steps" },
      { day: "Thu", time: "7:00 – 8:00 pm", place: "Marina Barrage" },
      { day: "Sat", time: "7:00 – 8:30 am", place: "Merlion Park steps" }
    ],
    coach: "Head coach holds a World Athletics Level 1 coaching certificate. Pace leaders are first-aid trained.",
    trial: null, solo: true,
    soloNote: "Most new members come alone. A buddy runner is paired with you on your first run."
  },
  {
    id: "eastside-tempo", name: "Eastside Tempo Crew", sport: "Running",
    area: "Tampines", fee: 0, level: "Intermediate", members: 54, years: 3, promoted: false,
    tagline: "Free tempo and interval runs in the east.",
    about: "A free, volunteer-run crew for runners who can already do 5 km comfortably and want to get faster. Expect intervals on Wednesdays and a long easy run on Sundays.",
    sessions: [
      { day: "Wed", time: "7:30 – 8:45 pm", place: "Tampines stadium track" },
      { day: "Sun", time: "6:30 – 8:00 am", place: "Tampines Eco Green" }
    ],
    coach: "Volunteer leaders, no formal coaching certificates. Plans are based on popular training programmes.",
    trial: null, solo: true,
    soloNote: "Yes — just turn up and say hi to the leader in the yellow cap."
  },
  {
    id: "dink-drive", name: "Dink & Drive Pickleball", sport: "Pickleball",
    area: "Toa Payoh", fee: 40, level: "Beginner", members: 72, years: 2, promoted: true,
    tagline: "Never held a paddle? Perfect.",
    about: "The easiest way into pickleball. Every session starts with a 20-minute skills drill, then we rotate partners so you meet everyone. Paddles and balls are provided for your first month.",
    sessions: [
      { day: "Mon", time: "7:30 – 9:30 pm", place: "Toa Payoh sports hall, courts 3–6" },
      { day: "Thu", time: "7:30 – 9:30 pm", place: "Toa Payoh sports hall, courts 3–6" }
    ],
    coach: "Two coaches with a recognised pickleball instructor certification and 4+ years of teaching.",
    trial: null, solo: true,
    soloNote: "Partners rotate every game, so coming alone is the norm."
  },
  {
    id: "kitchen-line", name: "Kitchen Line Social", sport: "Pickleball",
    area: "Jurong East", fee: 35, level: "All levels", members: 41, years: 1, promoted: false,
    tagline: "Weekend games, mixed levels, good vibes.",
    about: "A relaxed Saturday pickleball club in the west. Courts are split by level so beginners and stronger players both get good games. Monthly social after the last session.",
    sessions: [
      { day: "Sat", time: "9:00 am – 12:00 pm", place: "Jurong East community centre" }
    ],
    coach: "Organiser-led. One volunteer has a basic coaching certificate and runs a beginner court.",
    trial: null, solo: true,
    soloNote: "Yes. The organiser will put you on a court with people at your level."
  },
  {
    id: "skyhook-ultimate", name: "Skyhook Ultimate", sport: "Ultimate Frisbee",
    area: "Kallang", fee: 30, level: "Beginner", members: 63, years: 5, promoted: false,
    tagline: "Learn to throw, catch and run — in that order.",
    about: "Ultimate frisbee for complete beginners. Tuesday is skills night, Saturday is pickup games. It's a mixed-gender, non-contact team sport with a strong 'spirit of the game' culture.",
    sessions: [
      { day: "Tue", time: "7:30 – 9:30 pm", place: "Kallang field 2" },
      { day: "Sat", time: "4:00 – 6:30 pm", place: "Kallang field 2" }
    ],
    coach: "Coaches have played at national club level. One holds a sports coaching Level 1 certificate.",
    trial: null, solo: true,
    soloNote: "Yes — teams are picked fresh every session."
  },
  {
    id: "westwind-discs", name: "Westwind Discs", sport: "Ultimate Frisbee",
    area: "Clementi", fee: 20, level: "Intermediate", members: 38, years: 4, promoted: false,
    tagline: "Friday night competitive pickup.",
    about: "Fast-paced pickup ultimate for players who know the rules and can throw a backhand and forehand. We enter two social leagues a year.",
    sessions: [
      { day: "Fri", time: "8:00 – 10:00 pm", place: "Clementi stadium field" }
    ],
    coach: "Captain-led, no formal coaching qualifications.",
    trial: null, solo: true,
    soloNote: "Fine to come alone, but you should already know the basics."
  },
  {
    id: "station-eight", name: "Station Eight HYROX Club", sport: "HYROX",
    area: "Tanjong Pagar", fee: 120, level: "Intermediate", members: 95, years: 3, promoted: true,
    tagline: "Race-ready fitness racing training.",
    about: "Structured HYROX training: running blocks mixed with sled push, rowing, wall balls and more. Three sessions a week, with a race-simulation day once a month. Ideal if you already work out and want a goal.",
    sessions: [
      { day: "Mon", time: "7:00 – 8:15 pm", place: "Studio, Tanjong Pagar Rd" },
      { day: "Wed", time: "7:00 – 8:15 pm", place: "Studio, Tanjong Pagar Rd" },
      { day: "Sat", time: "8:00 – 9:30 am", place: "Studio, Tanjong Pagar Rd" }
    ],
    coach: "Head coach is a certified strength and conditioning specialist with 8 years' experience. All coaches hold CPR/AED certificates.",
    trial: ["Book one free trial class", "Short fitness check with a coach (run 1 km, 20 wall balls)", "Coach confirms your group"],
    solo: true,
    soloNote: "Yes. Classes are small (max 14), and coaches introduce new members."
  },
  {
    id: "sled-push-society", name: "Sled Push Society", sport: "HYROX",
    area: "Paya Lebar", fee: 95, level: "Beginner", members: 48, years: 2, promoted: false,
    tagline: "Your first HYROX, without the ego.",
    about: "A beginner-first HYROX club. We scale every station so you can train with real equipment from day one. Many members sign up for their first race together.",
    sessions: [
      { day: "Tue", time: "7:15 – 8:30 pm", place: "Paya Lebar gym, level 3" },
      { day: "Thu", time: "7:15 – 8:30 pm", place: "Paya Lebar gym, level 3" }
    ],
    coach: "Two certified personal trainers, both have completed multiple HYROX races.",
    trial: null, solo: true,
    soloNote: "Absolutely — about 70% of members joined alone."
  },
  {
    id: "kallang-thunder", name: "Kallang Thunder Paddlers", sport: "Dragon Boat",
    area: "Kallang", fee: 60, level: "Beginner", members: 110, years: 11, promoted: false,
    tagline: "22 paddlers, one rhythm.",
    about: "A big, social dragon boat club that welcomes total beginners. You'll learn technique on land first, then in the boat. We race in two community regattas a year.",
    sessions: [
      { day: "Wed", time: "7:00 – 9:00 pm", place: "Kallang water sports centre" },
      { day: "Sun", time: "8:00 – 10:30 am", place: "Kallang water sports centre" }
    ],
    coach: "Coach is a former national-team paddler with a sports coaching Level 2 certificate. Safety boat at every session.",
    trial: ["Pass a basic swim test (or show a swim certificate)", "Attend one trial paddle", "Team captain confirms your spot"],
    solo: true,
    soloNote: "Yes — the boat needs 20+ people, so new faces are always welcome."
  },
  {
    id: "bedok-dragons", name: "Bedok Reservoir Dragons", sport: "Dragon Boat",
    area: "Bedok", fee: 50, level: "Intermediate", members: 47, years: 7, promoted: false,
    tagline: "Competitive crew, weekend water time.",
    about: "For paddlers with some experience who want to race. We train hard on Saturdays and do land training on our own during the week.",
    sessions: [
      { day: "Sat", time: "7:00 – 10:00 am", place: "Bedok Reservoir jetty" }
    ],
    coach: "Coach has 15 years of racing experience. No formal coaching certificate.",
    trial: ["Swim test", "Two trial sessions", "Selection chat with the captain"],
    solo: false,
    soloNote: "You can come alone, but this crew mainly recruits paddlers who already have some experience."
  },
  {
    id: "netball-after-work", name: "Netball After Work", sport: "Netball",
    area: "Bishan", fee: 30, level: "All levels", members: 58, years: 4, promoted: false,
    tagline: "Mixed social netball, Thursday nights.",
    about: "Social mixed netball for adults who played at school (or never did). Short warm-up, then games of 4 × 10 minutes. Bibs provided.",
    sessions: [
      { day: "Thu", time: "7:30 – 9:30 pm", place: "Bishan sports hall" }
    ],
    coach: "Organiser is a qualified netball umpire. Basic coaching tips at every warm-up.",
    trial: null, solo: true,
    soloNote: "Yes — teams are mixed up every week."
  },
  {
    id: "centre-pass", name: "Centre Pass Collective", sport: "Netball",
    area: "Buona Vista", fee: 35, level: "Advanced", members: 29, years: 9, promoted: false,
    tagline: "League netball for experienced players.",
    about: "A competitive netball club with two teams in an adult league. Training focuses on set plays and fitness. Best for people who played competitively before.",
    sessions: [
      { day: "Mon", time: "7:00 – 9:00 pm", place: "Buona Vista community hall" }
    ],
    coach: "Head coach holds a national netball coaching certificate (Level 2).",
    trial: ["Attend a trial training", "Coach assessment"],
    solo: true,
    soloNote: "Yes, but expect a trial before you're placed in a team."
  },
  {
    id: "deep-end-uwh", name: "Deep End Underwater Hockey", sport: "Underwater Hockey",
    area: "Queenstown", fee: 45, level: "Beginner", members: 26, years: 5, promoted: false,
    tagline: "Hockey. At the bottom of a pool. Really.",
    about: "Two teams push a puck along the bottom of a pool with short sticks, holding their breath. It's quirky, social and surprisingly addictive. All gear provided for your first few sessions.",
    sessions: [
      { day: "Tue", time: "8:00 – 9:30 pm", place: "Queenstown swimming complex" }
    ],
    coach: "Lead coach has refereed at regional tournaments. All coaches are lifeguard-trained.",
    trial: ["Short swim check (25 m comfortably)", "One trial session with borrowed gear"],
    solo: true,
    soloNote: "Yes — it's a small, welcoming group, and everyone was new once."
  },
  {
    id: "roundnet-rally", name: "Roundnet Rally", sport: "Roundnet",
    area: "East Coast", fee: 0, level: "All levels", members: 34, years: 2, promoted: false,
    tagline: "Free beach games, 2 vs 2.",
    about: "Roundnet is a fast 2-vs-2 game where you hit a ball onto a small trampoline net. We play on the grass by the beach every Sunday afternoon. Free to join, we share nets.",
    sessions: [
      { day: "Sun", time: "4:00 – 7:00 pm", place: "East Coast Park, area C" }
    ],
    coach: "Player-led. No formal coaches.",
    trial: null, solo: true,
    soloNote: "Yes — just ask to join the next game."
  },
  {
    id: "takraw-kickers", name: "Takraw Kickers", sport: "Sepak Takraw",
    area: "Woodlands", fee: 20, level: "Beginner", members: 22, years: 3, promoted: false,
    tagline: "Volleyball with your feet.",
    about: "Learn sepak takraw from the basics: juggling, passing and (eventually) the famous bicycle-kick spike. Flexibility helps, but beginners are welcome.",
    sessions: [
      { day: "Wed", time: "7:30 – 9:30 pm", place: "Woodlands sports hall" }
    ],
    coach: "Coach played for a national youth team and holds a sports coaching Level 1 certificate.",
    trial: null, solo: true,
    soloNote: "Yes — small group, very friendly."
  },
  {
    id: "hougang-floorball", name: "Hougang Floorball Social", sport: "Floorball",
    area: "Hougang", fee: 25, level: "All levels", members: 44, years: 4, promoted: false,
    tagline: "Indoor hockey, light sticks, lots of laughs.",
    about: "Floorball is indoor hockey with a plastic ball and light sticks — easy to pick up. Friday nights are mixed social games, with sticks to borrow.",
    sessions: [
      { day: "Fri", time: "7:30 – 9:30 pm", place: "Hougang sports hall" }
    ],
    coach: "Coach has a floorball coaching certificate and 6 years of league experience.",
    trial: null, solo: true,
    soloNote: "Yes — sticks and teams are sorted on the night."
  }
];

// Sample data for the "For clubs" dashboard (pretend we run Sled Push Society).
const DASHBOARD_SAMPLE = {
  clubId: "sled-push-society",
  monthlyFees: [ // fees collected in S$ over the last 6 months
    { month: "Jul", amount: 3135 }, { month: "Aug", amount: 3420 },
    { month: "Sep", amount: 3705 }, { month: "Oct", amount: 3990 },
    { month: "Nov", amount: 4180 }, { month: "Dec", amount: 4560 }
  ],
  requests: [
    { id: "r1", name: "Wei Ling T.", note: "Never done HYROX, but I run 5 km twice a week.", when: "2 hours ago" },
    { id: "r2", name: "Arjun S.", note: "Coming alone — moved to Singapore last month!", when: "Yesterday" },
    { id: "r3", name: "Hannah L.", note: "Signed up for my first race in March.", when: "2 days ago" },
    { id: "r4", name: "Farid M.", note: "Can I try a session first?", when: "3 days ago" }
  ],
  members: [
    { name: "Priya K.", since: "Feb 2025", paid: true },
    { name: "Jun Hao C.", since: "Mar 2025", paid: true },
    { name: "Sarah O.", since: "Jun 2025", paid: true },
    { name: "Marcus L.", since: "Aug 2025", paid: false },
    { name: "Nur Aisyah R.", since: "Nov 2025", paid: true },
    { name: "Daniel W.", since: "Jan 2026", paid: true },
    { name: "Mei Xin H.", since: "Apr 2026", paid: true },
    { name: "Ravi P.", since: "Sep 2026", paid: false }
  ]
};
