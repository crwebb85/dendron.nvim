import { initialize, set, pageview } from "react-ga";
import ReactGA from "react-ga4";

export enum GAType {
  UNIVERSAL_ANALYTICS = "UNIVERSAL_ANALYTICS",
  G4A = "G4A",
  NONE = "NONE",
}

export const initGA = async (gaTrackingId: string, gaType: GAType) => {
  if (gaType === GAType.UNIVERSAL_ANALYTICS) {
    initialize(gaTrackingId);
  } else {
    ReactGA.initialize(gaTrackingId);
  }
};

export const logPageView = (gaType: GAType) => {
  if (gaType === GAType.UNIVERSAL_ANALYTICS) {
    set({ page: window.location.pathname });
    pageview(window.location.pathname);
  } else {
    ReactGA.send("pageview");
  }
};
