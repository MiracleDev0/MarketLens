import { useOutletContext } from "react-router";
import type { CompanyProfile } from "../../lib/types";

/** The company profile loaded by CompanyPage, shared with its tabs. */
export function useCompany() {
  return useOutletContext<CompanyProfile>();
}
