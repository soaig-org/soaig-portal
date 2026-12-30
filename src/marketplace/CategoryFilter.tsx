import { useI18n } from "../i18n";

interface CategoryFilterProps {
  /** The category of each plugin of the page. */
  categories: string[];
  /** Nothing for all of them. */
  chosen?: string;
  onChoose(category?: string): void;
}

/** Keeps the plugins of one category. */
export function CategoryFilter({ categories, chosen, onChoose }: CategoryFilterProps) {
  const { t } = useI18n();
  const counts = Map.groupBy(categories, (category) => category);
  if (counts.size < 2) return null;
  const choices = [...counts]
    .map(([category, { length }]) => ({ category, label: t(category), count: length }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return (
    <fieldset className="category-filter">
      <legend className="visually-hidden">{t("Category")}</legend>
      {[{ category: undefined, label: t("All of them"), count: categories.length }, ...choices].map(
        ({ category, label, count }) => (
          <button
            key={label}
            type="button"
            className="button small"
            aria-pressed={category === chosen}
            onClick={() => onChoose(category)}
          >
            <span>{label}</span> <small>{count}</small>
          </button>
        ),
      )}
    </fieldset>
  );
}
