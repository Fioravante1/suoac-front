import { expect, test, type Page } from "@playwright/test";

import { freezeClock } from "./support/clock";
import { E2E_API_BASE_URL } from "./support/environment";
import { CIRCUIT_COORDINATOR, CONG_JARDIM_ID, EVENT_OPEN_ID } from "./support/fixtures";
import { authenticateContext } from "./support/session";

/**
 * Escolha de congregações participantes no formulário de evento (SUC-141), nas três larguras do
 * redesign: lista inline no desktop (1280px+), sheet inferior no celular (390px) e modal central
 * no tablet (820px), além das travas por inscritos em evento publicado.
 */
test.use({ timezoneId: "America/Sao_Paulo" });

const DESKTOP = { width: 1280, height: 800 };
const TABLET = { width: 820, height: 1024 };
const MOBILE = { width: 390, height: 844 };

async function openDashboard(page: Page, theme?: "light" | "dark") {
  await authenticateContext(page.context(), CIRCUIT_COORDINATOR, { eventId: EVENT_OPEN_ID, theme });
  await freezeClock(page);
  await page.goto("/dashboard");
}

test.describe("congregações participantes no formulário de evento", () => {
  test("cria rascunho no desktop escolhendo congregações inline, com busca e validação", async ({ page, request }) => {
    await page.setViewportSize(DESKTOP);
    await openDashboard(page);

    await page
      .getByRole("banner")
      .getByRole("button", { expanded: false, name: /Congresso Regional 2026/ })
      .click();
    await page.getByRole("menuitem", { name: "Criar novo evento" }).click();

    const dialog = page.getByRole("dialog", { name: "Novo evento" });
    await expect(dialog).toBeVisible();

    await dialog.getByLabel("Nome do evento").fill("Assembleia Parcial E2E");
    await dialog.getByLabel("Local").fill("Salão de Assembleias");
    await dialog.getByLabel("Data do dia 1").fill("2026-11-15");
    await dialog.getByLabel("Valor por dia (R$)").fill("40");
    await dialog.getByLabel("Inscrições até").fill("2026-11-01");
    await dialog.getByLabel("Pagamento até").fill("2026-11-08");

    const allSwitch = dialog.getByRole("switch", { name: "Todas as congregações participam" });
    await expect(allSwitch).toHaveAttribute("aria-checked", "true");
    await allSwitch.click();
    await expect(allSwitch).toHaveAttribute("aria-checked", "false");

    // No desktop o seletor é inline; a linha de resumo do celular/tablet fica oculta.
    await expect(dialog.getByRole("button", { name: /Escolher/ })).toBeHidden();
    await expect(dialog.getByRole("checkbox", { name: /Jardim Paulista/ })).toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /Vila Mariana/ })).toBeChecked();

    // Busca sem resultado oferece "Limpar busca".
    const search = dialog.getByLabel("Buscar congregação");
    await search.fill("inexistente");
    await expect(dialog.getByText("Nenhuma congregação encontrada")).toBeVisible();
    await dialog.getByRole("button", { name: "Limpar busca" }).click();

    // Desmarcar todas dispara erro inline e desmarca o item na prévia.
    await dialog.getByRole("button", { name: "Desmarcar todas" }).click();
    await expect(dialog.getByRole("alert").filter({ hasText: "Marque pelo menos uma congregação." })).toBeVisible();
    const preview = dialog.getByRole("complementary", { name: "Prévia do evento" });
    await expect(preview.getByText("Nenhuma congregação vai ver o evento")).toBeVisible();
    await expect(preview.getByText("Marque pelo menos uma")).toBeVisible();

    // Marca apenas Jardim Paulista e salva o rascunho.
    await dialog.getByText("Jardim Paulista").click();
    await expect(preview.getByText("Visível para 1 de 2 congregações")).toBeVisible();

    await dialog.getByRole("button", { name: "Salvar rascunho" }).click();
    await expect(dialog).toBeHidden();

    const response = await request.get(`${E2E_API_BASE_URL}/__created-events`);
    const payload = (await response.json()) as {
      createdEvents: Array<{ body: { title: string; allCongregations: boolean; congregationIds?: string[] } }>;
    };
    const created = payload.createdEvents.find((entry) => entry.body.title === "Assembleia Parcial E2E");

    expect(created?.body).toMatchObject({
      allCongregations: false,
      congregationIds: [CONG_JARDIM_ID],
    });
  });

  test("no celular usa sheet inferior e só aplica a escolha ao confirmar", async ({ page }) => {
    await page.setViewportSize(MOBILE);
    await openDashboard(page);

    await page
      .getByRole("banner")
      .getByRole("button", { name: /Congresso Regional 2026/ })
      .click();
    await page.getByRole("button", { name: "Criar novo evento" }).click();

    const formDialog = page.getByRole("dialog", { name: "Novo evento" });
    await expect(formDialog).toBeVisible();

    await formDialog.getByRole("switch", { name: "Todas as congregações participam" }).click();

    // No celular aparece a linha de resumo; a busca inline do desktop fica oculta.
    const summaryButton = formDialog.getByRole("button", { name: /Congregações participantes.*As 2 participam/ });
    await expect(summaryButton).toBeVisible();
    await expect(formDialog.getByLabel("Buscar congregação")).toBeHidden();

    // Abre o sheet, desmarca uma e cancela: a escolha continua intacta.
    await summaryButton.click();
    const sheet = page.getByRole("dialog", { name: "Congregações participantes" });
    await expect(sheet).toBeVisible();

    await sheet.getByText("Vila Mariana").click();
    await expect(sheet.getByRole("button", { name: "Confirmar 1" })).toBeVisible();
    await sheet.getByRole("button", { name: "Cancelar" }).click();

    await expect(sheet).toBeHidden();
    await expect(summaryButton).toBeFocused();
    await expect(formDialog.getByRole("button", { name: /As 2 participam/ })).toBeVisible();

    // Reabre, desmarca e confirma: o resumo muda para "1 de 2 participam".
    await summaryButton.click();
    await expect(sheet).toBeVisible();
    await sheet.getByText("Vila Mariana").click();
    await sheet.getByRole("button", { name: "Confirmar 1" }).click();

    await expect(sheet).toBeHidden();
    const updatedSummary = formDialog.getByRole("button", { name: /1 de 2 participam/ });
    await expect(updatedSummary).toBeVisible();
    await expect(updatedSummary).toBeFocused();
  });

  test("no tablet em tema escuro ao editar evento publicado mostra congregações travadas por inscritos no modal", async ({
    page,
  }) => {
    await page.setViewportSize(TABLET);
    await openDashboard(page, "dark");

    await page
      .getByRole("banner")
      .getByRole("button", { name: /Congresso Regional 2026/ })
      .click();
    await page.getByRole("button", { name: "Editar evento atual" }).click();

    const formDialog = page.getByRole("dialog", { name: "Editar evento" });
    await expect(formDialog).toBeVisible();

    await formDialog.getByRole("switch", { name: "Todas as congregações participam" }).click();
    await formDialog.getByRole("button", { name: /Congregações participantes.*Escolher/ }).click();

    const picker = page.getByRole("dialog", { name: "Congregações participantes" });
    await expect(picker).toBeVisible();
    expect(
      await picker.evaluate((node) => getComputedStyle(node).getPropertyValue("--suoac-color-text-primary").trim()),
    ).toBe("#e9efed");
    await expect(picker.getByText("Congresso Regional 2026")).toBeVisible();
    await expect(picker.getByRole("note")).toContainText("2 congregações têm passageiros inscritos");
    await expect(picker.getByText("24 inscritos")).toBeVisible();
    await expect(picker.getByText("18 inscritos")).toBeVisible();
    await expect(picker.getByRole("checkbox", { name: /Jardim Paulista/ })).toBeDisabled();
    await expect(picker.getByRole("checkbox", { name: /Vila Mariana/ })).toBeDisabled();
  });
});
