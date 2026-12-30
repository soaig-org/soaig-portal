import { createContext, useContext } from "react";
import type { Problem } from "../api/types";

/** A field whose value is the name of another object, or of a plugin. */
export interface Reference {
  options: string[];
}

export interface FormContextValue {
  /** What the Admin API refused. */
  problems: Problem[];
  /** Fields to choose from a list, by path. */
  references: Record<string, Reference>;
  /** The same for the settings of a plugin that name an object, by "x-soaig-entity". */
  entities?: Record<string, Reference>;
  /** What applies to the fields left empty when their schema does not tell it, by path. */
  inherited?: Record<string, unknown>;
}

export const FormContext = createContext<FormContextValue>({ problems: [], references: {} });

export const useFormContext = () => useContext(FormContext);
