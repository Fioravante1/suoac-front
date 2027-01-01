import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { EVENT_DAY_STATUSES, EVENT_STATUSES, EVENT_TYPES, type Event } from "@/entities/event";
import { createQueryClient, queryKeys } from "@/shared/api";

import { FIELD_LOCK_HINTS } from "../event-form-rules";

import { useEventForm } from "./use-event-form";

const mocks = vi.hoisted(() => ({
  createEventAction: vi.fn(),
  publishEventAction: vi.fn(),
  updateEventAction: vi.fn(),
  addEventDayAction: vi.fn(),
  removeEventDayAction: vi.fn(),
  updateEventDayAction: vi.fn(),
  cancelEventDayAction: vi.fn(),
  cancelEventAction: vi.fn(),
  deleteEventAction: vi.fn(),
  fetchEvent: vi.fn(),
  fetchCongregations: vi.fn(),
  fetchFinancialSummary: vi.fn(),
  toastSuccess: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("../../api", () => ({
  createEventAction: mocks.createEventAction,
  publishEventAction: mocks.publishEventAction,
  updateEventAction: mocks.updateEventAction,
  addEventDayAction: mocks.addEventDayAction,
  removeEventDayAction: mocks.removeEventDayAction,
  updateEventDayAction: mocks.updateEventDayAction,
  cancelEventDayAction: mocks.cancelEventDayAction,
  cancelEventAction: mocks.cancelEventAction,
  deleteEventAction: mocks.deleteEventAction,
}));
vi.mock("@/entities/event", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/event")>()),
  eventDetailOptions: (id: string) => ({ queryKey: ["suoac", "events", "detail", id], queryFn: mocks.fetchEvent }),
}));
vi.mock("@/entities/congregation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/congregation")>()),
  congregationSelectOptions: (circuitId: string) => ({
    queryKey: ["suoac", "congregations", "select", circuitId],
    queryFn: mocks.fetchCongregations,
  }),
}));
vi.mock("@/entities/event-passenger", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/entities/event-passenger")>()),
  financialSummaryOptions: (eventId: string) => ({
    queryKey: ["suoac", "financial-summary", "detail", eventId],
    queryFn: mocks.fetchFinancialSummary,
  }),
}));
vi.mock("@/shared/ui/toast", () => ({ useToast: () => ({ success: mocks.toastSuccess, error: vi.fn() }) }));
vi.mock("@/shared/auth", () => ({ redirectOnAuthError: mocks.redirect }));

function buildEvent(overrides: Partial<Event> = {}): Event {
  return {
    id: "event-1",
    title: "Assembleia de Circuito",
    type: EVENT_TYPES.REGIONAL_CONVENTION,
    ticketPrice: "40.00",
    status: EVENT_STATUSES.DRAFT,
    registrationDeadline: "2026-10-13T02:59:59.999Z",
    paymentDeadline: "2026-10-20T02:59:59.999Z",
    venue: "Salão de Assembleias",
    address: null,
    city: null,
    state: null,
    observations: null,
    circuitId: "circuit-1",
    createdById: "user-1",
    createdAt: "2026-10-01T00:00:00.000Z",
    updatedAt: "2026-10-01T00:00:00.000Z",
    days: [
      {
        id: "day-1",
        dayNumber: 1,
        date: "2026-10-23T00:00:00.000Z",
        label: "Dia 1",
        departureTime: "06:00",
        returnTime: "18:00",
        status: EVENT_DAY_STATUSES.ACTIVE,
        eventId: "event-1",
      },
    ],
    ...overrides,
  };
}

function setup(event: Event | null, isCoordinator = true) {
  const onSaved = vi.fn();
  const onFinished = vi.fn();
  const client = createQueryClient();
  const invalidateQueries = vi.spyOn(client, "invalidateQueries");
  function wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  }
  const hook = renderHook(() => useEventForm({ event, circuitId: "circuit-1", isCoordinator, onSaved, onFinished }), {
    wrapper,
  });

  return { ...hook, onSaved, onFinished, invalidateQueries };
}

function fillCreateForm(form: ReturnType<typeof setup>["result"]["current"]["form"]) {
  form.setValue("title", "Assembleia de Circuito");
  form.setValue("venue", "Salão de Assembleias");
  form.setValue("ticketPrice", "40");
  form.setValue("registrationDeadline", "2026-10-12");
  form.setValue("paymentDeadline", "2026-10-19");
  form.setValue("days.0.date", "2026-10-23");
}

describe("useEventForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.redirect.mockReturnValue(false);
    mocks.fetchEvent.mockResolvedValue(buildEvent());
    mocks.fetchCongregations.mockResolvedValue({
      data: [
        {
          id: "c-1",
          name: "Jardim das Flores",
          code: "31245",
          email: null,
          city: "Campinas",
          circuitId: "circuit-1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "c-2",
          name: "São José",
          code: "48900",
          email: null,
          city: "Paulínia",
          circuitId: "circuit-1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      meta: { total: 2, page: 1, limit: 100, totalPages: 1 },
    });
    mocks.fetchFinancialSummary.mockResolvedValue({
      eventId: "event-1",
      eventTitle: "Assembleia de Circuito",
      ticketPrice: "40.00",
      totals: {
        totalPassengers: 12,
        totalExpected: "480.00",
        totalReceived: "480.00",
        totalPending: "0.00",
        byStatus: { paid: 12, partial: 0, pending: 0, exempt: 0 },
      },
      congregations: [
        {
          congregationId: "c-1",
          congregationName: "Jardim das Flores",
          totalPassengers: 12,
          totalExpected: "480.00",
          totalReceived: "480.00",
          totalPending: "0.00",
          byStatus: { paid: 12, partial: 0, pending: 0, exempt: 0 },
        },
      ],
    });
  });

  describe("criando", () => {
    it("não chama a API com o formulário inválido e aponta os campos", async () => {
      const { result } = setup(null);

      await act(() => result.current.submit("draft"));

      expect(mocks.createEventAction).not.toHaveBeenCalled();
      expect(result.current.errors.title?.message).toBeTruthy();
      expect(result.current.errors.ticketPrice?.message).toBeTruthy();
    });

    it("salva o rascunho, seleciona o evento e fecha", async () => {
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      const { result, onSaved, onFinished } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("draft"));

      expect(mocks.createEventAction).toHaveBeenCalledWith(
        "circuit-1",
        expect.objectContaining({ title: "Assembleia de Circuito" }),
      );
      expect(mocks.publishEventAction).not.toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalledWith(expect.objectContaining({ id: "event-1" }));
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Rascunho salvo.");
      expect(onFinished).toHaveBeenCalled();
    });

    it("cria e publica na sequência", async () => {
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.publishEventAction.mockResolvedValue({ success: true, data: buildEvent({ status: EVENT_STATUSES.OPEN }) });
      const { result, onFinished } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("publish"));

      expect(mocks.publishEventAction).toHaveBeenCalledWith("event-1");
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Evento publicado · inscrições abertas.");
      expect(onFinished).toHaveBeenCalled();
    });

    it("sai da tela quando a sessão expira entre salvar o rascunho e publicar", async () => {
      const failure = { success: false, error: "Sessão expirada.", code: "SESSION_EXPIRED" };
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.publishEventAction.mockResolvedValue(failure);
      mocks.redirect.mockReturnValue(true);
      const { result, onFinished } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("publish"));

      expect(mocks.redirect).toHaveBeenCalledWith(failure);
      expect(result.current.rootError).toBeNull();
      expect(onFinished).not.toHaveBeenCalled();
    });

    it("mantém o formulário aberto como rascunho quando só a publicação falha", async () => {
      mocks.createEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.publishEventAction.mockResolvedValue({ success: false, error: "Pelo menos um dia ativo.", status: 422 });
      const { result, onFinished, onSaved } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("publish"));

      expect(onFinished).not.toHaveBeenCalled();
      expect(onSaved).toHaveBeenCalled();
      expect(result.current.rootError).toContain("salvo como rascunho");
      expect(result.current.rootError).toContain("Pelo menos um dia ativo.");
      expect(result.current.access).toEqual({ mode: "edit", status: "DRAFT", isCoordinator: true });
      expect(result.current.form.getValues("title")).toBe("Assembleia de Circuito");
    });

    it.each([
      ["o campo que a API aponta", { error: "Valor inválido.", status: 422, field: "ticketPrice" }, "ticketPrice"],
      [
        "o campo do prazo",
        { error: "O prazo de pagamento é anterior à inscrição.", status: 422, field: "paymentDeadline" },
        "paymentDeadline",
      ],
    ])("leva a recusa da API a %s sem apagar o que foi digitado", async (_case, failure, field) => {
      mocks.createEventAction.mockResolvedValue({ success: false, ...failure });
      const { result, onFinished } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("draft"));

      expect(result.current.errors[field as "ticketPrice"]?.message).toBe(failure.error);
      expect(result.current.form.getValues("title")).toBe("Assembleia de Circuito");
      expect(onFinished).not.toHaveBeenCalled();
    });

    it("mostra o 403 no aviso geral", async () => {
      mocks.createEventAction.mockResolvedValue({ success: false, error: "Sem permissão.", status: 403 });
      const { result } = setup(null);
      fillCreateForm(result.current.form);

      await act(() => result.current.submit("draft"));

      expect(result.current.rootError).toBe("Sem permissão.");
    });

    it("acrescenta o dia seguinte, remove e limita a assembleia a um dia", async () => {
      const { result } = setup(null);
      fillCreateForm(result.current.form);

      act(() => result.current.changeType(EVENT_TYPES.REGIONAL_CONVENTION));
      act(() => result.current.addDay());
      expect(result.current.form.getValues("days").map((day) => day.date)).toEqual(["2026-10-23", "2026-10-24"]);

      act(() => result.current.changeType(EVENT_TYPES.ASSEMBLY));
      expect(result.current.form.getValues("days")).toHaveLength(1);

      act(() => result.current.changeType(EVENT_TYPES.OTHER));
      act(() => result.current.addDay());
      act(() => result.current.removeDay(0));
      expect(result.current.form.getValues("days").map((day) => day.date)).toEqual(["2026-10-24"]);
    });

    it("sabe se há alterações não salvas", async () => {
      const { result } = setup(null);

      expect(result.current.hasUnsavedChanges).toBe(false);

      act(() => result.current.form.setValue("title", "Novo", { shouldDirty: true }));

      await waitFor(() => expect(result.current.hasUnsavedChanges).toBe(true));
    });

    it("ao desligar todas as congregações, começa com todas as ativas marcadas", async () => {
      const { result } = setup(null);

      await waitFor(() => expect(result.current.congregations).toHaveLength(2));

      act(() => result.current.toggleAllCongregations(false));

      expect(result.current.form.getValues("allCongregations")).toBe(false);
      expect(result.current.form.getValues("congregationIds")).toEqual(["c-1", "c-2"]);
    });

    it("ao desligar enquanto a lista ainda carrega, não dispara erro prematuro e marca todas quando chegar", async () => {
      let resolveCongregations: ((value: unknown) => void) | undefined;
      mocks.fetchCongregations.mockReturnValueOnce(
        new Promise((resolve) => {
          resolveCongregations = resolve;
        }),
      );
      const { result } = setup(null);

      act(() => result.current.toggleAllCongregations(false));

      expect(result.current.form.getValues("allCongregations")).toBe(false);
      expect(result.current.errors.congregationIds).toBeUndefined();

      act(() => {
        resolveCongregations?.({
          data: [
            {
              id: "c-1",
              name: "Jardim das Flores",
              code: "31245",
              email: null,
              city: "Campinas",
              circuitId: "circuit-1",
              createdAt: "2026-01-01T00:00:00.000Z",
              updatedAt: "2026-01-01T00:00:00.000Z",
            },
          ],
          meta: { total: 1, page: 1, limit: 100, totalPages: 1 },
        });
      });

      await waitFor(() => expect(result.current.form.getValues("congregationIds")).toEqual(["c-1"]));
    });
  });

  describe("editando", () => {
    it("fecha sem chamar a API quando nada mudou", async () => {
      const { result, onFinished } = setup(buildEvent());

      await act(() => result.current.submit("save"));

      expect(onFinished).toHaveBeenCalled();
      expect(mocks.updateEventAction).not.toHaveBeenCalled();
    });

    it("manda só o que mudou, em ordem, e fecha", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.addEventDayAction.mockResolvedValue({ success: true, data: { id: "day-2" } });
      mocks.updateEventDayAction.mockResolvedValue({ success: true, data: { id: "day-1" } });
      const { result, onFinished } = setup(buildEvent());

      act(() => {
        result.current.form.setValue("title", "Novo nome", { shouldDirty: true });
        result.current.form.setValue("days.0.departureTime", "06:30", { shouldDirty: true });
      });
      act(() => result.current.addDay());
      await act(() => result.current.submit("save"));

      expect(mocks.updateEventAction).toHaveBeenCalledWith("event-1", { title: "Novo nome" });
      expect(mocks.addEventDayAction).toHaveBeenCalledWith("event-1", {
        date: "2026-10-24",
        departureTime: "06:30",
        returnTime: "18:00",
      });
      expect(mocks.updateEventDayAction).toHaveBeenCalledWith("day-1", { departureTime: "06:30" });
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Alterações salvas.");
      expect(onFinished).toHaveBeenCalled();
    });

    it("leva o 409 de data repetida à lista de dias e não repete o que já foi salvo no reenvio", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.addEventDayAction.mockResolvedValueOnce({
        success: false,
        error: "Já existe um dia nesta data.",
        status: 409,
        field: "date",
      });
      const { result, onFinished } = setup(buildEvent());

      act(() => result.current.form.setValue("title", "Novo nome", { shouldDirty: true }));
      act(() => result.current.addDay());
      await act(() => result.current.submit("save"));

      expect(result.current.errors.root?.days?.message).toBe("Já existe um dia nesta data.");
      expect(onFinished).not.toHaveBeenCalled();

      mocks.addEventDayAction.mockResolvedValueOnce({ success: true, data: { id: "day-2" } });
      await act(() => result.current.submit("save"));

      expect(mocks.updateEventAction).toHaveBeenCalledTimes(1);
      expect(mocks.addEventDayAction).toHaveBeenCalledTimes(2);
      expect(onFinished).toHaveBeenCalled();
    });

    it("marca cada campo travado que a API cita, com o texto do formulário e sem a frase genérica dela", async () => {
      mocks.updateEventAction.mockResolvedValue({
        success: false,
        error: "Campos não editáveis no status CLOSED: title, venue",
        status: 422,
        code: "EVENT_FIELD_NOT_EDITABLE",
        field: "venue",
        fields: [
          { field: "venue", message: "Campo não editável no status CLOSED" },
          { field: "title", message: "Campo não editável no status CLOSED" },
        ],
      });
      const { result } = setup(buildEvent({ status: EVENT_STATUSES.OPEN }));

      act(() => result.current.form.setValue("title", "Novo nome", { shouldDirty: true }));
      await act(() => result.current.submit("save"));

      expect(result.current.errors.title?.message).toBe(FIELD_LOCK_HINTS.status);
      expect(result.current.errors.venue?.message).toBe(FIELD_LOCK_HINTS.status);
      expect(result.current.rootError).toBeNull();
    });

    it("trata a rejeição de um passo como falha e não repete no reenvio o que já foi salvo", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      mocks.addEventDayAction.mockRejectedValueOnce(new Error("fetch failed"));
      const { result, onFinished } = setup(buildEvent());

      act(() => result.current.form.setValue("title", "Novo nome", { shouldDirty: true }));
      act(() => result.current.addDay());
      await act(() => result.current.submit("save"));

      expect(result.current.errors.root?.days?.message).toBe("Não foi possível salvar o evento.");
      expect(onFinished).not.toHaveBeenCalled();

      mocks.addEventDayAction.mockResolvedValueOnce({ success: true, data: { id: "day-2" } });
      await act(() => result.current.submit("save"));

      expect(mocks.updateEventAction).toHaveBeenCalledTimes(1);
      expect(onFinished).toHaveBeenCalled();
    });

    it("troca o único dia salvo do rascunho por um novo, adicionando antes de remover", async () => {
      mocks.addEventDayAction.mockResolvedValue({ success: true, data: { id: "day-2" } });
      mocks.removeEventDayAction.mockResolvedValue({ success: true, data: undefined });
      const { result, onFinished } = setup(buildEvent());

      act(() =>
        result.current.form.setValue(
          "days",
          [{ status: "ACTIVE", date: "2026-10-30", departureTime: "06:00", returnTime: "18:00" }],
          { shouldDirty: true },
        ),
      );
      await act(() => result.current.submit("save"));

      expect(mocks.addEventDayAction).toHaveBeenCalledWith("event-1", expect.objectContaining({ date: "2026-10-30" }));
      expect(mocks.removeEventDayAction).toHaveBeenCalledWith("day-1");
      expect(onFinished).toHaveBeenCalled();
    });

    it("não manda os prazos do evento aberto que o assistente não pode alterar", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent() });
      const { result } = setup(buildEvent({ status: EVENT_STATUSES.OPEN }), false);

      act(() => {
        result.current.form.setValue("registrationDeadline", "2026-10-10", { shouldDirty: true });
        result.current.form.setValue("title", "Novo nome", { shouldDirty: true });
      });
      await act(() => result.current.submit("save"));

      expect(mocks.updateEventAction).toHaveBeenCalledWith("event-1", { title: "Novo nome" });
    });

    it("remove o dia salvo do rascunho", async () => {
      mocks.removeEventDayAction.mockResolvedValue({ success: true, data: undefined });
      const event = buildEvent({
        days: [
          ...(buildEvent().days ?? []),
          {
            id: "day-2",
            dayNumber: 2,
            date: "2026-10-24T00:00:00.000Z",
            label: "Dia 2",
            departureTime: "06:00",
            returnTime: "18:00",
            status: EVENT_DAY_STATUSES.ACTIVE,
            eventId: "event-1",
          },
        ],
      });
      const { result } = setup(event);

      act(() => result.current.removeDay(1));
      await act(() => result.current.submit("save"));

      expect(mocks.removeEventDayAction).toHaveBeenCalledWith("day-2");
    });

    it("leva 422 CONGREGATION_HAS_ENROLLMENTS ao campo congregationIds e recarrega o resumo de inscritos", async () => {
      mocks.updateEventAction.mockResolvedValue({
        success: false,
        error: "Congregação com passageiros inscritos não pode ser removida.",
        status: 422,
        code: "CONGREGATION_HAS_ENROLLMENTS",
        field: "congregationIds",
      });
      const { result } = setup(buildEvent({ status: EVENT_STATUSES.OPEN }));

      await waitFor(() => expect(result.current.enrolledByCongregation).toEqual({ "c-1": 12 }));
      const callsBefore = mocks.fetchFinancialSummary.mock.calls.length;

      act(() => result.current.toggleAllCongregations(false));
      act(() => result.current.setCongregationIds(["c-2"]));
      await act(() => result.current.submit("save"));

      expect(result.current.errors.congregationIds?.message).toBe(
        "Congregação com passageiros inscritos não pode ser removida.",
      );
      await waitFor(() => expect(mocks.fetchFinancialSummary.mock.calls.length).toBeGreaterThan(callsBefore));
    });

    it("edita evento parcial existente voltando para todas as congregações e detecta alterações não salvas", async () => {
      mocks.updateEventAction.mockResolvedValue({ success: true, data: buildEvent({ allCongregations: true }) });
      const { result, onFinished } = setup(
        buildEvent({ status: EVENT_STATUSES.OPEN, allCongregations: false, congregationIds: ["c-1"] }),
      );

      expect(result.current.hasUnsavedChanges).toBe(false);

      act(() => result.current.toggleAllCongregations(true));
      await waitFor(() => expect(result.current.hasUnsavedChanges).toBe(true));

      await act(() => result.current.submit("save"));

      expect(mocks.updateEventAction).toHaveBeenCalledWith("event-1", { allCongregations: true });
      expect(onFinished).toHaveBeenCalled();
    });
  });

  describe("zona de risco", () => {
    it("exclui o rascunho, atualiza tudo e fecha", async () => {
      mocks.deleteEventAction.mockResolvedValue({ success: true, data: undefined });
      const { result, onFinished } = setup(buildEvent());

      let deleted = false;
      await act(async () => {
        deleted = await result.current.deleteDraft();
      });

      expect(deleted).toBe(true);
      expect(mocks.deleteEventAction).toHaveBeenCalledWith("event-1");
      expect(mocks.toastSuccess).toHaveBeenCalledWith("Evento excluído.");
      expect(onFinished).toHaveBeenCalled();
    });

    it("mostra a recusa do cancelamento no diálogo e mantém o formulário", async () => {
      mocks.cancelEventAction.mockResolvedValue({ success: false, error: "Sem permissão.", status: 403 });
      const { result, onFinished } = setup(buildEvent({ status: EVENT_STATUSES.OPEN }));

      let cancelled = true;
      await act(async () => {
        cancelled = await result.current.cancelEvent();
      });

      expect(cancelled).toBe(false);
      expect(result.current.dialogError).toBe("Sem permissão.");
      expect(onFinished).not.toHaveBeenCalled();
    });

    it("cancela um dia salvo e marca a linha como cancelada, sem fechar quando há outro dia ativo", async () => {
      mocks.cancelEventDayAction.mockResolvedValue({ success: true, data: { id: "day-1" } });
      const event = buildEvent({
        status: EVENT_STATUSES.OPEN,
        days: [
          ...(buildEvent().days ?? []),
          {
            id: "day-2",
            dayNumber: 2,
            date: "2026-10-24T00:00:00.000Z",
            label: "Dia 2",
            departureTime: "06:00",
            returnTime: "18:00",
            status: EVENT_DAY_STATUSES.ACTIVE,
            eventId: "event-1",
          },
        ],
      });
      const { result, onFinished, invalidateQueries } = setup(event);

      await act(async () => {
        await result.current.cancelDay(0);
      });

      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: queryKeys.buses.all });
      expect(mocks.cancelEventDayAction).toHaveBeenCalledWith("day-1");
      expect(result.current.form.getValues("days.0.status")).toBe("CANCELLED");
      expect(onFinished).not.toHaveBeenCalled();
    });

    it("fecha o formulário quando o dia cancelado era o último ativo, porque o evento é cancelado junto", async () => {
      mocks.cancelEventDayAction.mockResolvedValue({ success: true, data: { id: "day-1" } });
      const { result, onFinished } = setup(buildEvent({ status: EVENT_STATUSES.OPEN }));

      await act(async () => {
        await result.current.cancelDay(0);
      });

      expect(onFinished).toHaveBeenCalled();
    });
  });
});
