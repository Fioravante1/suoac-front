"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { congregationSelectOptions } from "@/entities/congregation";
import {
  EVENT_DAY_STATUSES,
  EVENT_STATUSES,
  EVENT_TYPES,
  eventDetailOptions,
  type Event,
  type EventType,
} from "@/entities/event";
import { financialSummaryOptions } from "@/entities/event-passenger";
import { queryKeys, useQuery, useQueryClient } from "@/shared/api";
import { redirectOnAuthError } from "@/shared/auth";
import { useServerError } from "@/shared/lib";
import { useToast } from "@/shared/ui/toast";

import {
  addEventDayAction,
  cancelEventAction,
  cancelEventDayAction,
  createEventAction,
  deleteEventAction,
  publishEventAction,
  removeEventDayAction,
  updateEventAction,
  updateEventDayAction,
  type EventFormActionResult,
  type EventFormFailure,
} from "../../api";
import { filterActiveCongregationIds, sortCongregationIds } from "../event-congregations";
import { buildNextDay } from "../event-form-days";
import { placeEventFormError, type EventFormErrorScope } from "../event-form-error";
import { applyCompletedSteps, planEventSave, runSaveSteps, type SaveStep, type StepOutcome } from "../event-form-plan";
import type { EventFormAccess } from "../event-form-rules";
import {
  buildCreateDefaultValues,
  buildEditValues,
  eventFormSchema,
  getMaxEventDays,
  type EventFormValues,
} from "../event-form-schema";

/** O que o botão de ação faz: guardar como rascunho, publicar de uma vez ou salvar a edição. */
export type EventFormIntent = "draft" | "publish" | "save";

const REFRESH_FAILURE = "Não foi possível salvar o evento.";

interface UseEventFormOptions {
  /** O evento que se edita; `null` para criar. */
  event: Event | null;
  circuitId: string;
  isCoordinator: boolean;
  /** O evento foi criado ou alterado; o shell o seleciona. */
  onSaved: (event: Event) => void;
  /** O trabalho do formulário terminou: quem abriu fecha o modal sem perguntar de novo. */
  onFinished: () => void;
}

function toOutcome(result: EventFormActionResult<unknown>, createdDayId?: string): StepOutcome<EventFormFailure> {
  if (result.success) return { success: true, createdDayId };

  return { success: false, failure: result };
}

/**
 * O formulário de evento do shell novo: valida enquanto se digita, salva por criação ou por
 * edição e devolve as recusas da API ao campo certo sem apagar o que foi digitado.
 *
 * Na edição, salvar é uma sequência de chamadas (evento, dias novos, horários, remoções). Se uma
 * falha, as anteriores já estão gravadas: o que passou vira a base do próximo envio, e a linha do
 * dia criado ganha o `id` que a API deu, para o reenvio não repetir nem duplicar nada.
 */
export function useEventForm({ event, circuitId, isCoordinator, onSaved, onFinished }: UseEventFormOptions) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const rootError = useServerError();
  const dialogError = useServerError();
  const [created, setCreated] = useState<Event | null>(null);
  const [initialValues] = useState(() => (event ? buildEditValues(event) : buildCreateDefaultValues()));
  const [baseline, setBaseline] = useState<EventFormValues>(initialValues);
  const [pendingIntent, setPendingIntent] = useState<EventFormIntent | null>(null);
  const [isRiskPending, setIsRiskPending] = useState(false);
  const pendingSelectAllRef = useRef(false);

  const form = useForm<EventFormValues>({
    resolver: zodResolver(eventFormSchema),
    mode: "onChange",
    defaultValues: initialValues,
  });

  const currentEvent = event ?? created;
  const access: EventFormAccess = currentEvent
    ? { mode: "edit", status: currentEvent.status, isCoordinator }
    : { mode: "create", isCoordinator };
  const congregationsQuery = useQuery({ ...congregationSelectOptions(circuitId), throwOnError: false });
  const financialSummaryQuery = useQuery({
    ...financialSummaryOptions(currentEvent?.id ?? ""),
    enabled: Boolean(currentEvent && currentEvent.status !== EVENT_STATUSES.DRAFT),
    throwOnError: false,
  });

  const congregations = useMemo(
    () => (congregationsQuery.data?.data ?? []).filter((item) => item.isActive !== false),
    [congregationsQuery.data],
  );
  const enrolledByCongregation = useMemo<Readonly<Record<string, number>>>(() => {
    const entries = (financialSummaryQuery.data?.congregations ?? [])
      .filter((row) => row.totalPassengers > 0)
      .map((row) => [row.congregationId, row.totalPassengers] as const);

    return Object.fromEntries(entries);
  }, [financialSummaryQuery.data]);

  const values = useWatch({ control: form.control }) as EventFormValues;
  const activeSelectedCongregationIds = useMemo(
    () => filterActiveCongregationIds(values.congregationIds, congregations),
    [values.congregationIds, congregations],
  );
  const hasUnsavedChanges = currentEvent ? planEventSave(values, baseline, access).length > 0 : form.formState.isDirty;
  const isSubmitting = pendingIntent !== null;

  useEffect(() => {
    if (!pendingSelectAllRef.current || congregations.length === 0) return;

    pendingSelectAllRef.current = false;
    if (form.getValues("allCongregations") || form.getValues("congregationIds").length > 0) return;

    form.setValue("congregationIds", sortCongregationIds(congregations.map((item) => item.id)), {
      shouldDirty: true,
      shouldValidate: true,
    });
  }, [congregations, form]);

  function refresh(options: { includeSelection?: boolean } = {}) {
    queryClient.invalidateQueries({
      queryKey: queryKeys.events.all,
      predicate: (query) => options.includeSelection === true || query.queryKey[2] !== queryKeys.events.selected("")[2],
    });
    queryClient.invalidateQueries({ queryKey: queryKeys.eventDays.all });
    // Dias, horários e cancelamentos aparecem na ocupação, e cancelar libera as poltronas.
    queryClient.invalidateQueries({ queryKey: queryKeys.buses.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.congregations.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.financialSummary.all });
    queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all });
  }

  async function loadEvent(eventId: string, fallback: Event): Promise<Event> {
    try {
      return await queryClient.fetchQuery({ ...eventDetailOptions(eventId), staleTime: 0 });
    } catch {
      return fallback;
    }
  }

  function showFailure(failure: EventFormFailure, scope: EventFormErrorScope) {
    if (redirectOnAuthError(failure.error)) return;

    const { fieldErrors, generalMessage } = placeEventFormError(failure, scope);

    if (generalMessage) rootError.showServerError(generalMessage, REFRESH_FAILURE);

    if (failure.code === "CONGREGATION_HAS_ENROLLMENTS" && currentEvent) {
      void financialSummaryQuery.refetch();
    }

    fieldErrors.forEach(({ target, message }, index) => {
      if (target === "days") {
        form.setError("root.days", { type: "server", message });
        return;
      }

      if (target === "congregationIds") {
        form.setError("congregationIds", { type: "server", message });
        return;
      }

      form.setError(target, { type: "server", message }, { shouldFocus: index === 0 });
    });
  }

  function adoptSavedEvent(saved: Event) {
    const savedValues = buildEditValues(saved);

    setCreated(saved);
    setBaseline(savedValues);
    form.reset(savedValues, { keepErrors: true });
  }

  async function saveCreate(formValues: EventFormValues, intent: EventFormIntent) {
    const result = await createEventAction(circuitId, formValues);

    if (!result.success) {
      showFailure(result, "event");
      return;
    }

    const saved = await loadEvent(result.data.id, result.data);

    if (intent === "draft") {
      refresh();
      onSaved(saved);
      toast.success("Rascunho salvo.");
      onFinished();
      return;
    }

    const published = await publishEventAction(saved.id);

    refresh();
    onSaved(saved);

    if (!published.success) {
      adoptSavedEvent(saved);
      rootError.showServerError(
        `O evento foi salvo como rascunho, mas não foi possível abrir as inscrições: ${published.error}`,
        REFRESH_FAILURE,
      );
      return;
    }

    toast.success("Evento publicado · inscrições abertas.");
    onFinished();
  }

  function executeStep(eventId: string, step: SaveStep): Promise<StepOutcome<EventFormFailure>> {
    if (step.kind === "update-event") return updateEventAction(eventId, step.fields).then((r) => toOutcome(r));
    if (step.kind === "update-day") return updateEventDayAction(step.dayId, step.times).then((r) => toOutcome(r));
    if (step.kind === "remove-day") return removeEventDayAction(step.dayId).then((r) => toOutcome(r));

    return addEventDayAction(eventId, step.day).then((r) => toOutcome(r, r.success ? r.data.id : undefined));
  }

  async function saveEdit(eventId: string, formValues: EventFormValues) {
    const steps = planEventSave(formValues, baseline, access);

    if (steps.length === 0) {
      onFinished();
      return;
    }

    const result = await runSaveSteps(
      steps,
      (step) => executeStep(eventId, step),
      (): EventFormFailure => ({ success: false, error: REFRESH_FAILURE }),
    );

    if (result.completed.length > 0) {
      setBaseline(applyCompletedSteps(baseline, formValues, result.completed));
      result.completed.forEach(({ step, createdDayId }) => {
        if (step.kind === "add-day" && createdDayId) form.setValue(`days.${step.rowIndex}.id`, createdDayId);
      });
      // Dia novo ou removido renumera os rótulos: o evento volta da API em vez de ser remendado.
      refresh();
    }

    if (!result.ok) {
      showFailure(result.failure, result.failedStep.kind === "update-event" ? "event" : "days");
      return;
    }

    toast.success("Alterações salvas.");
    onFinished();
  }

  async function submit(intent: EventFormIntent) {
    if (isSubmitting || isRiskPending) return;

    rootError.clearServerError();
    form.clearErrors("root.days");

    const isValid = await form.trigger(undefined, { shouldFocus: true });

    if (!isValid) return;

    setPendingIntent(intent);

    try {
      const formValues = form.getValues();

      if (currentEvent) await saveEdit(currentEvent.id, formValues);
      if (!currentEvent) await saveCreate(formValues, intent);
    } catch {
      rootError.showServerError(REFRESH_FAILURE);
    } finally {
      setPendingIntent(null);
    }
  }

  async function runRiskAction(
    action: () => Promise<EventFormActionResult<unknown>>,
    fallbackMessage: string,
    onSuccess: () => void,
  ): Promise<boolean> {
    dialogError.clearServerError();
    setIsRiskPending(true);

    try {
      const result = await action();

      if (!result.success) {
        dialogError.showServerError(result.error, fallbackMessage);
        return false;
      }

      onSuccess();
      return true;
    } catch {
      dialogError.showServerError(undefined, fallbackMessage);
      return false;
    } finally {
      setIsRiskPending(false);
    }
  }

  /** Exclui o rascunho. Devolve `true` quando excluiu. */
  function deleteDraft(): Promise<boolean> {
    return runRiskAction(
      () =>
        currentEvent
          ? deleteEventAction(currentEvent.id)
          : Promise.resolve({ success: false, error: "Evento inválido." }),
      "Não foi possível excluir o evento.",
      () => {
        refresh({ includeSelection: true });
        toast.success("Evento excluído.");
        onFinished();
      },
    );
  }

  /** Cancela o evento aberto. Devolve `true` quando cancelou. */
  function cancelEvent(): Promise<boolean> {
    return runRiskAction(
      () =>
        currentEvent
          ? cancelEventAction(currentEvent.id)
          : Promise.resolve({ success: false, error: "Evento inválido." }),
      "Não foi possível cancelar o evento.",
      () => {
        refresh();
        toast.success("Evento cancelado.");
        onFinished();
      },
    );
  }

  /** Cancela um dia salvo, na hora. No último dia ativo a API cancela o evento junto. */
  function cancelDay(index: number): Promise<boolean> {
    const day = form.getValues(`days.${index}`);
    const isLastActiveDay =
      form.getValues("days").filter((candidate) => candidate.status === EVENT_DAY_STATUSES.ACTIVE).length === 1;

    return runRiskAction(
      () => cancelEventDayAction(day.id ?? ""),
      "Não foi possível cancelar o dia.",
      () => {
        form.setValue(`days.${index}.status`, EVENT_DAY_STATUSES.CANCELLED);
        setBaseline((previous) => ({
          ...previous,
          days: previous.days.map((candidate) =>
            candidate.id === day.id ? { ...candidate, status: EVENT_DAY_STATUSES.CANCELLED } : candidate,
          ),
        }));
        refresh();
        toast.success("Dia cancelado.");
        if (isLastActiveDay) onFinished();
      },
    );
  }

  function addDay() {
    const days = form.getValues("days");

    form.setValue("days", [...days, buildNextDay(days)], { shouldDirty: true, shouldValidate: true });
  }

  function removeDay(index: number) {
    const days = form.getValues("days").filter((_, position) => position !== index);

    form.clearErrors("root.days");
    form.setValue("days", days, { shouldDirty: true, shouldValidate: true });
  }

  /** Muda o tipo ao criar; a assembleia fica só com o primeiro dia, e o que sobra é perdido de propósito. */
  function changeType(type: EventType) {
    const days = form.getValues("days");

    form.setValue("type", type, { shouldDirty: true, shouldValidate: true });

    if (type === EVENT_TYPES.ASSEMBLY && days.length > getMaxEventDays(type)) {
      form.setValue("days", days.slice(0, getMaxEventDays(type)), { shouldDirty: true, shouldValidate: true });
    }
  }

  /** Alterna "Todas as congregações participam": ao desligar, todas as ativas começam marcadas. */
  function toggleAllCongregations(nextAll: boolean) {
    if (nextAll) {
      pendingSelectAllRef.current = false;
      form.setValue("allCongregations", true, { shouldDirty: true, shouldValidate: true });
      form.clearErrors("congregationIds");
      return;
    }

    if (form.getValues("congregationIds").length > 0) {
      form.setValue("allCongregations", false, { shouldDirty: true, shouldValidate: true });
      return;
    }

    if (congregations.length > 0) {
      form.setValue("congregationIds", sortCongregationIds(congregations.map((item) => item.id)), {
        shouldDirty: true,
        shouldValidate: false,
      });
      form.setValue("allCongregations", false, { shouldDirty: true, shouldValidate: true });
      return;
    }

    pendingSelectAllRef.current = true;
    form.setValue("allCongregations", false, { shouldDirty: true, shouldValidate: false });
  }

  function setCongregationIds(ids: readonly string[]) {
    pendingSelectAllRef.current = false;
    form.setValue("congregationIds", sortCongregationIds(ids), { shouldDirty: true, shouldValidate: true });
  }

  return {
    form,
    access,
    currentEvent,
    values,
    errors: form.formState.errors,
    congregations,
    activeSelectedCongregationIds,
    isCongregationsLoading: congregationsQuery.isLoading,
    isCongregationsError: congregationsQuery.isError && congregations.length === 0,
    retryCongregations: () => void congregationsQuery.refetch(),
    enrolledByCongregation,
    hasUnsavedChanges,
    isSubmitting,
    pendingIntent,
    isRiskPending,
    rootError: rootError.serverError,
    dialogError: dialogError.serverError,
    clearDialogError: dialogError.clearServerError,
    submit,
    deleteDraft,
    cancelEvent,
    cancelDay,
    addDay,
    removeDay,
    changeType,
    toggleAllCongregations,
    setCongregationIds,
  };
}
