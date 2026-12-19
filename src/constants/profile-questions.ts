/** The "Help us get to know you" questions on My profile (Figma 17b). The keys and values are the backend's. */

export interface ChoiceOption {
  value: string;
  label: string;
}

interface QuestionBase {
  key: string;
  text: string;
}

export interface ChoiceQuestion extends QuestionBase {
  kind: "choice";
  options: readonly ChoiceOption[];
}

export interface ScaleQuestion extends QuestionBase {
  kind: "scale";
  min: number;
  max: number;
  minLabel: string;
  maxLabel: string;
  /** What the selected number is called ("Excellent!" under the track, "2 · Excellent" in the summary). */
  names: Readonly<Record<number, string>>;
}

export type ProfileQuestion = ChoiceQuestion | ScaleQuestion;

export const PROFILE_QUESTIONS: readonly ProfileQuestion[] = [
  {
    key: "consider_next_drink",
    kind: "choice",
    text: "How likely are you to consider choosing Coca-Cola® the next time you drink a soft drink?",
    options: [
      { value: "first_choice", label: "It would be my first choice" },
      { value: "seriously_consider", label: "I would seriously consider it" },
      { value: "might_consider", label: "I might consider it" },
      { value: "would_not_consider", label: "I would not consider it" },
    ],
  },
  {
    key: "consumption_frequency",
    kind: "choice",
    text: "How often do you consume Coca-Cola®?",
    options: [
      { value: "weekly", label: "I consume it weekly" },
      { value: "monthly", label: "I consume it at least once a month" },
      { value: "occasional", label: "I am an occasional drinker" },
      { value: "never", label: "I don’t consume Coca-Cola®" },
    ],
  },
  {
    key: "feeling",
    kind: "scale",
    text: "How do you feel about Coca-Cola®?",
    min: -3,
    max: 3,
    minLabel: "I hate it",
    maxLabel: "I love it",
    // Figma names only the 2 ("Excellent"); the other steps show just their number.
    names: { 2: "Excellent" },
  },
];

export const PROFILE_QUESTION_COUNT = PROFILE_QUESTIONS.length;

export type ProfileAnswers = Record<string, string>;

export function isComplete(answers: ProfileAnswers): boolean {
  return PROFILE_QUESTIONS.every((q) => answers[q.key] !== undefined);
}
