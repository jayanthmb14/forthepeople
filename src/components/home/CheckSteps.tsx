/**
 * ForThePeople.in — Your District. Your Data. Your Right.
 * © 2026 Jayanth M B. MIT License.
 * https://github.com/jayanthmb14/forthepeople
 */

// How a figure gets here, in four steps, each with its drawing.
import { useTranslations } from "next-intl";
import { hueClass } from "@/lib/design/hues";
import { StepCheck, StepCollect, StepCompare, StepShow } from "./HomeGlyphs";
import styles from "./home.module.css";

const STEPS = [
  { key: "collect", picture: StepCollect, hue: "blue" },
  { key: "check", picture: StepCheck, hue: "teal" },
  { key: "compare", picture: StepCompare, hue: "violet" },
  { key: "show", picture: StepShow, hue: "green" },
] as const;

export default function CheckSteps() {
  const t = useTranslations("page_home");
  return (
    <ol className={`ftp-card ${styles.steps}`}>
      {STEPS.map(({ key, picture: Picture, hue }, i) => (
        <li key={key} className={hueClass(hue)}>
          <Picture size={56} />
          <div>
            <h3 className="ftp-title">
              {i + 1}. {t(`checks.${key}Title`)}
            </h3>
            <p>{t(`checks.${key}Body`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
