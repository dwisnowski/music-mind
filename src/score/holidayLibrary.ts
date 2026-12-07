import type { SampleScore } from "./samples";

const MT = "https://musetrainer.github.io/library/scores";
const EPNS =
  "https://raw.githubusercontent.com/PracticalEngineering/Easy-Piano-Note-System/main/library/songs";

/**
 * Curated holiday / Christmas scores loaded over the network (ADR 0021).
 * MuseTrainer = piano PD .mxl; EPNS = Christmas group .mxl (PD / CPDL).
 */
export const HOLIDAY_SCORES: SampleScore[] = [
  {
    id: "holiday-carol-of-the-bells-easy",
    title: "Carol of the Bells (easy)",
    composer: "Mykola Leontovych",
    path: `${MT}/Carol_of_the_Bells_easy_piano.mxl`,
  },
  {
    id: "holiday-carol-of-the-bells",
    title: "Carol of the Bells",
    composer: "Mykola Leontovych",
    path: `${MT}/Carol_of_the_Bells.mxl`,
  },
  {
    id: "holiday-sugar-plum-fairy",
    title: "Dance of the Sugar Plum Fairy",
    composer: "Pyotr Ilyich Tchaikovsky",
    path: `${MT}/Dance_of_the_sugar_plum_fairy.mxl`,
  },
  {
    id: "holiday-waltz-of-the-flowers",
    title: "Waltz of the Flowers",
    composer: "Pyotr Ilyich Tchaikovsky",
    path: `${MT}/Waltz_of_the_Flowers.mxl`,
  },
  {
    id: "holiday-greensleeves",
    title: "Greensleeves (What Child Is This)",
    composer: "Traditional",
    path: `${MT}/Greensleeves_for_Piano_easy_and_beautiful.mxl`,
  },
  {
    id: "holiday-silent-night",
    title: "Silent Night",
    composer: "Franz Xaver Gruber",
    path: `${EPNS}/silent-night.mxl`,
  },
  {
    id: "holiday-joy-to-the-world",
    title: "Joy to the World",
    composer: "Lowell Mason",
    path: `${EPNS}/joy-to-the-world.mxl`,
  },
  {
    id: "holiday-o-come-all-ye-faithful",
    title: "O Come, All Ye Faithful",
    composer: "John Francis Wade",
    path: `${EPNS}/o-come-all-ye-faithful.mxl`,
  },
  {
    id: "holiday-hark-the-herald",
    title: "Hark! The Herald Angels Sing",
    composer: "Felix Mendelssohn",
    path: `${EPNS}/hark-the-herald-angels-sing.mxl`,
  },
  {
    id: "holiday-angels-we-have-heard",
    title: "Angels We Have Heard on High",
    composer: "Traditional",
    path: `${EPNS}/angels-we-have-heard-on-high.mxl`,
  },
  {
    id: "holiday-o-how-joyfully",
    title: "O How Joyfully",
    composer: "Traditional",
    path: `${EPNS}/o-how-joyfully.mxl`,
  },
  {
    id: "holiday-o-holy-night",
    title: "O Holy Night",
    composer: "Adolphe Adam",
    path: `${EPNS}/o-holy-night.mxl`,
  },
  {
    id: "holiday-lift-up-your-heads",
    title: "Lift Up Your Heads, Ye Mighty Gates",
    composer: "Traditional",
    path: `${EPNS}/lift-up-your-heads-ye-mighty-gates.mxl`,
  },
];
