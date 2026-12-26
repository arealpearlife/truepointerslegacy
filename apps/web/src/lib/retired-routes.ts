/** Pages from the multi-product shop. Old links land on the one listing. */
export const retiredRoutes = ["/flawless", "/the-drop"].map((source) => ({
  source,
  destination: "/",
  permanent: false,
}));
