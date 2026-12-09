// @ts-check
const { test, expect } = require("@playwright/test");

const ADMIN = {
  email: "busy.admin@test.com",
  password: "password123!",
};

const OTHER_USER_EMAIL = "invitations.admin@test.com";

test.describe("Connexion entreprise / salarié", () => {
  test("Un gestionnaire peut se connecter avec son email et son mot de passe", async ({
    page,
  }) => {
    await test.step("Ouvrir la page de connexion", async () => {
      await page.goto("/login");
      await expect(
        page.getByRole("heading", { name: "Connexion", level: 1 }),
      ).toBeVisible();
    });

    await test.step("Saisir l'email et le mot de passe", async () => {
      await page.getByLabel("Email").fill(ADMIN.email);
      await page.getByRole('textbox', { name: 'Mot de passe *' }).fill(ADMIN.password);
    });

    await test.step("Valider le formulaire", async () => {
      await page.getByRole("button", { name: "Connexion" }).click();
    });

    await test.step("Arriver sur l'espace gestionnaire", async () => {
      await expect(page).toHaveURL(/\/admin/);
    });
  });

  test("Un mauvais mot de passe affiche une erreur", async ({ page }) => {
    await test.step("Ouvrir la page de connexion", async () => {
      await page.goto("/login");
    });

    await test.step("Saisir un mot de passe incorrect", async () => {
      await page.getByLabel("Email").fill(OTHER_USER_EMAIL);
      await page.getByRole('textbox', { name: 'Mot de passe *' }).fill("mauvais-mot-de-passe");
      await page.getByRole("button", { name: "Connexion" }).click();
    });

    await test.step("Voir le message d'erreur et rester sur la page", async () => {
      await expect(page.getByText("Identifiants incorrects.")).toBeVisible();
      await expect(page).toHaveURL(/\/login/);
    });
  });
});
