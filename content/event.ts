/**
 * Everything the page says about the event, in one place.
 *
 * RULE: only facts the organizers have confirmed go here. Anything else goes in AWAITING, and the page says it is
 * awaiting confirmation.
 */
import { closesAfter } from "../lib/deadline.ts";

export const EVENT_NAME = "Line Following Robot Competition";
/** Change this when you change a fact below. */
export const LAST_UPDATED = "January 2, 2027";

export interface Organizer { id: string; name: string; logo: string; width: number; height: number; round?: boolean }

export const ORGANIZERS = {
  chantilly: { id: "chantilly", name: "Chantilly High School", logo: "/logos/chantilly-high-school.png", width: 150, height: 150, round: true },
  fsla: { id: "fsla", name: "FSLA Club", logo: "/logos/fsla-club.png", width: 500, height: 500, round: true },
  arduino: { id: "arduino", name: "Arduino Club", logo: "/logos/arduino-club.png", width: 150, height: 150 },
} satisfies Record<string, Organizer>;

export const VENUE = "Chantilly High School";

export const PRICE_PER_PERSON = 15;
/** The person who registers is one of them. */
export const MAX_TEAM = 3;

/**
 * The last day the interest form is open. To change the deadline, change only this date: the page, the closing time and
 * the tests follow. It closes at 11:59 PM New York time. Change it here only after the Google Form itself stays open that long.
 */
export const INTEREST_LAST_DAY = "2027-01-15";

/** The interest form is not registration. */
export const INTEREST_FORM: { url: string | null; closes: string; closesText: string } = {
  url: "https://docs.google.com/forms/d/e/1FAIpQLSfMcJORF3uW-q5pUt5pvWhzxP-JXNoIhxDzVfocWrYS6hURlw/viewform", // the organizers' own Google Form
  ...closesAfter(INTEREST_LAST_DAY),
};

export type DetailIcon = "date" | "deadline" | "place" | "people" | "robot" | "rules" | "fee" | "bring" | "contact" | "team" | "auto" | "sensor" | "battery" | "track" | "size" | "tools" | "award";
/** `step`: part of the order of the day, shown with a drawing. */
export interface EventDetail { icon: DetailIcon; label: string; value: string; step?: "practice" | "runs" | "knockout" | "awards" }

/** The organizers' rules document, as they gave it on this date. Say nothing here that it doesn't say. */
export const RULES_DATE = "December 31, 2026";

export const RULES: { title: string; figure?: "robot" | "track" | "day"; items: EventDetail[] }[] = [
  {
    title: "Entering",
    items: [
      { icon: "people", label: "Two levels", value: "Middle School is grades 7 to 8. High School is grades 9 to 12, plus college if applicable. Each level has its own competition." },
      { icon: "team", label: "Alone or in a team", value: `Enter by yourself, or in a team of up to ${MAX_TEAM} people. The person who registers counts as one of the ${MAX_TEAM}. Each team brings one robot.` },
      { icon: "fee", label: "Cost", value: `$${PRICE_PER_PERSON} for each person, not for each team. Subject to change.` },
      { icon: "place", label: `At ${VENUE}`, value: "The competition is held at the school. The room and the entrance to use will be posted here." },
    ],
  },
  {
    title: "Your robot",
    figure: "robot",
    items: [
      { icon: "robot", label: "Arrive ready to test", value: "Robots must be fully assembled when you arrive. There is no time to build at the event, but you can make adjustments." },
      { icon: "auto", label: "No driver", value: "Once your robot crosses the starting line, it has to run by itself. No steering, remote control or any other control from outside. You can make adjustments before a run." },
      { icon: "sensor", label: "Up to 10 infrared sensors", value: "Your robot can use at most 10 infrared sensors." },
      { icon: "size", label: "Any shape, under 25 cm on each side", value: "Your robot can be any shape, but it must be under 25 cm long, 25 cm wide and 25 cm tall. An organizer explained the limit this way. It still has to be confirmed in the written rules." },
      { icon: "battery", label: "No lithium-ion batteries", value: "Lithium-ion batteries aren't allowed." },
      { icon: "track", label: "Leave the track as it is", value: "Your robot can't change the track in any way. Any damage to the track means disqualification." },
    ],
  },
  {
    title: "The track",
    figure: "track",
    items: [
      { icon: "track", label: "A black line on white fabric", value: "The line is 2 inches thick on every track." },
      { icon: "size", label: "7 meters long, 2 meters wide", value: "The track area holds two robot tracks side by side, so teams can race." },
      { icon: "sensor", label: "Off the line", value: "Your robot is off the line when all of it, seen from above, has left the line and it no longer moves along the track. Spinning in place or turning back counts too. The referee decides." },
      { icon: "place", label: "Off the field", value: "Your robot has left the field when any of its wheels or legs, or its path, completely leaves the fabric." },
    ],
  },
  {
    title: "On the day",
    figure: "day",
    items: [
      { icon: "deadline", label: "Practice", value: "There will be a practice track. Each team can use it for up to 5 minutes, in a time slot reserved in advance.", step: "practice" },
      { icon: "rules", label: "Qualification", value: "Each team gets up to 3 runs at different times of the day. Your robot has to complete the course for a time to count, and your best time is the one used.", step: "runs" },
      { icon: "team", label: "Knockout", value: "The 8 fastest times move on. This stage is double elimination, and time doesn't matter in it.", step: "knockout" },
      { icon: "auto", label: "Resetting during a run", value: "Adds 5 seconds in Middle School and 10 seconds in High School." },
      { icon: "tools", label: "Tools and safety", value: "Electric screwdrivers are the only electrically powered tools allowed. Safety glasses are recommended." },
      { icon: "award", label: "Awards", value: "Prizes and awards go to the top two teams in each level.", step: "awards" },
    ],
  },
];

/** The organizers' own scoring words, unchanged. [level, points, description] */
export const DESIGN_SCORE: { category: string; rows: [string, number, string][] }[] = [
  {
    category: "Code mastery",
    rows: [
      ["Lacks", 1, "No code"], ["Lacks", 2, "Minimal code"], ["Lacks", 3, "Minimal code and minimal understanding"],
      ["Meets", 4, "Clear code description"], ["Meets", 5, "Can clearly explain code"],
      ["Satisfactory", 6, "Begins complex code and demonstrates iterations"], ["Satisfactory", 7, "Complete understanding of complex code"], ["Satisfactory", 8, "Robot functions accordingly; some mishaps occur"],
      ["Exceeds", 9, "Code is perfectly complex (environmental defects accounted for)"], ["Exceeds", 10, "Code is mastered and executes toward the necessary function"],
    ],
  },
  {
    category: "Mechanical and electrical engineering mastery",
    rows: [
      ["Lacks", 1, "Robot exists"], ["Lacks", 2, "Lacks necessary components"], ["Lacks", 3, "Minimal necessary components"],
      ["Meets", 4, "Accommodates a variety of engineering items and principles"], ["Meets", 5, "Includes both mechanical and electrical components; can be adjusted during competition"],
      ["Satisfactory", 6, "Stable and aerodynamic body; correct variety of mechanical and electrical parts used"], ["Satisfactory", 7, "Uses advanced electrical components to increase feedback and differentiate the environment"], ["Satisfactory", 8, "Meets both the 6 and 7 conditions"],
      ["Exceeds", 9, "Advanced incorporation of mechanical and electrical robotic parts; good execution"], ["Exceeds", 10, "Advanced incorporation of mechanical and electrical robotic parts; flawless execution"],
    ],
  },
  {
    category: "Articulation",
    rows: [
      ["Lacks", 3, "No confidence in speech; minimal understanding"], ["Meets", 5, "Can partially articulate intended thoughts"],
      ["Satisfactory", 8, "Clear and understandable speech and presentation"], ["Exceeds", 10, "No flaws in speech; clear verbal organization of the project"],
    ],
  },
];

/** Remove a line here when its answer moves into the page. */
export const AWAITING: { icon: DetailIcon; label: string }[] = [
  { icon: "date", label: "Final date and start time" },
  { icon: "place", label: "Room and entrance" },
  { icon: "size", label: "Robot size limit, in the written rules" },
  { icon: "people", label: "Number of spots" },
  { icon: "people", label: "Whether college students can enter" },
  { icon: "award", label: "How the design score counts" },
  { icon: "track", label: "What happens after leaving the line or the field" },
  { icon: "deadline", label: "How to reserve practice time" },
  { icon: "bring", label: "What to bring" },
  { icon: "fee", label: "How to pay" },
  { icon: "contact", label: "Organizer contact" },
];

export const TENTATIVE_DATES = "February 21 to March 7, 2027";

/** A public contact the organizers have approved, for example { label: "Email the organizers", href: "mailto:..." }. */
export const CONTACT: { label: string; href: string } | null = null;

export interface Question { question: string; answer: string | null }

export const QUESTIONS: Question[] = [
  {
    question: "What is a line-following robot?",
    answer:
      "A small robot that drives itself along a line on the ground. Sensors underneath tell the line apart from the surface around it, and the robot's program steers to keep the line in the middle.",
  },
  { question: "Can I enter without a team?", answer: `Yes. You can enter by yourself, or in a team of up to ${MAX_TEAM} people.` },
  {
    question: "Does the interest form register me?",
    answer: "No. It tells the organizers that you might want to compete. It doesn't register you, and it doesn't guarantee a spot. Official registration is a separate form, expected after winter break.",
  },
  {
    question: "How much does it cost?",
    answer: `$${PRICE_PER_PERSON} for each person, subject to change. A team of 2 pays $${PRICE_PER_PERSON * 2} in total and a team of 3 pays $${PRICE_PER_PERSON * 3}. How to pay is still awaiting confirmation, and this website takes no payments.`,
  },
  { question: "When is the competition?", answer: `The date isn't final. The organizers are considering ${TENTATIVE_DATES}, and other spring dates too.` },
  {
    question: "Can I work on my robot at the event?",
    answer: "Only to adjust it. Robots must arrive fully assembled and ready to test. Electric screwdrivers are the only electrically powered tools allowed.",
  },
  { question: "Does this website collect my information?", answer: "No. It has no forms, accounts, cookies or visitor tracking. The interest form is a Google Form run by the organizers, on Google's website." },
  {
    question: "What does the interest form ask for?",
    answer: "Your name, your school and level, your school and personal email addresses, and a parent or guardian's name, email address and phone number. Your own phone number is optional. It also asks when you're free, if you want to enter alone or with a team, and if you'd like guidance from high school students. You need to be signed in to a Google account to send it.",
  },
  { question: "Where is it held?", answer: `At ${VENUE}. The room and the entrance to use will be posted here.` },
  { question: "How big can my robot be?", answer: "It can be any shape, but it must be under 25 cm long, 25 cm wide and 25 cm tall. An organizer explained the limit this way. It still has to be confirmed in the written rules, so check here again before you finish building." },
  {
    question: "How do you win?",
    answer: "By being fast, then by winning races. Your best qualification time decides if you're one of the 8 that move on to the knockout stage. There, teams race side by side and time doesn't matter. Robots also get a design score, and how it counts toward the awards is awaiting confirmation.",
  },
];
