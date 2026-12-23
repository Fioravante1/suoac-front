"use client";

import { type FormEvent, type RefObject, useEffect, useEffectEvent, useId, useRef } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Minus, Plus } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { BUS_DEFAULT_CAPACITY, eventOccupancyOptions } from "@/entities/bus";
import { useQuery } from "@/shared/api";
import { useServerError } from "@/shared/lib";
import { Button } from "@/shared/ui/button";
import { ModalNext } from "@/shared/ui/modal-next";
import { Skeleton } from "@/shared/ui/skeleton";
import { Spinner } from "@/shared/ui/spinner";
import { TextFieldNext } from "@/shared/ui/text-field-next";
import { VisuallyHidden } from "@/shared/ui/visually-hidden";

import { useAddBusesMutation } from "../../api";
import {
  BUSES_PER_DAY,
  BUS_LABEL_MAX_LENGTH,
  addBusesSchema,
  buildDayOptions,
  buildPreview,
  findActiveDayIds,
  keepActiveDayIds,
  toAddBusesPayload,
  type AddBusesFormValues,
} from "../../model";

import styles from "./add-buses-dialog.module.css";

type AddBusesDialogProps = Readonly<{
  eventId: string;
  onClose: () => void;
  initialDayId?: string;
  returnFocusRef?: RefObject<HTMLElement | null>;
}>;

/** Conteúdo do modal "Adicionar ônibus": dias, quantidade, empresa ou placa e a prévia da ocupação. */
export function AddBusesDialog({ eventId, onClose, initialDayId, returnFocusRef }: AddBusesDialogProps) {
  const formId = useId();
  const quantityLabelId = useId();
  const problemRef = useRef<HTMLDivElement>(null);
  const isSendingRef = useRef(false);
  // Sempre recarrega ao abrir: os números em cache podem não ter o que outra pessoa mudou, nem os
  // ônibus de um envio que ficou sem resposta.
  const occupancy = useQuery({ ...eventOccupancyOptions(eventId), refetchOnMount: "always", throwOnError: false });
  const addBuses = useAddBusesMutation(eventId);
  const { serverError, clearServerError, showServerError } = useServerError();
  const {
    control,
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AddBusesFormValues>({
    resolver: zodResolver(addBusesSchema),
    mode: "onChange",
    defaultValues: { eventDayIds: initialDayId ? [initialDayId] : [], quantity: BUSES_PER_DAY.MIN, label: "" },
  });
  const chosenDayIds = useWatch({ control, name: "eventDayIds" });
  const quantity = useWatch({ control, name: "quantity" });

  const days = occupancy.data?.days ?? [];
  const activeDayIds = findActiveDayIds(days);
  const selectedDayIds = keepActiveDayIds(chosenDayIds, days);
  const totalBuses = quantity * selectedDayIds.length;
  const hasSelection = selectedDayIds.length > 0;
  const isReady = Boolean(occupancy.data);
  const isLoadError = !isReady && occupancy.isError;
  const isLoading = !isReady && !isLoadError;
  const isUpdating = isReady && occupancy.isFetching;
  // Sem rede, o TanStack segura a recarga em vez de falhar: os números também não estão em dia.
  const isOutdated = isReady && !isUpdating && (occupancy.isError || occupancy.isPaused);
  // Repetir o envio cria ônibus a mais: só se envia olhando números que acabaram de chegar da API.
  const hasFreshNumbers = isReady && occupancy.isFetchedAfterMount && !isUpdating && !isOutdated;
  const canSubmit = hasSelection && hasFreshNumbers && !isSubmitting;
  const isIdle = !isSubmitting && !isUpdating;
  const hasProblem = Boolean(serverError) || isOutdated;

  const selectAllActiveDays = useEffectEvent(() => {
    if (initialDayId) return;

    setValue("eventDayIds", activeDayIds);
  });

  // Só na chegada da ocupação: as recargas seguintes não desfazem a escolha de quem preenche.
  useEffect(() => {
    if (isReady) selectAllActiveDays();
  }, [isReady]);

  // Em tela baixa o aviso nasce atrás do rodapé. O foco não basta para mostrá-lo: quando o aviso já
  // focado cresce, com a falha da recarga, focar de novo não rola.
  useEffect(() => {
    if (!hasProblem) return;

    problemRef.current?.focus({ preventScroll: true });
    problemRef.current?.scrollIntoView({ block: "nearest" });
  }, [hasProblem, isOutdated, serverError]);

  function handleClose() {
    if (isSubmitting) return;

    onClose();
  }

  function toggleDay(dayId: string) {
    const nextIds = selectedDayIds.includes(dayId)
      ? selectedDayIds.filter((id) => id !== dayId)
      : [...selectedDayIds, dayId];

    clearServerError();
    setValue("eventDayIds", nextIds);
  }

  function changeQuantity(nextQuantity: number) {
    clearServerError();
    setValue("quantity", nextQuantity);
  }

  const submit = handleSubmit(async (values) => {
    clearServerError();

    const result = await addBuses.mutateAsync(toAddBusesPayload({ ...values, eventDayIds: selectedDayIds }));

    if (!result.success) {
      showServerError(result.error, "Não foi possível adicionar os ônibus.");
      return;
    }

    onClose();
  });

  // A referência barra um segundo envio antes de a tela renderizar o botão desabilitado.
  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!canSubmit || isSendingRef.current) return;

    isSendingRef.current = true;
    void submit(event).finally(() => {
      isSendingRef.current = false;
    });
  }

  return (
    <ModalNext
      open
      onClose={handleClose}
      title="Adicionar ônibus"
      subtitle={`${BUS_DEFAULT_CAPACITY} lugares por ônibus`}
      variant="sheet"
      className={styles.modal}
      returnFocusRef={returnFocusRef}
      footer={
        <div className={styles.footer}>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={!canSubmit} aria-busy={!isIdle}>
            {isSubmitting && <Spinner size="small" />}
            {isSubmitting && "Adicionando…"}
            {isUpdating && !isSubmitting && "Atualizando…"}
            {isIdle && (hasSelection ? `Adicionar ${totalBuses} ônibus` : "Adicionar")}
          </Button>
        </div>
      }
    >
      {isLoading && (
        <div className={styles.form} role="status" aria-label="Carregando os dias do evento">
          <Skeleton width="100%" height="64px" />
          <Skeleton width="100%" height="44px" />
          <Skeleton width="100%" height="78px" />
          <Skeleton width="100%" height="96px" />
        </div>
      )}

      {isLoadError && (
        <div className={styles.loadError} role="alert">
          <p>Não foi possível carregar os dias do evento. Verifique sua conexão e tente novamente.</p>
          <Button
            type="button"
            variant="secondary"
            onClick={() => void occupancy.refetch()}
            disabled={occupancy.isFetching}
          >
            Tentar novamente
          </Button>
        </div>
      )}

      {isReady && (
        <form id={formId} className={styles.form} onSubmit={handleFormSubmit} noValidate>
          <fieldset className={styles.days} disabled={isSubmitting}>
            <legend>Em quais dias</legend>
            <div className={styles.dayGrid}>
              {buildDayOptions(days).map((day) => (
                <label key={day.id} className={styles.day}>
                  <input
                    type="checkbox"
                    className={styles.dayInput}
                    checked={selectedDayIds.includes(day.id)}
                    disabled={day.isDisabled}
                    onChange={() => toggleDay(day.id)}
                  />
                  <span className={styles.dayName}>{day.name}</span>
                  <span className={styles.dayHint}>{day.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.quantity}>
            <span className={styles.quantityText}>
              <span id={quantityLabelId} className={styles.quantityLabel}>
                Quantidade
              </span>
              <span className={styles.quantityHint}>+{quantity * BUS_DEFAULT_CAPACITY} lugares por dia</span>
            </span>
            <div className={styles.stepper} role="group" aria-labelledby={quantityLabelId}>
              <button
                type="button"
                aria-label="Diminuir a quantidade"
                onClick={() => changeQuantity(quantity - 1)}
                disabled={isSubmitting || quantity <= BUSES_PER_DAY.MIN}
              >
                <Minus size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
              <output className={styles.quantityValue}>
                {quantity}
                <VisuallyHidden> ônibus por dia</VisuallyHidden>
              </output>
              <button
                type="button"
                aria-label="Aumentar a quantidade"
                onClick={() => changeQuantity(quantity + 1)}
                disabled={isSubmitting || quantity >= BUSES_PER_DAY.MAX}
              >
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </div>

          <TextFieldNext
            label="Empresa ou placa · opcional"
            placeholder="Ex.: Viação Campinas · ABC-1D23"
            autoComplete="off"
            maxLength={BUS_LABEL_MAX_LENGTH}
            error={errors.label?.message}
            disabled={isSubmitting}
            {...register("label", { onChange: clearServerError })}
          />

          {activeDayIds.length === 0 && (
            <p className={styles.noActiveDay}>Este evento não tem dia ativo para receber ônibus.</p>
          )}

          {activeDayIds.length > 0 && (
            <ul className={styles.preview} aria-label="Como fica cada dia">
              {buildPreview(days, selectedDayIds, quantity).map((row) => (
                <li key={row.id} data-selected={row.isSelected || undefined}>
                  <span className={styles.previewName}>{row.name}</span>
                  <span className={styles.previewBuses}>
                    {row.busesBefore}
                    <span aria-hidden="true"> → </span>
                    <VisuallyHidden> para </VisuallyHidden>
                    <strong>{row.busesAfter}</strong> ônibus
                  </span>
                  <span className={styles.previewPercentage} data-severity={row.severity}>
                    {row.percentage === null && (
                      <>
                        <span aria-hidden="true">—</span>
                        <VisuallyHidden>sem ocupação</VisuallyHidden>
                      </>
                    )}
                    {row.percentage !== null && (
                      <>
                        {row.percentage}%<VisuallyHidden> de ocupação</VisuallyHidden>
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {hasProblem && (
            <div ref={problemRef} className={styles.problem} role="alert" tabIndex={-1}>
              {serverError && <p>{serverError}</p>}
              {isOutdated && (
                <>
                  <p>Não foi possível atualizar os números acima. Atualize antes de adicionar.</p>
                  <Button type="button" variant="secondary" onClick={() => void occupancy.refetch()}>
                    Tentar novamente
                  </Button>
                </>
              )}
            </div>
          )}
        </form>
      )}
    </ModalNext>
  );
}
