// @ts-check
const { test, expect } = require("@playwright/test");

const SIGNUP_URL = "/signup/user";
const FORMAT_ERROR = "Le format de l'adresse saisie n'est pas valide.";

const VALID_EMAILS = [
  "prenom.nom@domaine.fr",
  "prenom.nom+mobilic@domaine.fr",
  "prenom_nom@domaine-avec-tiret.fr",
  "prenom-nom123@sous.domaine.fr",
  "prenom.o'nom@domaine.fr",
  "Prenom.Nom@Domaine.FR",
];

const INVALID_EMAILS = [
  "prenom.nom",
  "prenom.nom@domaine",
  "prenom.nom@domaine.",
  "prenom.nom@.fr",
  "@domaine.fr",
  "prenom.nom@do@maine.fr",
  "prenom&nom@domaine.fr",
  "prénom.nom@domaine.fr",
  "prenom.nom@o'domaine.fr",
  // Apostrophe typographique (claviers iOS / macOS) : pas encore acceptée.
  "prenom.o’nom@domaine.fr",
];

function emailInput(page) {
  return page.getByRole("textbox", { name: /^Email/ });
}

test.describe("Inscription salarié : format de l'email", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(SIGNUP_URL);
    await expect(
      page.getByRole("heading", { name: "Créer mon compte", level: 1 }),
    ).toBeVisible();
  });

  for (const email of VALID_EMAILS) {
    test(`L'adresse ${email} est acceptée`, async ({ page }) => {
      await emailInput(page).fill(email);
      await expect(page.getByText(FORMAT_ERROR)).toBeHidden();
    });
  }

  for (const email of INVALID_EMAILS) {
    test(`L'adresse ${email} est refusée`, async ({ page }) => {
      await test.step("Saisir l'adresse", async () => {
        await emailInput(page).fill(email);
        await expect(page.getByText(FORMAT_ERROR)).toBeVisible();
      });

      await test.step("Le formulaire ne peut pas être soumis", async () => {
        await page.getByRole("button", { name: "Inscription" }).click();
        await expect(page).toHaveURL(/\/signup\/user/);
        await expect(page.getByText(FORMAT_ERROR)).toBeVisible();
      });
    });
  }

  test("Un salarié peut s'inscrire avec une adresse contenant une apostrophe", async ({
    page,
  }) => {
    const email = `prenom.o'nom.${Date.now()}@domaine.fr`;

    await test.step("Remplir le formulaire", async () => {
      await emailInput(page).fill(email);
      await expect(page.getByText(FORMAT_ERROR)).toBeHidden();
      await page
        .getByRole("textbox", { name: /^Mot de passe/ })
        .fill("password123!");
      await page.getByRole("textbox", { name: /^Prénom/ }).fill("Jeanne");
      await page.getByRole("textbox", { name: /^Nom/ }).fill("O'Neil");
      await page.getByText("Femme", { exact: true }).click();
    });

    await test.step("Valider et accepter les CGU", async () => {
      await page.getByRole("button", { name: "Inscription" }).click();
      const cgu = page.getByRole("dialog");
      await cgu
        .getByText("vous confirmez avoir lu et accepté nos conditions")
        .click();
      await cgu.getByRole("button", { name: "Accepter" }).click();
    });

    await test.step("Arriver sur la page de fin d'inscription", async () => {
      await expect(page).toHaveURL(/\/signup\/complete/);
      await expect(
        page.getByText("L'inscription s'est terminée avec succès !"),
      ).toBeVisible();
    });
  });
});
