export const GOAL_CELEBRATION_MESSAGES = [
  "Je darmen zijn je dankbaar 💚",
  "Je microbioom groeit blij van deze diversiteit 🦠",
  "Dagdoel gehaald — mooi gevarieerd bord vandaag!",
  "Weer een dag vol variatie 🌱",
  "Zo bouw je aan een divers microbioom 🌈",
];

export function randomCelebrationMessage() {
  return GOAL_CELEBRATION_MESSAGES[
    Math.floor(Math.random() * GOAL_CELEBRATION_MESSAGES.length)
  ];
}
